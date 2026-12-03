"use client";

import React, { useState } from "react";
import { PDFDocument, degrees } from "pdf-lib";
import JSZip from "jszip";
import {
  Upload,
  Download,
  ArrowUp,
  ArrowDown,
  Trash2,
  RotateCw,
  Loader2,
  Copy,
  Check,
  AlertCircle,
} from "lucide-react";
import { GlassCard } from "@/components/glass-cards/GlassCard";
import { downloadBlob, downloadText, formatBytes, sanitizeFilename } from "@/utils/cn";
import { workspaceStorage } from "@/storage/workspace";

async function loadPdfJs() {
  const pdfjs = await import("pdfjs-dist");
  pdfjs.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.mjs`;
  return pdfjs;
}

// 1. PDF MERGER
export function PdfMergerTool() {
  const [files, setFiles] = useState<File[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [msg, setMsg] = useState("");

  const move = (idx: number, dir: -1 | 1) => {
    const next = [...files];
    const target = idx + dir;
    if (target < 0 || target >= next.length) return;
    [next[idx], next[target]] = [next[target], next[idx]];
    setFiles(next);
  };

  const merge = async () => {
    if (files.length < 2) {
      setError("Please select at least 2 PDF files to merge.");
      return;
    }
    setBusy(true);
    setError("");
    setMsg("");
    try {
      const merged = await PDFDocument.create();
      for (const f of files) {
        const bytes = await f.arrayBuffer();
        const doc = await PDFDocument.load(bytes);
        const copied = await merged.copyPages(doc, doc.getPageIndices());
        copied.forEach((p) => merged.addPage(p));
      }
      const outBytes = await merged.save();
      const blob = new Blob([new Uint8Array(outBytes)], { type: "application/pdf" });
      downloadBlob(blob, `nexora-merged-${Date.now()}.pdf`);
      setMsg(`Merged ${files.length} PDFs (${merged.getPageCount()} total pages, ${formatBytes(blob.size)}).`);
      workspaceStorage.addHistory("pdf-merger", "PDF Merger", `Merged ${files.length} PDF files`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to merge PDFs. Ensure files are not password-locked.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <GlassCard className="space-y-4">
      <label className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-violet-300/70 p-7 cursor-pointer hover:border-violet-500">
        <Upload className="w-7 h-7 text-violet-600 mb-1" />
        <span className="text-sm font-semibold">Select 2 or more PDF files to merge</span>
        <input
          type="file"
          multiple
          accept="application/pdf"
          onChange={(e) => setFiles((prev) => [...prev, ...Array.from(e.target.files || [])])}
          className="hidden"
        />
      </label>

      {files.length > 0 && (
        <div className="space-y-2">
          {files.map((f, i) => (
            <div
              key={`${f.name}-${i}`}
              className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white/70 dark:bg-slate-900/60 px-3 py-2 text-xs"
            >
              <span className="font-medium truncate">
                {i + 1}. {f.name} ({formatBytes(f.size)})
              </span>
              <div className="flex items-center gap-1 shrink-0">
                <button type="button" onClick={() => move(i, -1)} className="p-1 hover:bg-slate-100 dark:hover:bg-slate-800 rounded" title="Move Up"><ArrowUp className="w-3.5 h-3.5" /></button>
                <button type="button" onClick={() => move(i, 1)} className="p-1 hover:bg-slate-100 dark:hover:bg-slate-800 rounded" title="Move Down"><ArrowDown className="w-3.5 h-3.5" /></button>
                <button type="button" onClick={() => setFiles(files.filter((_, idx) => idx !== i))} className="p-1 text-rose-500 hover:bg-rose-50 rounded" title="Remove"><Trash2 className="w-3.5 h-3.5" /></button>
              </div>
            </div>
          ))}
        </div>
      )}

      {error && <p className="text-xs text-rose-600 flex items-center gap-1.5"><AlertCircle className="w-4 h-4" /> {error}</p>}
      {msg && <p className="text-xs font-semibold text-emerald-600">{msg}</p>}

      <button type="button" disabled={files.length < 2 || busy} onClick={merge} className="btn-nexora disabled:opacity-50">
        {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
        Merge {files.length} PDFs &amp; Download
      </button>
    </GlassCard>
  );
}

// 2. PDF SPLITTER
export function PdfSplitterTool() {
  const [file, setFile] = useState<File | null>(null);
  const [pageCount, setPageCount] = useState(0);
  const [rangeText, setRangeText] = useState("1-2");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [msg, setMsg] = useState("");

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    setError("");
    setMsg("");
    try {
      const doc = await PDFDocument.load(await f.arrayBuffer());
      setFile(f);
      setPageCount(doc.getPageCount());
      setRangeText(`1-${Math.min(2, doc.getPageCount())}`);
    } catch {
      setError("Could not read PDF. Ensure it is not password-encrypted.");
    }
  };

  const parseRanges = (input: string, max: number): number[] => {
    const result = new Set<number>();
    input.split(",").forEach((part) => {
      const trimmed = part.trim();
      if (!trimmed) return;
      if (trimmed.includes("-")) {
        const [a, b] = trimmed.split("-").map((n) => parseInt(n.trim(), 10));
        if (!isNaN(a) && !isNaN(b)) {
          for (let p = Math.max(1, a); p <= Math.min(max, b); p++) result.add(p - 1);
        }
      } else {
        const n = parseInt(trimmed, 10);
        if (!isNaN(n) && n >= 1 && n <= max) result.add(n - 1);
      }
    });
    return Array.from(result).sort((a, b) => a - b);
  };

  const split = async () => {
    if (!file) return;
    const indices = parseRanges(rangeText, pageCount);
    if (indices.length === 0) {
      setError(`Enter valid page numbers between 1 and ${pageCount} (e.g., 1-3, 5).`);
      return;
    }
    setBusy(true);
    setError("");
    try {
      const src = await PDFDocument.load(await file.arrayBuffer());
      const out = await PDFDocument.create();
      const pages = await out.copyPages(src, indices);
      pages.forEach((p) => out.addPage(p));
      const bytes = await out.save();
      downloadBlob(
        new Blob([new Uint8Array(bytes)], { type: "application/pdf" }),
        `${sanitizeFilename(file.name.replace(/\.pdf$/i, ""))}-extracted.pdf`
      );
      setMsg(`Extracted ${indices.length} page(s) successfully.`);
    } catch {
      setError("Failed to split PDF.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <GlassCard className="space-y-4">
      <label className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-violet-300/70 p-7 cursor-pointer hover:border-violet-500">
        <Upload className="w-7 h-7 text-violet-600 mb-1" />
        <span className="text-sm font-semibold">
          {file ? `${file.name} (${pageCount} pages)` : "Select a PDF file to split"}
        </span>
        <input type="file" accept="application/pdf" onChange={handleFile} className="hidden" />
      </label>

      {file && (
        <div className="flex flex-col sm:flex-row gap-3 items-end">
          <div className="flex-1">
            <label className="block text-xs font-semibold mb-1">
              Pages to Extract (1 to {pageCount}, e.g. 1-3, 5)
            </label>
            <input value={rangeText} onChange={(e) => setRangeText(e.target.value)} className="input-nexora" />
          </div>
          <button type="button" disabled={busy} onClick={split} className="btn-nexora">
            {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
            Extract Pages
          </button>
        </div>
      )}

      {error && <p className="text-xs text-rose-600">{error}</p>}
      {msg && <p className="text-xs font-semibold text-emerald-600">{msg}</p>}
    </GlassCard>
  );
}

// 3. IMAGE TO PDF
export function ImageToPdfTool() {
  const [files, setFiles] = useState<File[]>([]);
  const [layout, setLayout] = useState<"fit" | "a4">("a4");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");

  const imageToPngBytes = (file: File): Promise<ArrayBuffer> =>
    new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement("canvas");
        canvas.width = img.naturalWidth;
        canvas.height = img.naturalHeight;
        const ctx = canvas.getContext("2d")!;
        ctx.drawImage(img, 0, 0);
        URL.revokeObjectURL(url);
        canvas.toBlob((blob) => {
          if (!blob) return reject(new Error("Encode error"));
          blob.arrayBuffer().then(resolve).catch(reject);
        }, "image/png");
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        reject(new Error("Invalid image"));
      };
      img.src = url;
    });

  const buildPdf = async () => {
    if (files.length === 0) return;
    setBusy(true);
    setMsg("");
    try {
      const pdf = await PDFDocument.create();
      for (const f of files) {
        const embedded =
          f.type === "image/jpeg"
            ? await pdf.embedJpg(await f.arrayBuffer())
            : await pdf.embedPng(await imageToPngBytes(f));
        if (layout === "a4") {
          const page = pdf.addPage([595.28, 841.89]);
          const margin = 32;
          const maxW = 595.28 - margin * 2;
          const maxH = 841.89 - margin * 2;
          const scale = Math.min(maxW / embedded.width, maxH / embedded.height, 1);
          const w = embedded.width * scale;
          const h = embedded.height * scale;
          page.drawImage(embedded, {
            x: (595.28 - w) / 2,
            y: (841.89 - h) / 2,
            width: w,
            height: h,
          });
        } else {
          const page = pdf.addPage([embedded.width, embedded.height]);
          page.drawImage(embedded, { x: 0, y: 0, width: embedded.width, height: embedded.height });
        }
      }
      const bytes = await pdf.save();
      downloadBlob(new Blob([new Uint8Array(bytes)], { type: "application/pdf" }), `nexora-images-${Date.now()}.pdf`);
      setMsg(`Created ${files.length}-page PDF successfully!`);
    } catch {
      setMsg("Failed to build PDF. Please check image files.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <GlassCard className="space-y-4">
      <label className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-violet-300/70 p-7 cursor-pointer hover:border-violet-500">
        <Upload className="w-7 h-7 text-violet-600 mb-1" />
        <span className="text-sm font-semibold">
          {files.length > 0 ? `${files.length} image(s) queued` : "Select JPG, PNG, or WebP images"}
        </span>
        <input type="file" multiple accept="image/*" onChange={(e) => setFiles(Array.from(e.target.files || []))} className="hidden" />
      </label>

      <div className="flex flex-col sm:flex-row gap-3 items-end">
        <div className="flex-1">
          <label className="block text-xs font-semibold mb-1">Page Layout</label>
          <select value={layout} onChange={(e) => setLayout(e.target.value as "fit" | "a4")} className="input-nexora">
            <option value="a4">A4 Centered (Print Ready)</option>
            <option value="fit">Fit to Original Image Dimensions</option>
          </select>
        </div>
        <button type="button" disabled={files.length === 0 || busy} onClick={buildPdf} className="btn-nexora disabled:opacity-50">
          {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
          Create PDF
        </button>
      </div>
      {msg && <p className="text-xs font-semibold text-emerald-600">{msg}</p>}
    </GlassCard>
  );
}

// 4. PDF TO IMAGE
export function PdfToImageTool() {
  const [file, setFile] = useState<File | null>(null);
  const [scale, setScale] = useState(1.5);
  const [rendered, setRendered] = useState<{ page: number; dataUrl: string }[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const renderPages = async () => {
    if (!file) return;
    setBusy(true);
    setError("");
    setRendered([]);
    try {
      const pdfjs = await loadPdfJs();
      const pdf = await pdfjs.getDocument({ data: await file.arrayBuffer() }).promise;
      const out: { page: number; dataUrl: string }[] = [];
      const limit = Math.min(pdf.numPages, 25);
      for (let i = 1; i <= limit; i++) {
        const page = await pdf.getPage(i);
        const viewport = page.getViewport({ scale });
        const canvas = document.createElement("canvas");
        canvas.width = viewport.width;
        canvas.height = viewport.height;
        const ctx = canvas.getContext("2d")!;
        await page.render({ canvasContext: ctx, viewport }).promise;
        out.push({ page: i, dataUrl: canvas.toDataURL("image/png") });
      }
      setRendered(out);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to render PDF pages.");
    } finally {
      setBusy(false);
    }
  };

  const downloadZip = async () => {
    const zip = new JSZip();
    for (const item of rendered) {
      const res = await fetch(item.dataUrl);
      zip.file(`page-${item.page}.png`, await res.blob());
    }
    const zipBlob = await zip.generateAsync({ type: "blob" });
    downloadBlob(zipBlob, `nexora-pdf-pages-${Date.now()}.zip`);
  };

  return (
    <GlassCard className="space-y-4">
      <label className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-violet-300/70 p-7 cursor-pointer hover:border-violet-500">
        <Upload className="w-7 h-7 text-violet-600 mb-1" />
        <span className="text-sm font-semibold">{file ? file.name : "Select PDF to render as PNG images"}</span>
        <input type="file" accept="application/pdf" onChange={(e) => setFile(e.target.files?.[0] || null)} className="hidden" />
      </label>

      <div className="flex flex-col sm:flex-row gap-3 items-end">
        <div className="flex-1">
          <label className="block text-xs font-semibold mb-1">Render Resolution Scale: {scale}x</label>
          <input type="range" min={1} max={2.5} step={0.25} value={scale} onChange={(e) => setScale(Number(e.target.value))} className="w-full accent-violet-600" />
        </div>
        <button type="button" disabled={!file || busy} onClick={renderPages} className="btn-nexora disabled:opacity-50">
          {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : "Render Pages"}
        </button>
        {rendered.length > 0 && (
          <button type="button" onClick={downloadZip} className="btn-glass">
            <Download className="w-4 h-4" /> Download All ZIP
          </button>
        )}
      </div>

      {error && <p className="text-xs text-rose-600">{error}</p>}

      {rendered.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 pt-2">
          {rendered.map((r) => (
            <div key={r.page} className="rounded-xl border border-slate-200 dark:border-slate-700 p-2 space-y-2 bg-white/70 dark:bg-slate-900">
              <img src={r.dataUrl} alt={`Page ${r.page}`} className="w-full rounded-lg border" />
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold">Page {r.page}</span>
                <a href={r.dataUrl} download={`page-${r.page}.png`} className="text-violet-600 font-semibold hover:underline">
                  PNG ↓
                </a>
              </div>
            </div>
          ))}
        </div>
      )}
    </GlassCard>
  );
}

// 5. PDF TO TEXT
export function PdfToTextTool() {
  const [file, setFile] = useState<File | null>(null);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState("");

  const extract = async () => {
    if (!file) return;
    setBusy(true);
    setError("");
    try {
      const pdfjs = await loadPdfJs();
      const pdf = await pdfjs.getDocument({ data: await file.arrayBuffer() }).promise;
      const chunks: string[] = [];
      for (let i = 1; i <= pdf.numPages; i++) {
        const page = await pdf.getPage(i);
        const content = await page.getTextContent();
        const pageStr = content.items
          .map((item) => ("str" in item ? item.str : ""))
          .join(" ");
        chunks.push(`--- Page ${i} ---\n${pageStr}`);
      }
      setText(chunks.join("\n\n"));
    } catch {
      setError("Failed to extract text from PDF.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <GlassCard className="space-y-4">
      <label className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-violet-300/70 p-7 cursor-pointer hover:border-violet-500">
        <Upload className="w-7 h-7 text-violet-600 mb-1" />
        <span className="text-sm font-semibold">{file ? file.name : "Upload a text-based PDF"}</span>
        <input type="file" accept="application/pdf" onChange={(e) => setFile(e.target.files?.[0] || null)} className="hidden" />
      </label>

      <div className="flex flex-wrap gap-2">
        <button type="button" disabled={!file || busy} onClick={extract} className="btn-nexora disabled:opacity-50">
          {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : "Extract Text"}
        </button>
        {text && (
          <>
            <button
              type="button"
              onClick={() => {
                navigator.clipboard.writeText(text);
                setCopied(true);
                setTimeout(() => setCopied(false), 1800);
              }}
              className="btn-glass"
            >
              {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
              {copied ? "Copied" : "Copy Text"}
            </button>
            <button
              type="button"
              onClick={() => downloadText(text, `${sanitizeFilename(file?.name.replace(/\.pdf$/i, "") || "extracted")}.txt`)}
              className="btn-glass"
            >
              <Download className="w-4 h-4" /> Download .TXT
            </button>
          </>
        )}
      </div>

      {error && <p className="text-xs text-rose-600">{error}</p>}

      {text && (
        <textarea
          rows={12}
          value={text}
          readOnly
          className="input-nexora font-mono text-xs"
        />
      )}
    </GlassCard>
  );
}

// 6. PDF PAGE ORGANIZER
export function PdfPageOrganizerTool() {
  const [file, setFile] = useState<File | null>(null);
  const [pages, setPages] = useState<{ origIndex: number; rotation: number }[]>([]);
  const [busy, setBusy] = useState(false);

  const onFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    const doc = await PDFDocument.load(await f.arrayBuffer());
    setFile(f);
    setPages(doc.getPageIndices().map((idx) => ({ origIndex: idx, rotation: 0 })));
  };

  const move = (i: number, d: -1 | 1) => {
    const n = [...pages];
    const t = i + d;
    if (t < 0 || t >= n.length) return;
    [n[i], n[t]] = [n[t], n[i]];
    setPages(n);
  };

  const rotate = (i: number) => {
    setPages((prev) => prev.map((p, idx) => (idx === i ? { ...p, rotation: (p.rotation + 90) % 360 } : p)));
  };

  const exportPdf = async () => {
    if (!file || pages.length === 0) return;
    setBusy(true);
    try {
      const src = await PDFDocument.load(await file.arrayBuffer());
      const out = await PDFDocument.create();
      for (const item of pages) {
        const [copied] = await out.copyPages(src, [item.origIndex]);
        if (item.rotation) copied.setRotation(degrees((copied.getRotation().angle + item.rotation) % 360));
        out.addPage(copied);
      }
      const bytes = await out.save();
      downloadBlob(
        new Blob([new Uint8Array(bytes)], { type: "application/pdf" }),
        `${sanitizeFilename(file.name.replace(/\.pdf$/i, ""))}-organized.pdf`
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <GlassCard className="space-y-4">
      <label className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-violet-300/70 p-7 cursor-pointer hover:border-violet-500">
        <Upload className="w-7 h-7 text-violet-600 mb-1" />
        <span className="text-sm font-semibold">{file ? `${file.name} (${pages.length} active pages)` : "Upload PDF to reorder, rotate, or delete pages"}</span>
        <input type="file" accept="application/pdf" onChange={onFile} className="hidden" />
      </label>

      {pages.length > 0 && (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 gap-3">
            {pages.map((p, i) => (
              <div key={`${p.origIndex}-${i}`} className="rounded-xl border border-slate-200 dark:border-slate-700 p-3 text-center space-y-2 bg-white/70 dark:bg-slate-900">
                <p className="text-xs font-bold">Page {p.origIndex + 1}</p>
                <p className="text-[11px] text-slate-500">Rotation: {p.rotation}°</p>
                <div className="flex justify-center gap-1">
                  <button type="button" onClick={() => move(i, -1)} className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800" title="Move Left"><ArrowUp className="w-3.5 h-3.5 -rotate-90" /></button>
                  <button type="button" onClick={() => rotate(i)} className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800" title="Rotate 90°"><RotateCw className="w-3.5 h-3.5" /></button>
                  <button type="button" onClick={() => move(i, 1)} className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800" title="Move Right"><ArrowDown className="w-3.5 h-3.5 -rotate-90" /></button>
                  <button type="button" onClick={() => setPages(pages.filter((_, idx) => idx !== i))} className="p-1 rounded text-rose-500 hover:bg-rose-50" title="Delete"><Trash2 className="w-3.5 h-3.5" /></button>
                </div>
              </div>
            ))}
          </div>
          <button type="button" disabled={busy} onClick={exportPdf} className="btn-nexora">
            {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
            Export Organized PDF
          </button>
        </>
      )}
    </GlassCard>
  );
}
