"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import JSZip from "jszip";
import {
  Maximize2,
  Minimize2,
  RefreshCw,
  Crop,
  Sliders,
  Eraser,
  Upload,
  Download,
  RotateCcw,
  Lock,
  Unlock,
  AlertCircle,
  CheckCircle2,
  Loader2,
  FolderArchive,
  Image as ImageIcon,
} from "lucide-react";
import {
  decodeImageFile,
  OutputImageFormat,
  processColorBgRemoval,
  processImageCrop,
  processImageEnhance,
  processImageResize,
  ProcessedImageResult,
  ResizeMode,
  validateImageFile,
} from "./processing-engine/imageEngine";
import { downloadBlob, formatBytes, sanitizeFilename } from "@/utils/cn";
import { workspaceStorage } from "@/storage/workspace";

type StudioTab = "resize" | "compress" | "convert" | "crop" | "enhance" | "bg-remove";

const SOCIAL_PRESETS = [
  { label: "Instagram Square", w: 1080, h: 1080 },
  { label: "Story / Reels / TikTok", w: 1080, h: 1920 },
  { label: "Full HD Landscape", w: 1920, h: 1080 },
  { label: "YouTube Thumbnail", w: 1280, h: 720 },
  { label: "Instagram Portrait", w: 1080, h: 1350 },
  { label: "Half HD (800×450)", w: 800, h: 450 },
];

