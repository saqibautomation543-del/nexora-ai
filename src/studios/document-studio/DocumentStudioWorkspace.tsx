"use client";

import React, { useState } from "react";
import {
  FilePlus2,
  Scissors,
  FileImage,
  Images,
  FileText,
  ScanText,
  Upload,
  Loader2,
  Copy,
  Download,
} from "lucide-react";
import {
  PdfMergerTool,
  PdfSplitterTool,
  ImageToPdfTool,
  PdfToImageTool,
  PdfToTextTool,
  PdfPageOrganizerTool,
} from "@/modules/pdf-document-studio/PdfToolsSuite";
import { downloadText } from "@/utils/cn";

type DocTab = "merge" | "organize" | "split" | "img2pdf" | "pdf2img" | "text" | "ocr";

function LazyOcrPanel() {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState("");
  const [progress, setProgress] = useState("");
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);

  const runOcr = async () => {
    if (!file) return;
    setBusy(true);
    setText("");
    setProgress("Loading Tesseract.js OCR engine (first run downloads English language model)...");
    try {
      const Tesseract = await import("tesseract.js");
      const res = await Tesseract.recognize(file, "eng", {
        logger: (m) => {
          if (m.status) {
            const pct = typeof m.progress === "number" ? ` (${Math.round(m.progress * 100)}%)` : "";
            setProgress(`${m.status}${pct}`);
          }
        },
      });
      setText(res.data.text || "No readable text detected.");
      setProgress("OCR completed locally in your browser.");
    } catch (err) {
      setProgress(err instanceof Error ? `OCR error: ${err.message}` : "OCR failed.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="glass-panel rounded-2xl p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <span className="inline-block rounded-full bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 px-2.5 py-0.5 text-[10px] font-bold text-amber-700 dark:text-amber-300 mb-1">
            Requires Model Download (Loaded On-Demand Only)
          </span>
          <h2 className="text-base font-bold text-slate-900 dark:text-white">Browser OCR — Extract Text from Images</h2>
        </div>
      </div>

      <label className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-300 dark:border-slate-700 p-6 cursor-pointer hover:border-violet-500">
        <Upload className="w-6 h-6 text-violet-600 mb-1" />
        <span className="text-xs font-semibold">{file ? file.name : "Upload JPG, PNG, or WebP screenshot/document"}</span>
        <input
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (!f) return;
            setFile(f);
            setPreview(URL.createObjectURL(f));
          }}
        />
      </label>

      {preview && <img src={preview} alt="OCR source" className="max-h-56 rounded-xl border mx-auto object-contain" />}

      <div className="flex flex-wrap gap-2">
        <button type="button" disabled={!file || busy} onClick={runOcr} className="btn-nexora !text-xs disabled:opacity-50">
          {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <ScanText className="w-4 h-4" />}
          {busy ? "Recognizing Text..." : "Run Local OCR (English)"}
        </button>
        {text && (
          <>
            <button type="button" onClick={() => navigator.clipboard.writeText(text)} className="btn-glass !text-xs">
              <Copy className="w-3.5 h-3.5" /> Copy
            </button>
            <button type="button" onClick={() => downloadText(text, "nexora-ocr-text.txt")} className="btn-glass !text-xs">
              <Download className="w-3.5 h-3.5" /> Download .TXT
            </button>
          </>
        )}
      </div>

      {progress && <p className="text-xs font-semibold text-violet-700 dark:text-cyan-300">{progress}</p>}
      {text && <textarea rows={8} value={text} readOnly className="input-nexora font-mono text-xs" />}
    </div>
  );
}

export function DocumentStudioWorkspace({ initialTab = "merge" }: { initialTab?: DocTab }) {
  const [tab, setTab] = useState<DocTab>(initialTab);

  const tabs: { id: DocTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: "merge", label: "Merge PDFs", icon: FilePlus2 },
    { id: "organize", label: "Page Organizer", icon: Images },
    { id: "split", label: "Split PDF", icon: Scissors },
    { id: "img2pdf", label: "Image to PDF", icon: FileImage },
    { id: "pdf2img", label: "PDF to Image", icon: Images },
    { id: "text", label: "PDF Text Extract", icon: FileText },
    { id: "ocr", label: "Image OCR", icon: ScanText },
  ];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <aside className="lg:col-span-3 glass-panel rounded-2xl p-3 space-y-1.5">
        <p className="px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400">
          Document Operations
        </p>
        {tabs.map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`w-full flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition ${
                tab === t.id
                  ? "bg-nexora-gradient text-white shadow-md"
                  : "text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{t.label}</span>
            </button>
          );
        })}
      </aside>

      <div className="lg:col-span-9">
        {tab === "merge" && <PdfMergerTool />}
        {tab === "organize" && <PdfPageOrganizerTool />}
        {tab === "split" && <PdfSplitterTool />}
        {tab === "img2pdf" && <ImageToPdfTool />}
        {tab === "pdf2img" && <PdfToImageTool />}
        {tab === "text" && <PdfToTextTool />}
        {tab === "ocr" && <LazyOcrPanel />}
      </div>
    </div>
  );
}
