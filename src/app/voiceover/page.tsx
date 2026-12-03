import React from "react";
import { FloatingBubbles } from "@/components/three-d/FloatingBubbles";
import { VoiceoverStudioWorkspace } from "@/studios/voiceover-studio/VoiceoverStudioWorkspace";

export const metadata = {
  title: "Nexora Voice Studio — AI Voiceover Generator",
  description:
    "Generate downloadable MP3 & WAV voiceovers in English, Urdu, and Hindi with neural voices, instant browser speech preview, waveform player, and bulk ZIP export.",
};

export default function VoiceoverPage() {
  return (
    <div className="relative w-full min-h-screen bg-nexora-soft py-8 sm:py-12 overflow-x-clip">
      <FloatingBubbles variant="section" />
      <div className="relative z-10 w-full mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="space-y-1.5">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-violet-100 dark:bg-violet-950/60 px-3 py-0.5 text-[11px] font-bold text-violet-700 dark:text-cyan-300">
            Nexora Voice Studio · Neural MP3 &amp; WAV + Instant Preview
          </span>
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white">
            Nexora Voice Studio
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300 max-w-2xl">
            Turn scripts into studio-quality voiceovers in American English, British English, Urdu, and Hindi — with real waveform previews, MP3/WAV downloads, and bulk ZIP batching.
          </p>
        </div>

        <VoiceoverStudioWorkspace />
      </div>
    </div>
  );
}
