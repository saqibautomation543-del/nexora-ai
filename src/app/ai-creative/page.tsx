import React from "react";
import { FloatingBubbles } from "@/components/three-d/FloatingBubbles";
import { AiCreativeStudioWorkspace } from "@/studios/ai-creative/AiCreativeStudioWorkspace";

export const metadata = {
  title: "AI Creative Studio",
  description: "Prompt workspace, bulk prompt batches, native voiceover preview, custom Gemini tools, and curated Official AI Hub.",
};

export default function AiCreativePage() {
  return (
    <div className="relative min-h-screen bg-nexora-soft py-8 sm:py-12 overflow-hidden">
      <FloatingBubbles variant="subtle" />
      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="space-y-1.5">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-violet-100 dark:bg-violet-950/60 px-3 py-0.5 text-[11px] font-bold text-violet-700 dark:text-cyan-300">
            Studio 01 · Native Prep + Custom &amp; Official AI
          </span>
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white">
            AI Creative Studio
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300 max-w-2xl">
            Prepare structured image prompts, organize bulk CSV batches, preview voiceovers natively, and launch Saqib&apos;s custom Gemini tools alongside verified official AI platforms.
          </p>
        </div>
        <AiCreativeStudioWorkspace />
      </div>
    </div>
  );
}
