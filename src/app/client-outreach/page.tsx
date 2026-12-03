import React from "react";
import { ClientOutreachWorkspace } from "@/studios/client-outreach/ClientOutreachWorkspace";

export const metadata = {
  title: "Client Outreach Studio",
  description: "Consent-aware bulk personalized .EML email draft generator, CSV contact validation, duplicate removal, and follow-up templates.",
};

export default function ClientOutreachPage() {
  return (
    <div className="min-h-screen bg-nexora-soft py-8 sm:py-12">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="space-y-1.5">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 dark:bg-emerald-950/50 px-3 py-0.5 text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
            Studio 04 · 100% Browser Native · Consent-Aware
          </span>
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white">
            Client Outreach Studio
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300 max-w-2xl">
            Validate contact lists, personalize outreach templates with dynamic variables, preview every message, and export verified .EML draft batches as a ZIP — zero paid email APIs required.
          </p>
        </div>
        <ClientOutreachWorkspace />
      </div>
    </div>
  );
}
