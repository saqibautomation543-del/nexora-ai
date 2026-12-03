"use client";

import React, { useEffect, useRef, useState } from "react";
import JSZip from "jszip";
import { Upload, Download, RotateCcw, Loader2, CheckCircle2, AlertCircle } from "lucide-react";
import { GlassCard } from "@/components/glass-cards/GlassCard";
import { downloadBlob, formatBytes, sanitizeFilename } from "@/utils/cn";
import { workspaceStorage } from "@/storage/workspace";

function loadImage(file: File): Promise<{ img: HTMLImageElement; url: string }> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => resolve({ img, url });
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Could not decode image file. Please use a valid JPG, PNG, or WebP."));
    };
    img.src = url;
  });
}

function canvasToBlob(canvas: HTMLCanvasElement, mime: string, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("Browser failed to encode output image."))),
      mime,
      quality
    );
  });
}

// 1. IMAGE COMPRESSOR
export function ImageCompressorTool() {
  const [file, setFile] = useState<File | null>(null);
  const [origUrl, setOrigUrl] = useState<string>("");
  const [outUrl, setOutUrl] = useState<string>("");
  const [outBlob, setOutBlob] = useState<Blob | null>(null);
  const [quality, setQuality] = useState(0.75);
  const [format, setFormat] = useState<"image/webp" | "image/jpeg" | "image/png">("image/webp");
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState("");

  const compress = async (targetFile: File, q: number, fmt: "image/webp" | "image/jpeg" | "image/png") => {
    setProcessing(true);
    setError("");
    try {
      const { img, url } = await loadImage(targetFile);
      setOrigUrl(url);
      const canvas = document.createElement("canvas");
      canvas.width = img.naturalWidth;
      canvas.height = img.naturalHeight;
      const ctx = canvas.getContext("2d")!;
      if (fmt === "image/jpeg") {
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
      }
      ctx.drawImage(img, 0, 0);
      const blob = await canvasToBlob(canvas, fmt, q);
      setOutBlob(blob);
      setOutUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return URL.createObjectURL(blob);
      });
      workspaceStorage.addHistory(
        "image-compressor",
        "Image Compressor",
        `Compressed ${targetFile.name} (${formatBytes(targetFile.size)} → ${formatBytes(blob.size)})`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Compression failed.");
    } finally {
      setProcessing(false);
    }
  };

  const onFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    setFile(f);
    compress(f, quality, format);
  };

  const savings = file && outBlob ? Math.round(((file.size - outBlob.size) / file.size) * 100) : 0;

  return (
    <GlassCard className="space-y-5">
      <label className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-violet-300/70 dark:border-violet-700/60 bg-violet-50/40 dark:bg-slate-900/50 p-8 cursor-pointer hover:border-violet-500 transition">
        <Upload className="w-8 h-8 text-violet-600 mb-2" />
        <span className="text-sm font-semibold text-slate-800 dark:text-slate-100">
          {file ? file.name : "Click to upload an image (JPG, PNG, WebP)"}
        </span>
        <span className="text-xs text-slate-500 mt-1">Processed 100% locally in your browser</span>
        <input type="file" accept="image/*" onChange={onFileChange} className="hidden" />
      </label>

      {error && (
        <div className="flex items-center gap-2 rounded-xl bg-rose-50 text-rose-700 p-3 text-xs">
          <AlertCircle className="w-4 h-4 shrink-0" /> {error}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
        <div>
          <label className="block text-xs font-semibold mb-1">Output Format</label>
          <select
            value={format}
            onChange={(e) => {
              const fmt = e.target.value as "image/webp" | "image/jpeg" | "image/png";
              setFormat(fmt);
              if (file) compress(file, quality, fmt);
            }}
            className="input-nexora"
          >
            <option value="image/webp">WebP (Smallest Size)</option>
            <option value="image/jpeg">JPEG (Universal)</option>
            <option value="image/png">PNG (Lossless)</option>
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold mb-1">Quality: {Math.round(quality * 100)}%</label>
          <input
            type="range"
            min={0.1}
            max={1}
            step={0.05}
            value={quality}
            onChange={(e) => {
              const q = Number(e.target.value);
              setQuality(q);
              if (file) compress(file, q, format);
            }}
            className="w-full accent-violet-600"
          />
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            disabled={!outBlob || processing}
            onClick={() => {
              if (!outBlob || !file) return;
              const ext = format.split("/")[1];
              const base = file.name.replace(/\.[^.]+$/, "");
              downloadBlob(outBlob, `${sanitizeFilename(base)}-compressed.${ext}`);
            }}
            className="btn-nexora flex-1 disabled:opacity-50"
          >
            {processing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
            Download
          </button>
          <button
            type="button"
            onClick={() => {
              setFile(null);
              setOrigUrl("");
              setOutUrl("");
              setOutBlob(null);
            }}
            className="btn-glass !px-3"
            title="Reset"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {file && outBlob && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
          <div className="rounded-xl border border-slate-200 dark:border-slate-700 p-3 space-y-2">
            <div className="flex justify-between text-xs font-semibold">
              <span>Original</span>
              <span>{formatBytes(file.size)}</span>
            </div>
            <img src={origUrl} alt="Original preview" className="max-h-64 w-full object-contain rounded-lg bg-slate-100 dark:bg-slate-800" />
          </div>
          <div className="rounded-xl border border-emerald-200 dark:border-emerald-800 p-3 space-y-2">
            <div className="flex justify-between text-xs font-semibold text-emerald-700 dark:text-emerald-300">
              <span>Compressed ({savings >= 0 ? `${savings}% smaller` : `${Math.abs(savings)}% larger`})</span>
              <span>{formatBytes(outBlob.size)}</span>
            </div>
            <img src={outUrl} alt="Compressed preview" className="max-h-64 w-full object-contain rounded-lg bg-slate-100 dark:bg-slate-800" />
          </div>
        </div>
      )}
    </GlassCard>
  );
}

// 2. IMAGE RESIZER
export function ImageResizerTool() {
  const [file, setFile] = useState<File | null>(null);
  const [origDims, setOrigDims] = useState({ w: 0, h: 0 });
  const [width, setWidth] = useState(1280);
  const [height, setHeight] = useState(720);
  const [lockRatio, setLockRatio] = useState(true);
  const [preview, setPreview] = useState("");
  const [error, setError] = useState("");

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    setError("");
    try {
      const { img, url } = await loadImage(f);
      setFile(f);
      setOrigDims({ w: img.naturalWidth, h: img.naturalHeight });
      setWidth(img.naturalWidth);
      setHeight(img.naturalHeight);
      setPreview(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to read image.");
    }
  };

  const handleResizeDownload = async () => {
    if (!file) return;
    try {
      const { img } = await loadImage(file);
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, width);
      canvas.height = Math.max(1, height);
      const ctx = canvas.getContext("2d")!;
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      const blob = await canvasToBlob(canvas, "image/png", 0.95);
      downloadBlob(blob, `${sanitizeFilename(file.name.replace(/\.[^.]+$/, ""))}-${width}x${height}.png`);
      workspaceStorage.addHistory("image-resizer", "Image Resizer", `Resized ${file.name} to ${width}×${height}`);
    } catch {
      setError("Resize failed.");
    }
  };

  return (
    <GlassCard className="space-y-5">
      <label className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-violet-300/70 p-7 cursor-pointer hover:border-violet-500 transition">
        <Upload className="w-7 h-7 text-violet-600 mb-2" />
        <span className="text-sm font-semibold">{file ? `${file.name} (${origDims.w}×${origDims.h})` : "Select an image to resize"}</span>
        <input type="file" accept="image/*" onChange={handleUpload} className="hidden" />
      </label>

      {error && <p className="text-xs text-rose-600">{error}</p>}

      <div className="flex flex-wrap gap-2">
        {[
          { label: "YouTube Thumbnail (1280×720)", w: 1280, h: 720 },
          { label: "Instagram Square (1080×1080)", w: 1080, h: 1080 },
          { label: "Story / Short (1080×1920)", w: 1080, h: 1920 },
          { label: "Open Graph (1200×630)", w: 1200, h: 630 },
        ].map((p) => (
          <button
            key={p.label}
            type="button"
            onClick={() => {
              setLockRatio(false);
              setWidth(p.w);
              setHeight(p.h);
            }}
            className="rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1 text-xs font-medium hover:border-violet-500"
          >
            {p.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
        <div>
          <label className="block text-xs font-semibold mb-1">Width (px)</label>
          <input
            type="number"
            min={1}
            max={8000}
            value={width}
            onChange={(e) => {
              const nw = Number(e.target.value) || 1;
              setWidth(nw);
              if (lockRatio && origDims.w > 0) setHeight(Math.round((nw / origDims.w) * origDims.h));
            }}
            className="input-nexora"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold mb-1">Height (px)</label>
          <input
            type="number"
            min={1}
            max={8000}
            value={height}
            onChange={(e) => {
              const nh = Number(e.target.value) || 1;
              setHeight(nh);
              if (lockRatio && origDims.h > 0) setWidth(Math.round((nh / origDims.h) * origDims.w));
            }}
            className="input-nexora"
          />
        </div>
        <button type="button" disabled={!file} onClick={handleResizeDownload} className="btn-nexora disabled:opacity-50">
          <Download className="w-4 h-4" />
          Resize &amp; Download PNG
        </button>
      </div>

      <label className="inline-flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300 cursor-pointer">
        <input type="checkbox" checked={lockRatio} onChange={(e) => setLockRatio(e.target.checked)} className="accent-violet-600" />
        Lock original aspect ratio
      </label>

      {preview && <img src={preview} alt="Preview" className="max-h-64 rounded-xl border border-slate-200 mx-auto object-contain" />}
    </GlassCard>
  );
}

// 3. IMAGE FORMAT CONVERTER
export function ImageFormatConverterTool() {
  const [file, setFile] = useState<File | null>(null);
  const [target, setTarget] = useState<"image/png" | "image/jpeg" | "image/webp">("image/png");
  const [quality, setQuality] = useState(0.92);
  const [status, setStatus] = useState("");

  const convert = async () => {
    if (!file) return;
    const { img } = await loadImage(file);
    const canvas = document.createElement("canvas");
    canvas.width = img.naturalWidth;
    canvas.height = img.naturalHeight;
    const ctx = canvas.getContext("2d")!;
    if (target === "image/jpeg") {
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }
    ctx.drawImage(img, 0, 0);
    const blob = await canvasToBlob(canvas, target, quality);
    const ext = target.split("/")[1];
    downloadBlob(blob, `${sanitizeFilename(file.name.replace(/\.[^.]+$/, ""))}.${ext}`);
    setStatus(`Converted successfully (${formatBytes(blob.size)})`);
    workspaceStorage.addHistory("image-format-converter", "Image Converter", `Converted ${file.name} to .${ext}`);
  };

  return (
    <GlassCard className="space-y-4">
      <label className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-violet-300/70 p-7 cursor-pointer hover:border-violet-500 transition">
        <Upload className="w-7 h-7 text-violet-600 mb-2" />
        <span className="text-sm font-semibold">{file ? file.name : "Choose JPG, PNG, or WebP image"}</span>
        <input type="file" accept="image/*" onChange={(e) => setFile(e.target.files?.[0] || null)} className="hidden" />
      </label>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
        <div>
          <label className="block text-xs font-semibold mb-1">Convert To</label>
          <select value={target} onChange={(e) => setTarget(e.target.value as "image/png" | "image/jpeg" | "image/webp")} className="input-nexora">
            <option value="image/png">PNG</option>
            <option value="image/jpeg">JPG / JPEG</option>
            <option value="image/webp">WebP</option>
          </select>
        </div>
        <div>
          <label className="block text-xs font-semibold mb-1">Quality: {Math.round(quality * 100)}%</label>
          <input type="range" min={0.3} max={1} step={0.05} value={quality} onChange={(e) => setQuality(Number(e.target.value))} className="w-full accent-violet-600" />
        </div>
        <button type="button" disabled={!file} onClick={convert} className="btn-nexora disabled:opacity-50">
          <Download className="w-4 h-4" /> Convert &amp; Download
        </button>
      </div>
      {status && <p className="text-xs font-semibold text-emerald-600 flex items-center gap-1.5"><CheckCircle2 className="w-4 h-4" /> {status}</p>}
    </GlassCard>
  );
}

// 4. IMAGE CROPPER
export function ImageCropperTool() {
  const [file, setFile] = useState<File | null>(null);
  const [imgObj, setImgObj] = useState<HTMLImageElement | null>(null);
  const [left, setLeft] = useState(10);
  const [top, setTop] = useState(10);
  const [cropW, setCropW] = useState(80);
  const [cropH, setCropH] = useState(80);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const onSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    const { img } = await loadImage(f);
    setFile(f);
    setImgObj(img);
  };

  useEffect(() => {
    if (!imgObj || !canvasRef.current) return;
    const sx = Math.round((left / 100) * imgObj.naturalWidth);
    const sy = Math.round((top / 100) * imgObj.naturalHeight);
    const sw = Math.max(10, Math.round((cropW / 100) * imgObj.naturalWidth));
    const sh = Math.max(10, Math.round((cropH / 100) * imgObj.naturalHeight));
    const canvas = canvasRef.current;
    canvas.width = Math.min(sw, imgObj.naturalWidth - sx);
    canvas.height = Math.min(sh, imgObj.naturalHeight - sy);
    const ctx = canvas.getContext("2d")!;
    ctx.drawImage(imgObj, sx, sy, canvas.width, canvas.height, 0, 0, canvas.width, canvas.height);
  }, [imgObj, left, top, cropW, cropH]);

  const applyAspect = (ratio: number) => {
    if (!imgObj) return;
    const imgRatio = imgObj.naturalWidth / imgObj.naturalHeight;
    if (imgRatio > ratio) {
      const targetW = (ratio / imgRatio) * 100;
      setCropH(100);
      setTop(0);
      setCropW(Math.round(targetW));
      setLeft(Math.round((100 - targetW) / 2));
    } else {
      const targetH = (imgRatio / ratio) * 100;
      setCropW(100);
      setLeft(0);
      setCropH(Math.round(targetH));
      setTop(Math.round((100 - targetH) / 2));
    }
  };

  const downloadCrop = async () => {
    if (!canvasRef.current || !file) return;
    const blob = await canvasToBlob(canvasRef.current, "image/png", 0.95);
    downloadBlob(blob, `${sanitizeFilename(file.name.replace(/\.[^.]+$/, ""))}-cropped.png`);
  };

  return (
    <GlassCard className="space-y-4">
      <label className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-violet-300/70 p-6 cursor-pointer hover:border-violet-500">
        <Upload className="w-7 h-7 text-violet-600 mb-1" />
        <span className="text-sm font-semibold">{file ? file.name : "Upload image to crop"}</span>
        <input type="file" accept="image/*" onChange={onSelect} className="hidden" />
      </label>

      {imgObj && (
        <>
          <div className="flex flex-wrap gap-2">
            {[
              { label: "1:1 Square", r: 1 },
              { label: "16:9 YouTube", r: 16 / 9 },
              { label: "9:16 Reels/Shorts", r: 9 / 16 },
              { label: "4:5 Portrait", r: 4 / 5 },
            ].map((p) => (
              <button key={p.label} type="button" onClick={() => applyAspect(p.r)} className="btn-glass !py-1.5 !px-3 !text-xs">
                {p.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <label>Left: {left}%<input type="range" min={0} max={80} value={left} onChange={(e) => setLeft(Number(e.target.value))} className="w-full accent-violet-600" /></label>
            <label>Top: {top}%<input type="range" min={0} max={80} value={top} onChange={(e) => setTop(Number(e.target.value))} className="w-full accent-violet-600" /></label>
            <label>Width: {cropW}%<input type="range" min={10} max={100} value={cropW} onChange={(e) => setCropW(Number(e.target.value))} className="w-full accent-violet-600" /></label>
            <label>Height: {cropH}%<input type="range" min={10} max={100} value={cropH} onChange={(e) => setCropH(Number(e.target.value))} className="w-full accent-violet-600" /></label>
          </div>

          <div className="rounded-xl bg-slate-100 dark:bg-slate-900 p-4 flex justify-center">
            <canvas ref={canvasRef} className="max-h-72 max-w-full rounded-lg shadow" />
          </div>

          <button type="button" onClick={downloadCrop} className="btn-nexora">
            <Download className="w-4 h-4" /> Download Cropped PNG
          </button>
        </>
      )}
    </GlassCard>
  );
}

// 5. COLOR GRADING
export function ColorGradingTool() {
  const [file, setFile] = useState<File | null>(null);
  const [imgObj, setImgObj] = useState<HTMLImageElement | null>(null);
  const [brightness, setBrightness] = useState(100);
  const [contrast, setContrast] = useState(100);
  const [saturate, setSaturate] = useState(100);
  const [sepia, setSepia] = useState(0);
  const [hue, setHue] = useState(0);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const onSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    const { img } = await loadImage(f);
    setFile(f);
    setImgObj(img);
  };

  useEffect(() => {
    if (!imgObj || !canvasRef.current) return;
    const canvas = canvasRef.current;
    canvas.width = imgObj.naturalWidth;
    canvas.height = imgObj.naturalHeight;
    const ctx = canvas.getContext("2d")!;
    ctx.filter = `brightness(${brightness}%) contrast(${contrast}%) saturate(${saturate}%) sepia(${sepia}%) hue-rotate(${hue}deg)`;
    ctx.drawImage(imgObj, 0, 0);
  }, [imgObj, brightness, contrast, saturate, sepia, hue]);

  const applyPreset = (b: number, c: number, s: number, sp: number, h: number) => {
    setBrightness(b); setContrast(c); setSaturate(s); setSepia(sp); setHue(h);
  };

  return (
    <GlassCard className="space-y-4">
      <label className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-violet-300/70 p-6 cursor-pointer hover:border-violet-500">
        <Upload className="w-7 h-7 text-violet-600 mb-1" />
        <span className="text-sm font-semibold">{file ? file.name : "Upload photo for live color grading"}</span>
        <input type="file" accept="image/*" onChange={onSelect} className="hidden" />
      </label>

      {imgObj && (
        <>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => applyPreset(100, 100, 100, 0, 0)} className="btn-glass !py-1.5 !px-3 !text-xs">Reset</button>
            <button type="button" onClick={() => applyPreset(104, 118, 125, 10, 0)} className="btn-glass !py-1.5 !px-3 !text-xs">Cinematic Warm</button>
            <button type="button" onClick={() => applyPreset(105, 112, 138, 0, 0)} className="btn-glass !py-1.5 !px-3 !text-xs">Vibrant Creator</button>
            <button type="button" onClick={() => applyPreset(102, 125, 0, 0, 0)} className="btn-glass !py-1.5 !px-3 !text-xs">Noir Monochrome</button>
            <button type="button" onClick={() => applyPreset(100, 110, 95, 0, 195)} className="btn-glass !py-1.5 !px-3 !text-xs">Cool Studio</button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-5 gap-3 text-xs">
            <label>Brightness ({brightness}%)<input type="range" min={40} max={180} value={brightness} onChange={(e) => setBrightness(Number(e.target.value))} className="w-full accent-violet-600" /></label>
            <label>Contrast ({contrast}%)<input type="range" min={40} max={180} value={contrast} onChange={(e) => setContrast(Number(e.target.value))} className="w-full accent-violet-600" /></label>
            <label>Saturation ({saturate}%)<input type="range" min={0} max={200} value={saturate} onChange={(e) => setSaturate(Number(e.target.value))} className="w-full accent-violet-600" /></label>
            <label>Warmth/Sepia ({sepia}%)<input type="range" min={0} max={100} value={sepia} onChange={(e) => setSepia(Number(e.target.value))} className="w-full accent-violet-600" /></label>
            <label>Hue ({hue}°)<input type="range" min={0} max={360} value={hue} onChange={(e) => setHue(Number(e.target.value))} className="w-full accent-violet-600" /></label>
          </div>

          <div className="rounded-xl bg-slate-100 dark:bg-slate-900 p-4 flex justify-center">
            <canvas ref={canvasRef} className="max-h-72 max-w-full rounded-lg shadow" />
          </div>

          <button
            type="button"
            onClick={async () => {
              if (!canvasRef.current || !file) return;
              const blob = await canvasToBlob(canvasRef.current, "image/png", 0.95);
              downloadBlob(blob, `${sanitizeFilename(file.name.replace(/\.[^.]+$/, ""))}-graded.png`);
            }}
            className="btn-nexora"
          >
            <Download className="w-4 h-4" /> Download Graded Image
          </button>
        </>
      )}
    </GlassCard>
  );
}

// 6. WATERMARK CREATOR
export function WatermarkCreatorTool() {
  const [file, setFile] = useState<File | null>(null);
  const [imgObj, setImgObj] = useState<HTMLImageElement | null>(null);
  const [text, setText] = useState("NEXORA AI");
  const [opacity, setOpacity] = useState(0.45);
  const [size, setSize] = useState(42);
  const [tiled, setTiled] = useState(false);
  const [color, setColor] = useState("#ffffff");
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const onSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    const { img } = await loadImage(f);
    setFile(f);
    setImgObj(img);
  };

  useEffect(() => {
    if (!imgObj || !canvasRef.current) return;
    const canvas = canvasRef.current;
    canvas.width = imgObj.naturalWidth;
    canvas.height = imgObj.naturalHeight;
    const ctx = canvas.getContext("2d")!;
    ctx.drawImage(imgObj, 0, 0);
    ctx.save();
    ctx.globalAlpha = opacity;
    ctx.fillStyle = color;
    ctx.font = `bold ${size}px sans-serif`;
    ctx.shadowColor = "rgba(0,0,0,0.4)";
    ctx.shadowBlur = 4;

    if (tiled) {
      ctx.rotate((-25 * Math.PI) / 180);
      const stepX = Math.max(180, size * 6);
      const stepY = Math.max(120, size * 3.5);
      for (let y = -canvas.height; y < canvas.height * 2; y += stepY) {
        for (let x = -canvas.width; x < canvas.width * 2; x += stepX) {
          ctx.fillText(text, x, y);
        }
      }
    } else {
      ctx.textAlign = "right";
      ctx.textBaseline = "bottom";
      ctx.fillText(text, canvas.width - 28, canvas.height - 24);
    }
    ctx.restore();
  }, [imgObj, text, opacity, size, tiled, color]);

  return (
    <GlassCard className="space-y-4">
      <label className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-violet-300/70 p-6 cursor-pointer hover:border-violet-500">
        <Upload className="w-7 h-7 text-violet-600 mb-1" />
        <span className="text-sm font-semibold">{file ? file.name : "Upload image to watermark"}</span>
        <input type="file" accept="image/*" onChange={onSelect} className="hidden" />
      </label>

      <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
        <div>
          <label className="block text-xs font-semibold mb-1">Watermark Text</label>
          <input value={text} onChange={(e) => setText(e.target.value)} className="input-nexora" />
        </div>
        <div>
          <label className="block text-xs font-semibold mb-1">Font Size ({size}px)</label>
          <input type="range" min={14} max={140} value={size} onChange={(e) => setSize(Number(e.target.value))} className="w-full accent-violet-600" />
        </div>
        <div>
          <label className="block text-xs font-semibold mb-1">Opacity ({Math.round(opacity * 100)}%)</label>
          <input type="range" min={0.1} max={1} step={0.05} value={opacity} onChange={(e) => setOpacity(Number(e.target.value))} className="w-full accent-violet-600" />
        </div>
        <div className="flex items-center gap-3">
          <input type="color" value={color} onChange={(e) => setColor(e.target.value)} className="h-9 w-12 rounded cursor-pointer" />
          <label className="text-xs font-semibold flex items-center gap-1.5 cursor-pointer">
            <input type="checkbox" checked={tiled} onChange={(e) => setTiled(e.target.checked)} className="accent-violet-600" />
            Diagonal Tiled
          </label>
        </div>
      </div>

      {imgObj && (
        <>
          <div className="rounded-xl bg-slate-100 dark:bg-slate-900 p-4 flex justify-center">
            <canvas ref={canvasRef} className="max-h-72 max-w-full rounded-lg shadow" />
          </div>
          <button
            type="button"
            onClick={async () => {
              if (!canvasRef.current || !file) return;
              const blob = await canvasToBlob(canvasRef.current, "image/png", 0.95);
              downloadBlob(blob, `${sanitizeFilename(file.name.replace(/\.[^.]+$/, ""))}-watermarked.png`);
            }}
            className="btn-nexora"
          >
            <Download className="w-4 h-4" /> Download Watermarked PNG
          </button>
        </>
      )}
    </GlassCard>
  );
}

// 7. BULK IMAGE PROCESSOR (ZIP EXPORT)
export function BulkImageProcessorTool() {
  const [files, setFiles] = useState<File[]>([]);
  const [format, setFormat] = useState<"image/webp" | "image/jpeg" | "image/png">("image/webp");
  const [quality, setQuality] = useState(0.8);
  const [maxWidth, setMaxWidth] = useState(1920);
  const [processing, setProcessing] = useState(false);
  const [progress, setProgress] = useState("");

  const processBatch = async () => {
    if (files.length === 0) return;
    setProcessing(true);
    setProgress("Starting batch...");
    try {
      const zip = new JSZip();
      const ext = format.split("/")[1];
      for (let i = 0; i < files.length; i++) {
        const f = files[i];
        setProgress(`Processing ${i + 1}/${files.length}: ${f.name}`);
        const { img, url } = await loadImage(f);
        let targetW = img.naturalWidth;
        let targetH = img.naturalHeight;
        if (maxWidth > 0 && targetW > maxWidth) {
          targetH = Math.round((maxWidth / targetW) * targetH);
          targetW = maxWidth;
        }
        const canvas = document.createElement("canvas");
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext("2d")!;
        if (format === "image/jpeg") {
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(0, 0, targetW, targetH);
        }
        ctx.drawImage(img, 0, 0, targetW, targetH);
        const blob = await canvasToBlob(canvas, format, quality);
        URL.revokeObjectURL(url);
        const base = sanitizeFilename(f.name.replace(/\.[^.]+$/, ""));
        zip.file(`${base}.${ext}`, blob);
      }
      setProgress("Packaging ZIP archive...");
      const zipBlob = await zip.generateAsync({ type: "blob" });
      downloadBlob(zipBlob, `nexora-bulk-images-${Date.now()}.zip`);
      setProgress(`Done! Packaged ${files.length} images into ZIP (${formatBytes(zipBlob.size)}).`);
      workspaceStorage.addHistory("bulk-image-processor", "Bulk Image Processor", `Processed ${files.length} images into ZIP`);
    } catch (err) {
      setProgress(err instanceof Error ? err.message : "Batch failed.");
    } finally {
      setProcessing(false);
    }
  };

  return (
    <GlassCard className="space-y-4">
      <label className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-violet-300/70 p-7 cursor-pointer hover:border-violet-500">
        <Upload className="w-7 h-7 text-violet-600 mb-1" />
        <span className="text-sm font-semibold">
          {files.length > 0 ? `${files.length} image(s) selected` : "Select multiple images for batch processing"}
        </span>
        <input
          type="file"
          multiple
          accept="image/*"
          onChange={(e) => setFiles(Array.from(e.target.files || []))}
          className="hidden"
        />
      </label>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div>
          <label className="block text-xs font-semibold mb-1">Output Format</label>
          <select value={format} onChange={(e) => setFormat(e.target.value as "image/webp" | "image/jpeg" | "image/png")} className="input-nexora">
            <option value="image/webp">WebP</option>
            <option value="image/jpeg">JPEG</option>
            <option value="image/png">PNG</option>
          </select>
        </div>
        <div>
          <label className="block text-xs font-semibold mb-1">Quality ({Math.round(quality * 100)}%)</label>
          <input type="range" min={0.3} max={1} step={0.05} value={quality} onChange={(e) => setQuality(Number(e.target.value))} className="w-full accent-violet-600" />
        </div>
        <div>
          <label className="block text-xs font-semibold mb-1">Max Width px (0 = keep original)</label>
          <input type="number" min={0} max={8000} value={maxWidth} onChange={(e) => setMaxWidth(Number(e.target.value) || 0)} className="input-nexora" />
        </div>
      </div>

      <button type="button" disabled={files.length === 0 || processing} onClick={processBatch} className="btn-nexora disabled:opacity-50">
        {processing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
        Process Batch &amp; Download ZIP
      </button>

      {progress && <p className="text-xs font-semibold text-violet-700 dark:text-cyan-300">{progress}</p>}
    </GlassCard>
  );
}

// 8. IMAGE METADATA (EXIF) REMOVER
export function ImageMetadataRemoverTool() {
  const [file, setFile] = useState<File | null>(null);
  const [format, setFormat] = useState<"image/jpeg" | "image/png">("image/jpeg");
  const [resultMsg, setResultMsg] = useState("");

  const clean = async () => {
    if (!file) return;
    const { img, url } = await loadImage(file);
    const canvas = document.createElement("canvas");
    canvas.width = img.naturalWidth;
    canvas.height = img.naturalHeight;
    const ctx = canvas.getContext("2d")!;
    if (format === "image/jpeg") {
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }
    ctx.drawImage(img, 0, 0);
    const blob = await canvasToBlob(canvas, format, 0.95);
    URL.revokeObjectURL(url);
    const ext = format === "image/jpeg" ? "jpg" : "png";
    downloadBlob(blob, `${sanitizeFilename(file.name.replace(/\.[^.]+$/, ""))}-clean.${ext}`);
    setResultMsg(`EXIF, GPS, and camera tags stripped cleanly (${formatBytes(blob.size)}).`);
  };

  return (
    <GlassCard className="space-y-4">
      <label className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-violet-300/70 p-7 cursor-pointer hover:border-violet-500">
        <Upload className="w-7 h-7 text-violet-600 mb-1" />
        <span className="text-sm font-semibold">{file ? file.name : "Upload photo to strip EXIF/GPS metadata"}</span>
        <input type="file" accept="image/*" onChange={(e) => setFile(e.target.files?.[0] || null)} className="hidden" />
      </label>
      <div className="flex flex-col sm:flex-row gap-3 items-end">
        <div className="flex-1">
          <label className="block text-xs font-semibold mb-1">Clean Output Format</label>
          <select value={format} onChange={(e) => setFormat(e.target.value as "image/jpeg" | "image/png")} className="input-nexora">
            <option value="image/jpeg">JPEG (Clean)</option>
            <option value="image/png">PNG (Clean)</option>
          </select>
        </div>
        <button type="button" disabled={!file} onClick={clean} className="btn-nexora disabled:opacity-50">
          <Download className="w-4 h-4" /> Strip Metadata &amp; Download
        </button>
      </div>
      {resultMsg && <p className="text-xs font-semibold text-emerald-600 flex items-center gap-1.5"><CheckCircle2 className="w-4 h-4" /> {resultMsg}</p>}
    </GlassCard>
  );
}
