import React from "react";
import { ImageStudioWorkspace } from "@/studios/image-studio/ImageStudioWorkspace";

export const metadata = {
  title: "Professional Image Studio",
  description:
    "Browser-native image resizing (Fit/Fill/Stretch & Batch ZIP), real compression, PNG/JPG/WebP conversion, cropping, enhancement, and background cutout.",
};

export default function ImageStudioPage() {
  return (
    <div className="min-h-screen bg-nexora-soft py-8 sm:py-12">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="space-y-1.5">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 px-3 py-0.5 text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
            Ready to Use · 100% Browser Native
          </span>
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white">
            Professional Image Studio
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300 max-w-2xl">
            Resize, compress, convert, crop, enhance, and batch-process images directly in your browser with verified pixel dimensions and zero server uploads.
          </p>
        </div>

        <ImageStudioWorkspace />
      </div>
    </div>
  );
}
