import React from "react";
import { DocumentStudioWorkspace } from "@/studios/document-studio/DocumentStudioWorkspace";

export const metadata = {
  title: "Smart Document Studio",
  description: "Browser-native PDF merging, splitting, page organizing, image-to-PDF, PDF-to-image, text extraction, and on-demand Tesseract.js OCR.",
};

export default function DocumentStudioPage() {
  return (
    <div className="min-h-screen bg-nexora-soft py-8 sm:py-12">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="space-y-1.5">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 dark:bg-emerald-950/50 px-3 py-0.5 text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
            Studio 05 · 100% Local Privacy
          </span>
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white">
            Smart Document Studio
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300 max-w-2xl">
            Merge, split, reorder, rotate, convert, extract text, and run on-demand OCR — all processed privately inside your browser.
          </p>
        </div>
        <DocumentStudioWorkspace />
      </div>
    </div>
  );
}
