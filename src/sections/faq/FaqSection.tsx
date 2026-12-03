"use client";

import React, { useState } from "react";
import { ChevronDown } from "lucide-react";
import { GlassCard } from "@/components/glass-cards/GlassCard";

export const faqItems = [
  {
    q: "Are Nexora AI's native tools really free without paid APIs?",
    a: "Yes. Every native tool — including Image Compression, Resizing, PDF Merging/Splitting, QR Codes, SEO Keyword Analysis, Bulk .EML Email Drafts, Proposals, and Invoices — runs directly in your browser using open-source libraries at zero cost.",
  },
  {
    q: "Are my files, PDFs, or images uploaded to a remote server?",
    a: "No. All browser-native tools process your files locally inside your device's memory (HTML5 Canvas, pdf-lib, PDF.js, JSZip). Your private documents never leave your browser.",
  },
  {
    q: "How do Official AI Tools and Custom Gemini Tools work?",
    a: "Nexora AI clearly labels external platforms. You can craft structured prompts inside Nexora's Prompt Studio, copy them in one click, and launch Saqib's custom Gemini Image & Voiceover tools or verified official platforms (ChatGPT, Gemini, Claude, Canva, etc.) securely in a new tab.",
  },
  {
    q: "Do I need to create an account to use Nexora AI?",
    a: "No registration is required. Your favorites, recent tools, and saved prompts are stored locally in your browser's localStorage and can be exported or cleared anytime.",
  },
  {
    q: "What is the Optional Local Python Backend mode?",
    a: "For heavier tasks that free static web hosting cannot execute (such as authorized yt-dlp video metadata inspection or authorized local SMTP email delivery), Nexora AI includes an optional FastAPI Python backend you can run locally on your laptop.",
  },
  {
    q: "Can I install Nexora AI on my phone or desktop?",
    a: "Yes. Nexora AI is built as a Progressive Web App (PWA) with a web manifest and responsive mobile-first design so you can add it directly to your home screen.",
  },
];

export function FaqSection() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <div className="space-y-3 max-w-3xl mx-auto">
      {faqItems.map((item, idx) => {
        const isOpen = openIndex === idx;
        return (
          <GlassCard key={item.q} className="!p-0 overflow-hidden">
            <button
              type="button"
              onClick={() => setOpenIndex(isOpen ? null : idx)}
              className="w-full flex items-center justify-between gap-4 px-5 py-4 text-left"
              aria-expanded={isOpen}
            >
              <span className="text-sm sm:text-base font-semibold text-slate-900 dark:text-white">
                {item.q}
              </span>
              <ChevronDown
                className={`w-4 h-4 text-violet-600 shrink-0 transition-transform duration-200 ${
                  isOpen ? "rotate-180" : ""
                }`}
              />
            </button>
            {isOpen && (
              <div className="px-5 pb-4 text-sm text-slate-600 dark:text-slate-300 leading-relaxed border-t border-slate-100 dark:border-slate-800 pt-3">
                {item.a}
              </div>
            )}
          </GlassCard>
        );
      })}
    </div>
  );
}
