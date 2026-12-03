import React from "react";
import { FaqSection } from "@/sections/faq/FaqSection";

export const metadata = {
  title: "Frequently Asked Questions",
  description: "Answers about Nexora AI's browser-native privacy, zero-cost tools, custom Gemini integrations, and optional local backend.",
};

export default function FaqPage() {
  return (
    <div className="min-h-screen bg-nexora-soft py-12 sm:py-16">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="text-center space-y-2">
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white">
            Frequently Asked Questions
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Everything you need to know about using Nexora AI safely and effectively.
          </p>
        </div>
        <FaqSection />
      </div>
    </div>
  );
}