export function ImageStudioWorkspace({ initialTab = "resize" }: { initialTab?: StudioTab }) {
  const [activeTab, setActiveTab] = useState<StudioTab>(initialTab);
  const [files, setFiles] = useState<File[]>([]);
  const [origPreviewUrl, setOrigPreviewUrl] = useState("");
  const [origDims, setOrigDims] = useState<{ w: number; h: number }>({ w: 0, h: 0 });
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState("");
  const [processing, setProcessing] = useState(false);
  const [result, setResult] = useState<ProcessedImageResult | null>(null);
  const [batchProgress, setBatchProgress] = useState("");
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Resize controls
  const [targetW, setTargetW] = useState(1080);
  const [targetH, setTargetH] = useState(1080);
  const [lockRatio, setLockRatio] = useState(true);
  const [percent, setPercent] = useState(100);
  const [resizeMode, setResizeMode] = useState<ResizeMode>("fit");
  const [outFormat, setOutFormat] = useState<OutputImageFormat>("image/png");
  const [quality, setQuality] = useState(0.85);
  const [bgColor, setBgColor] = useState("#FFFFFF");

  // Crop controls
  const [cropLeft, setCropLeft] = useState(10);
  const [cropTop, setCropTop] = useState(10);
  const [cropW, setCropW] = useState(80);
  const [cropH, setCropH] = useState(80);

  // Enhance controls
  const [brightness, setBrightness] = useState(100);
  const [contrast, setContrast] = useState(100);
  const [saturation, setSaturation] = useState(100);
  const [temperature, setTemperature] = useState(0);
  const [sharpness, setSharpness] = useState(0);
  const [grayscale, setGrayscale] = useState(false);

  // BG Removal controls
  const [bgTargetHex, setBgTargetHex] = useState("#FFFFFF");
  const [bgTolerance, setBgTolerance] = useState(22);

  const primaryFile = files[0] || null;

  // Cleanup object URLs on change/unmount
  useEffect(() => {
    return () => {
      if (origPreviewUrl) URL.revokeObjectURL(origPreviewUrl);
    };
  }, [origPreviewUrl]);

  useEffect(() => {
    return () => {
      if (result?.url) URL.revokeObjectURL(result.url);
    };
  }, [result]);

  const loadFiles = useCallback(async (incoming: File[]) => {
    if (incoming.length === 0) return;
    setError("");
    setBatchProgress("");

    const first = incoming[0];
    const validationErr = validateImageFile(first);
    if (validationErr) {
      setError(validationErr);
      return;
    }

    try {
      const decoded = await decodeImageFile(first);
      const w = decoded.width;
      const h = decoded.height;
      decoded.cleanup();

      const validBatch = incoming.filter((f) => !validateImageFile(f));
      setFiles(validBatch);
      setOrigDims({ w, h });
      setTargetW(w);
      setTargetH(h);
      setPercent(100);
      setOrigPreviewUrl(URL.createObjectURL(first));
      setResult(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load selected image.");
    }
  }, []);

  const runProcessing = useCallback(async () => {
    if (!primaryFile) return;
    setProcessing(true);
    setError("");
    setBatchProgress("");
    try {
      let processed: ProcessedImageResult;

      if (activeTab === "resize") {
        processed = await processImageResize(primaryFile, {
          width: targetW,
          height: targetH,
          mode: resizeMode,
          format: outFormat,
          quality,
          backgroundColor: outFormat === "image/jpeg" ? bgColor : "transparent",
        });
      } else if (activeTab === "compress") {
        const compFormat: OutputImageFormat = outFormat === "image/png" ? "image/webp" : outFormat;
        processed = await processImageResize(primaryFile, {
          width: origDims.w,
          height: origDims.h,
          mode: "stretch",
          format: compFormat,
          quality,
          backgroundColor: bgColor,
        });
      } else if (activeTab === "convert") {
        processed = await processImageResize(primaryFile, {
          width: origDims.w,
          height: origDims.h,
          mode: "stretch",
          format: outFormat,
          quality,
          backgroundColor: bgColor,
        });
      } else if (activeTab === "crop") {
        processed = await processImageCrop(
          primaryFile,
          { leftPct: cropLeft, topPct: cropTop, widthPct: cropW, heightPct: cropH },
          outFormat,
          quality
        );
      } else if (activeTab === "enhance") {
        processed = await processImageEnhance(primaryFile, {
          brightness,
          contrast,
          saturation,
          temperature,
          sharpness,
          grayscale,
          format: outFormat,
          quality,
        });
      } else {
        processed = await processColorBgRemoval(primaryFile, bgTargetHex, bgTolerance);
      }

      setResult(processed);
      workspaceStorage.addHistory(
        "image-studio",
        `Image Studio (${activeTab})`,
        `${primaryFile.name} → ${processed.width}×${processed.height} ${processed.extension.toUpperCase()} (${formatBytes(processed.size)})`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Image processing failed.");
      setResult(null);
    } finally {
      setProcessing(false);
    }
  }, [
    primaryFile,
    activeTab,
    targetW,
    targetH,
    resizeMode,
    outFormat,
    quality,
    bgColor,
    origDims,
    cropLeft,
    cropTop,
    cropW,
    cropH,
    brightness,
    contrast,
    saturation,
    temperature,
    sharpness,
    grayscale,
    bgTargetHex,
    bgTolerance,
  ]);

  const runBatchZip = async () => {
    if (files.length < 2) return;
    setProcessing(true);
    setError("");
    try {
      const zip = new JSZip();
      for (let i = 0; i < files.length; i++) {
        const f = files[i];
        setBatchProgress(`Processing ${i + 1} of ${files.length}: ${f.name}`);
        const res = await processImageResize(f, {
          width: targetW,
          height: targetH,
          mode: resizeMode,
          format: outFormat,
          quality,
          backgroundColor: outFormat === "image/jpeg" ? bgColor : "transparent",
        });
        const base = sanitizeFilename(f.name.replace(/\.[^.]+$/, ""));
        zip.file(`${base}-${res.width}x${res.height}.${res.extension}`, res.blob);
        URL.revokeObjectURL(res.url);
      }
      setBatchProgress("Packaging ZIP archive...");
      const zipBlob = await zip.generateAsync({ type: "blob" });
      downloadBlob(zipBlob, `nexora-resized-batch-${files.length}.zip`);
      setBatchProgress(`Exported ${files.length} processed images (${formatBytes(zipBlob.size)}).`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Batch ZIP export failed.");
    } finally {
      setProcessing(false);
    }
  };

  const handleWidthChange = (val: number) => {
    setTargetW(val);
    if (lockRatio && origDims.w > 0 && val > 0) {
      setTargetH(Math.max(1, Math.round((val / origDims.w) * origDims.h)));
    }
  };

  const handleHeightChange = (val: number) => {
    setTargetH(val);
    if (lockRatio && origDims.h > 0 && val > 0) {
      setTargetW(Math.max(1, Math.round((val / origDims.h) * origDims.w)));
    }
  };

  const applyPercentage = (pct: number) => {
    setPercent(pct);
    if (origDims.w > 0 && origDims.h > 0) {
      setTargetW(Math.max(1, Math.round((origDims.w * pct) / 100)));
      setTargetH(Math.max(1, Math.round((origDims.h * pct) / 100)));
    }
  };

  const resetAll = () => {
    setFiles([]);
    setOrigPreviewUrl("");
    setOrigDims({ w: 0, h: 0 });
    setResult(null);
    setError("");
    setBatchProgress("");
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const tabs: { id: StudioTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: "resize", label: "Resize & Batch", icon: Maximize2 },
    { id: "compress", label: "Compress", icon: Minimize2 },
    { id: "convert", label: "Convert", icon: RefreshCw },
    { id: "crop", label: "Crop", icon: Crop },
    { id: "enhance", label: "Enhance", icon: Sliders },
    { id: "bg-remove", label: "Background Cutout", icon: Eraser },
  ];

  const sizeDiffPct =
    primaryFile && result
      ? Math.round(((primaryFile.size - result.size) / primaryFile.size) * 100)
      : 0;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Compact Studio Sidebar */}
      <aside className="lg:col-span-3 glass-panel rounded-2xl p-3 space-y-1.5">
        <p className="px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400">
          Image Operations
        </p>
        {tabs.map((t) => {
          const Icon = t.icon;
          const active = activeTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                setActiveTab(t.id);
                setResult(null);
                setError("");
                if (t.id === "compress" && outFormat === "image/png") setOutFormat("image/webp");
              }}
              className={`w-full flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition ${
                active
                  ? "bg-nexora-gradient text-white shadow-md"
                  : "text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{t.label}</span>
            </button>
          );
        })}

        <div className="mt-4 pt-3 border-t border-slate-200/70 dark:border-slate-800 px-3 text-[11px] text-slate-500 space-y-1">
          <p className="font-semibold text-emerald-600 dark:text-emerald-400">100% Browser Native</p>
          <p>JPG, PNG, WebP up to 35 MB. Files stay privately on your device.</p>
        </div>
      </aside>

      {/* Main Workspace */}
      <div className="lg:col-span-9 space-y-5">
        {/* Upload / Dropzone */}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            loadFiles(Array.from(e.dataTransfer.files || []));
          }}
          className={`glass-panel rounded-2xl p-6 text-center transition border-2 border-dashed ${
            dragging
              ? "border-violet-600 bg-violet-50/70 dark:bg-violet-950/40"
              : "border-slate-300/80 dark:border-slate-700 hover:border-violet-400"
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            multiple
            onChange={(e) => loadFiles(Array.from(e.target.files || []))}
            className="hidden"
            id="nexora-image-upload"
          />

          {!primaryFile ? (
            <label htmlFor="nexora-image-upload" className="cursor-pointer flex flex-col items-center gap-2 py-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-violet-100 dark:bg-violet-950/60 text-violet-700 dark:text-cyan-300">
                <Upload className="w-6 h-6" />
              </div>
              <p className="text-sm font-bold text-slate-900 dark:text-white">
                Drag &amp; drop images here, or click to browse
              </p>
              <p className="text-xs text-slate-500">
                Supports JPG, PNG, WebP · Select multiple files for instant batch resizing &amp; ZIP download
              </p>
            </label>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-3 text-left">
              <div className="flex items-center gap-3 min-w-0">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-violet-100 dark:bg-violet-950/60 text-violet-700 dark:text-cyan-300">
                  <ImageIcon className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-slate-900 dark:text-white truncate">
                    {primaryFile.name}
                    {files.length > 1 && (
                      <span className="ml-2 rounded-full bg-violet-100 dark:bg-violet-900 px-2 py-0.5 text-[11px] text-violet-700 dark:text-cyan-300">
                        +{files.length - 1} more queued
                      </span>
                    )}
                  </p>
                  <p className="text-xs text-slate-500">
                    Original: <strong>{origDims.w} × {origDims.h} px</strong> · {formatBytes(primaryFile.size)}
                  </p>
                </div>
              </div>
              <div className="flex gap-2">
                <label htmlFor="nexora-image-upload" className="btn-glass !py-1.5 !px-3 !text-xs cursor-pointer">
                  Replace Image
                </label>
                <button type="button" onClick={resetAll} className="btn-glass !py-1.5 !px-3 !text-xs">
                  <RotateCcw className="w-3.5 h-3.5" /> Reset
                </button>
              </div>
            </div>
          )}
        </div>

        {error && (
          <div role="alert" className="flex items-start gap-2 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 p-3.5 text-xs text-rose-700 dark:text-rose-200">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {/* Contextual Settings Panel */}
        <div className="glass-panel rounded-2xl p-5 space-y-5">
          {activeTab === "resize" && (
            <>
              <div className="space-y-2">
                <p className="text-xs font-bold text-slate-700 dark:text-slate-300">Social Media &amp; Common Presets</p>
                <div className="flex flex-wrap gap-2">
                  {SOCIAL_PRESETS.map((p) => (
                    <button
                      key={p.label}
                      type="button"
                      onClick={() => {
                        setLockRatio(false);
                        setTargetW(p.w);
                        setTargetH(p.h);
                      }}
                      className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white/80 dark:bg-slate-900 px-2.5 py-1.5 text-xs font-medium hover:border-violet-500 transition"
                    >
                      {p.label} ({p.w}×{p.h})
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
                <div className="sm:col-span-3">
                  <label htmlFor="resize-width" className="block text-xs font-semibold mb-1">Width (px)</label>
                  <input
                    id="resize-width"
                    type="number"
                    min={1}
                    max={8192}
                    value={targetW}
                    onChange={(e) => handleWidthChange(Number(e.target.value))}
                    className="input-nexora"
                  />
                </div>
                <div className="sm:col-span-2 flex justify-center">
                  <button
                    type="button"
                    onClick={() => setLockRatio((v) => !v)}
                    className={`w-full btn-glass !py-2.5 !px-3 !text-xs ${
                      lockRatio ? "!border-violet-500 !text-violet-700 dark:!text-cyan-300" : ""
                    }`}
                    title="Toggle Aspect Ratio Lock"
                  >
                    {lockRatio ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}
                    {lockRatio ? "Locked" : "Unlocked"}
                  </button>
                </div>
                <div className="sm:col-span-3">
                  <label htmlFor="resize-height" className="block text-xs font-semibold mb-1">Height (px)</label>
                  <input
                    id="resize-height"
                    type="number"
                    min={1}
                    max={8192}
                    value={targetH}
                    onChange={(e) => handleHeightChange(Number(e.target.value))}
                    className="input-nexora"
                  />
                </div>
                <div className="sm:col-span-4">
                  <label className="block text-xs font-semibold mb-1">Scale by Percentage ({percent}%)</label>
                  <div className="flex gap-1.5">
                    {[25, 50, 75, 100].map((pct) => (
                      <button
                        key={pct}
                        type="button"
                        onClick={() => applyPercentage(pct)}
                        className={`flex-1 rounded-lg border py-2 text-xs font-semibold transition ${
                          percent === pct
                            ? "border-violet-600 bg-violet-50 text-violet-700 dark:bg-violet-950/60 dark:text-cyan-300"
                            : "border-slate-200 dark:border-slate-700"
                        }`}
                      >
                        {pct}%
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
                <div>
                  <label className="block text-xs font-semibold mb-1">Resize Mode</label>
                  <select
                    value={resizeMode}
                    onChange={(e) => setResizeMode(e.target.value as ResizeMode)}
                    className="input-nexora"
                  >
                    <option value="fit">Fit (Keep ratio, no crop)</option>
                    <option value="fill">Fill (Center-crop to fill)</option>
                    <option value="stretch">Stretch (Exact W×H)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Output Format</label>
                  <select
                    value={outFormat}
                    onChange={(e) => setOutFormat(e.target.value as OutputImageFormat)}
                    className="input-nexora"
                  >
                    <option value="image/png">PNG (Lossless / Alpha)</option>
                    <option value="image/jpeg">JPG (Universal)</option>
                    <option value="image/webp">WebP (Smallest Web)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Quality: {Math.round(quality * 100)}%</label>
                  <input
                    type="range"
                    min={0.1}
                    max={1}
                    step={0.05}
                    disabled={outFormat === "image/png"}
                    value={quality}
                    onChange={(e) => setQuality(Number(e.target.value))}
                    className="w-full accent-violet-600 mt-2 disabled:opacity-40"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">JPG / Fit Background</label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={bgColor}
                      onChange={(e) => setBgColor(e.target.value)}
                      className="h-9 w-12 rounded cursor-pointer border border-slate-200"
                    />
                    <span className="text-xs font-mono text-slate-500">{bgColor}</span>
                  </div>
                </div>
              </div>
            </>
          )}

          {activeTab === "compress" && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold mb-1">Compression Format</label>
                <select value={outFormat} onChange={(e) => setOutFormat(e.target.value as OutputImageFormat)} className="input-nexora">
                  <option value="image/webp">WebP (Best Compression)</option>
                  <option value="image/jpeg">JPEG (Universal)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Target Quality: {Math.round(quality * 100)}%</label>
                <input type="range" min={0.1} max={0.95} step={0.05} value={quality} onChange={(e) => setQuality(Number(e.target.value))} className="w-full accent-violet-600 mt-2" />
              </div>
            </div>
          )}

          {activeTab === "convert" && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
              <div>
                <label className="block text-xs font-semibold mb-1">Target Format</label>
                <select value={outFormat} onChange={(e) => setOutFormat(e.target.value as OutputImageFormat)} className="input-nexora">
                  <option value="image/png">PNG</option>
                  <option value="image/jpeg">JPG / JPEG</option>
                  <option value="image/webp">WebP</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Quality ({Math.round(quality * 100)}%)</label>
                <input type="range" min={0.3} max={1} step={0.05} value={quality} onChange={(e) => setQuality(Number(e.target.value))} className="w-full accent-violet-600 mt-2" />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Background (if exporting JPG)</label>
                <input type="color" value={bgColor} onChange={(e) => setBgColor(e.target.value)} className="h-9 w-16 rounded cursor-pointer" />
              </div>
            </div>
          )}

          {activeTab === "crop" && (
            <div className="space-y-3">
              <div className="flex flex-wrap gap-2">
                {[
                  { label: "Center 1:1", l: 15, t: 10, w: 70, h: 80 },
                  { label: "Center 16:9", l: 5, t: 15, w: 90, h: 70 },
                  { label: "Trim 10% Borders", l: 10, t: 10, w: 80, h: 80 },
                  { label: "Full Frame", l: 0, t: 0, w: 100, h: 100 },
                ].map((p) => (
                  <button
                    key={p.label}
                    type="button"
                    onClick={() => {
                      setCropLeft(p.l);
                      setCropTop(p.t);
                      setCropW(p.w);
                      setCropH(p.h);
                    }}
                    className="btn-glass !py-1.5 !px-3 !text-xs"
                  >
                    {p.label}
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <label>Left: {cropLeft}%<input type="range" min={0} max={85} value={cropLeft} onChange={(e) => setCropLeft(Number(e.target.value))} className="w-full accent-violet-600" /></label>
                <label>Top: {cropTop}%<input type="range" min={0} max={85} value={cropTop} onChange={(e) => setCropTop(Number(e.target.value))} className="w-full accent-violet-600" /></label>
                <label>Width: {cropW}%<input type="range" min={10} max={100} value={cropW} onChange={(e) => setCropW(Number(e.target.value))} className="w-full accent-violet-600" /></label>
                <label>Height: {cropH}%<input type="range" min={10} max={100} value={cropH} onChange={(e) => setCropH(Number(e.target.value))} className="w-full accent-violet-600" /></label>
              </div>
            </div>
          )}

          {activeTab === "enhance" && (
            <div className="space-y-3">
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
                <label>Brightness ({brightness}%)<input type="range" min={50} max={160} value={brightness} onChange={(e) => setBrightness(Number(e.target.value))} className="w-full accent-violet-600" /></label>
                <label>Contrast ({contrast}%)<input type="range" min={50} max={160} value={contrast} onChange={(e) => setContrast(Number(e.target.value))} className="w-full accent-violet-600" /></label>
                <label>Saturation ({saturation}%)<input type="range" min={0} max={200} value={saturation} onChange={(e) => setSaturation(Number(e.target.value))} className="w-full accent-violet-600" /></label>
                <label>Temperature ({temperature > 0 ? `+${temperature} Warm` : temperature < 0 ? `${temperature} Cool` : "Neutral"})<input type="range" min={-50} max={50} value={temperature} onChange={(e) => setTemperature(Number(e.target.value))} className="w-full accent-violet-600" /></label>
                <label>Sharpness ({sharpness}%)<input type="range" min={0} max={100} value={sharpness} onChange={(e) => setSharpness(Number(e.target.value))} className="w-full accent-violet-600" /></label>
                <label className="flex items-center gap-2 pt-3 cursor-pointer font-semibold">
                  <input type="checkbox" checked={grayscale} onChange={(e) => setGrayscale(e.target.checked)} className="accent-violet-600" />
                  Grayscale Mode
                </label>
              </div>
            </div>
          )}

          {activeTab === "bg-remove" && (
            <div className="space-y-3">
              <p className="text-xs text-slate-600 dark:text-slate-300">
                <strong>Browser Chroma / Solid-Background Cutout:</strong> Removes solid or clean studio backgrounds locally and exports a real transparent PNG (best for logos, product shots, and uniform backdrops).
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
                <div>
                  <label className="block text-xs font-semibold mb-1">Background Color to Remove</label>
                  <div className="flex items-center gap-2">
                    <input type="color" value={bgTargetHex} onChange={(e) => setBgTargetHex(e.target.value)} className="h-9 w-14 rounded cursor-pointer" />
                    <span className="text-xs font-mono">{bgTargetHex}</span>
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Color Tolerance ({bgTolerance}%)</label>
                  <input type="range" min={5} max={60} value={bgTolerance} onChange={(e) => setBgTolerance(Number(e.target.value))} className="w-full accent-violet-600" />
                </div>
              </div>
            </div>
          )}

          {/* Primary Action Bar */}
          <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-slate-200/70 dark:border-slate-800">
            <button
              type="button"
              disabled={!primaryFile || processing}
              onClick={runProcessing}
              className="btn-nexora disabled:opacity-50"
            >
              {processing ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
              {processing ? "Processing..." : activeTab === "resize" ? `Resize to ${targetW} × ${targetH}` : "Process Image"}
            </button>

            {activeTab === "resize" && files.length > 1 && (
              <button
                type="button"
                disabled={processing}
                onClick={runBatchZip}
                className="btn-glass disabled:opacity-50"
              >
                <FolderArchive className="w-4 h-4 text-violet-600" />
                Batch Resize All {files.length} Images (ZIP)
              </button>
            )}

            {result && primaryFile && (
              <button
                type="button"
                onClick={() => {
                  const base = sanitizeFilename(primaryFile.name.replace(/\.[^.]+$/, ""));
                  downloadBlob(result.blob, `${base}-${result.width}x${result.height}.${result.extension}`);
                }}
                className="btn-glass !border-emerald-500 !text-emerald-700 dark:!text-emerald-300"
              >
                <Download className="w-4 h-4" />
                Download {result.extension.toUpperCase()} ({result.width}×{result.height})
              </button>
            )}
          </div>

          {batchProgress && <p className="text-xs font-semibold text-violet-700 dark:text-cyan-300">{batchProgress}</p>}
        </div>

        {/* Before & After Live Preview */}
        {primaryFile && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="glass-panel rounded-2xl p-4 space-y-2">
              <div className="flex items-center justify-between text-xs font-semibold">
                <span>Original Image</span>
                <span className="text-slate-500">
                  {origDims.w}×{origDims.h} · {formatBytes(primaryFile.size)}
                </span>
              </div>
              <div className="rounded-xl bg-slate-100 dark:bg-slate-900 p-2 flex items-center justify-center min-h-[220px]">
                {origPreviewUrl && (
                  <img src={origPreviewUrl} alt="Original" className="max-h-64 max-w-full object-contain rounded-lg" />
                )}
              </div>
            </div>

            <div className="glass-panel rounded-2xl p-4 space-y-2">
              <div className="flex items-center justify-between text-xs font-semibold">
                <span className="text-violet-700 dark:text-cyan-300">
                  {result ? "Verified Processed Output" : "Processed Preview"}
                </span>
                {result && (
                  <span className={sizeDiffPct >= 0 ? "text-emerald-600" : "text-amber-600"}>
                    {result.width}×{result.height} · {formatBytes(result.size)} (
                    {sizeDiffPct >= 0 ? `${sizeDiffPct}% smaller` : `${Math.abs(sizeDiffPct)}% larger`})
                  </span>
                )}
              </div>
              <div
                className="rounded-xl p-2 flex items-center justify-center min-h-[220px]"
                style={{
                  backgroundImage:
                    "linear-gradient(45deg, #e2e8f0 25%, transparent 25%), linear-gradient(-45deg, #e2e8f0 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #e2e8f0 75%), linear-gradient(-45deg, transparent 75%, #e2e8f0 75%)",
                  backgroundSize: "16px 16px",
                  backgroundPosition: "0 0, 0 8px, 8px -8px, -8px 0px",
                }}
              >
                {result ? (
                  <img
                    src={result.url}
                    alt={`Processed ${result.width}x${result.height}`}
                    className="max-h-64 max-w-full object-contain rounded-lg shadow"
                  />
                ) : (
                  <p className="text-xs text-slate-500 bg-white/85 dark:bg-slate-900/85 px-3 py-1.5 rounded-lg">
                    Adjust settings and click &ldquo;Resize&rdquo; or &ldquo;Process Image&rdquo; to preview.
                  </p>
                )}
              </div>
              {activeTab === "compress" && result && sizeDiffPct < 0 && (
                <p className="text-[11px] text-amber-700 dark:text-amber-300">
                  Notice: The output is larger than the already-compressed original. Try lowering quality or switching to WebP.
                </p>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
