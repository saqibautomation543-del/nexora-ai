import React from "react";
import { AiCreativeStudioWorkspace } from "@/studios/ai-creative/AiCreativeStudioWorkspace";

export const metadata = {
  title: "Explore Official & Custom AI Tools",
  description: "Curated directory of verified official AI platforms and Saqib Khan's custom Gemini integrations.",
};

export default function ExploreAiPage() {
  return (
    <div className="min-h-screen bg-nexora-soft py-8 sm:py-12">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="space-y-1.5">
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white">
            Explore Official &amp; Custom AI Tools
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300 max-w-2xl">
            Direct, verified entry points to leading AI platforms and configured owner tools. External links open securely in a new tab.
          </p>
        </div>
        <AiCreativeStudioWorkspace initialTab="hub" />
      </div>
    </div>
  );
}
