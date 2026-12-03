import React from "react";
import { CreatorStudioWorkspace } from "@/studios/creator-studio/CreatorStudioWorkspace";

export const metadata = {
  title: "Creator Intelligence Studio",
  description: "Video URL analyzer, unified content SEO workspace, 1280x720 Canvas thumbnail editor, and transparent engagement calculator.",
};

export default function CreatorStudioPage() {
  return (
    <div className="min-h-screen bg-nexora-soft py-8 sm:py-12">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="space-y-1.5">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 dark:bg-blue-950/60 px-3 py-0.5 text-[11px] font-bold text-blue-700 dark:text-blue-300">
            Studio 03 · Creator Optimization
          </span>
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white">
            Creator Intelligence Studio
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300 max-w-2xl">
            Inspect public video metadata, optimize titles and keywords, design 1280×720 thumbnails on Canvas, and measure engagement transparently.
          </p>
        </div>
        <CreatorStudioWorkspace />
      </div>
    </div>
  );
}
