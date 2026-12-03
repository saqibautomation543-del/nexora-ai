import React from "react";
import { GlassCard } from "@/components/glass-cards/GlassCard";

export const metadata = {
  title: "Privacy Policy",
  description: "How Nexora AI processes files locally in your browser without collecting personal documents or credentials.",
};

export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-nexora-soft py-12 sm:py-16">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 space-y-6">
        <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white">
          Privacy Policy
        </h1>
        <GlassCard className="!p-7 space-y-4 text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">1. Browser-Native Processing</h2>
          <p>
            Nexora AI&apos;s native tools (image processing, PDF editing, CSV cleaning, QR codes, passwords, SEO analysis, bulk .eml drafts, and business document builders) run locally inside your web browser. Your files and text inputs are not uploaded to any Nexora server.
          </p>
          <h2 className="text-base font-bold text-slate-900 dark:text-white">2. Local Workspace Storage</h2>
          <p>
            Optional preferences such as dark/light theme, favorite tools, saved prompts, and recent history are stored strictly in your browser&apos;s `localStorage`. You can export or wipe all stored data anytime from your Workspace or Settings page.
          </p>
          <h2 className="text-base font-bold text-slate-900 dark:text-white">3. Credentials &amp; Security</h2>
          <p>
            Nexora AI never asks for or stores raw email passwords, third-party session cookies, or private API keys in browser storage.
          </p>
          <h2 className="text-base font-bold text-slate-900 dark:text-white">4. External AI Links</h2>
          <p>
            When you click an Official External AI Tool or Custom Gemini integration link, you leave Nexora AI and open that third-party website in a new tab. Those services operate under their own privacy policies and terms.
          </p>
        </GlassCard>
      </div>
    </div>
  );
}
