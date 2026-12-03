import React from "react";
import { MediaStudioWorkspace } from "@/studios/media-studio/MediaStudioWorkspace";

export const metadata = {
  title: "Media Processing Studio",
  description: "Browser-native audio extraction & trimming (WAV), video trimming & aspect ratio export (WebM), PNG frame extraction, and SRT/VTT subtitle editing.",
};

export default function MediaStudioPage() {
  return (
    <div className="min-h-screen bg-nexora-soft py-8 sm:py-12">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="space-y-1.5">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-cyan-50 dark:bg-cyan-950/50 px-3 py-0.5 text-[11px] font-bold text-cyan-700 dark:text-cyan-300">
            Studio 06 · Browser Media APIs
          </span>
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white">
            Media Processing Studio
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300 max-w-2xl">
            Extract &amp; trim audio to WAV, trim &amp; re-frame video clips to WebM, capture full-resolution PNG frames, and edit SRT/VTT subtitles locally.
          </p>
        </div>
        <MediaStudioWorkspace />
      </div>
    </div>
  );
}
