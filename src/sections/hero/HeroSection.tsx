"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  ArrowRight,
  Sparkles,
  Search,
  ShieldCheck,
  Zap,
  Layers,
  FileText,
  Image as ImageIcon,
  Mail,
} from "lucide-react";
import { brandingConfig } from "@/config/branding.config";
import { toolsConfig } from "@/config/tools.config";
import { DynamicIcon } from "@/components/ui/DynamicIcon";
import { toolRoute } from "@/lib/studioRoutes";
import { openNexoraAssistant } from "@/components/assistant/openAssistant";

export function HeroSection() {
  const [query, setQuery] = useState("");
  const router = useRouter();

  const suggestions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return toolsConfig
      .filter((t) =>
        [t.name, t.categoryLabel, t.shortDescription, ...t.keywords]
          .join(" ")
          .toLowerCase()
          .includes(q)
      )
      .slice(0, 6);
  }, [query]);

  return (
    <section className="relative overflow-hidden bg-nexora-soft pt-12 pb-16 sm:pt-16 sm:pb-24">
      {/* Subtle animated ambient orbs */}
      <div className="pointer-events-none absolute -top-24 left-1/4 h-72 w-72 rounded-full bg-violet-400/15 blur-3xl animate-pulse-soft" />
      <div className="pointer-events-none absolute top-20 right-10 h-64 w-64 rounded-full bg-cyan-400/15 blur-3xl animate-pulse-soft" />

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 relative">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-8 items-center">
          {/* Left Content */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
            className="lg:col-span-7 space-y-6"
          >
            <div className="inline-flex items-center gap-2 rounded-full border border-violet-200/80 dark:border-violet-800/70 bg-white/80 dark:bg-slate-900/70 px-3.5 py-1.5 text-xs font-semibold text-violet-700 dark:text-cyan-300 shadow-sm backdrop-blur">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Browser-Native Privacy · Zero Paid APIs · Emerson University Innovation</span>
            </div>

            <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-slate-900 dark:text-white leading-[1.08]">
              Everything You Need.{" "}
              <span className="text-gradient-nexora">One Powerful Platform.</span>
            </h1>

            <p className="max-w-2xl text-base sm:text-lg text-slate-600 dark:text-slate-300 leading-relaxed">
              Create extraordinary content, automate repetitive tasks, discover opportunities, and unlock your digital potential with{" "}
              <strong className="text-slate-900 dark:text-white">Nexora AI</strong> — uniting{" "}
              {toolsConfig.length} functional productivity tools, custom Gemini workspaces, and verified AI platforms in one clean ecosystem.
            </p>

            {/* Primary & Secondary CTAs */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link href="/#studios" className="btn-nexora !px-6 !py-3 !text-sm">
                Explore All Tools
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link href="/ai-creative" className="btn-glass !px-6 !py-3 !text-sm">
                <Sparkles className="w-4 h-4 text-violet-600" />
                Discover AI Studio
              </Link>
              <button
                type="button"
                onClick={() => openNexoraAssistant("chat")}
                className="btn-glass !px-5 !py-3 !text-sm"
              >
                Ask Nexora Assistant
              </button>
            </div>

            {/* Section 3: Instant Global Tool Search Bar */}
            <div className="relative max-w-xl pt-2">
              <div className="glass-panel rounded-2xl p-1.5 flex items-center gap-2">
                <Search className="w-5 h-5 text-violet-600 ml-2.5 shrink-0" />
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && suggestions[0]) {
                      router.push(toolRoute(suggestions[0]));
                    }
                  }}
                  placeholder="What do you want to do? e.g. Compress image, Merge PDF, Invoice, Gemini..."
                  className="w-full bg-transparent py-2 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => setQuery("")}
                    className="text-xs text-slate-400 hover:text-slate-600 px-2"
                  >
                    Clear
                  </button>
                )}
              </div>

              {suggestions.length > 0 && (
                <div className="absolute left-0 right-0 mt-2 z-30 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-2xl p-2 space-y-1">
                  {suggestions.map((tool) => (
                    <button
                      key={tool.slug}
                      type="button"
                      onClick={() => router.push(toolRoute(tool))}
                      className="w-full flex items-center justify-between gap-3 rounded-xl px-3 py-2 text-left hover:bg-violet-50 dark:hover:bg-slate-800 transition"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <DynamicIcon name={tool.icon} className="w-4 h-4 text-violet-600 shrink-0" />
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                            {tool.name}
                          </p>
                          <p className="text-xs text-slate-500 truncate">{tool.categoryLabel}</p>
                        </div>
                      </div>
                      <ArrowRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    </button>
                  ))}
                </div>
              )}

              <div className="mt-2.5 flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                <span>Quick try:</span>
                {[
                  { label: "Image Compressor", slug: "image-compressor" },
                  { label: "PDF Merger", slug: "pdf-merger" },
                  { label: "Invoice PDF", slug: "invoice-generator" },
                  { label: "Bulk .EML Drafts", slug: "bulk-email-drafts" },
                  { label: "Gemini Images", slug: "ai-image-generator" },
                ].map((chip) => (
                  <Link
                    key={chip.slug}
                    href={toolRoute(toolsConfig.find((t) => t.slug === chip.slug) ?? { slug: chip.slug, studio: "assistant" })}
                    className="rounded-lg bg-white/80 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-700 px-2.5 py-1 font-medium text-slate-700 dark:text-slate-300 hover:border-violet-400 hover:text-violet-700 transition"
                  >
                    {chip.label}
                  </Link>
                ))}
              </div>
            </div>
          </motion.div>

          {/* Right: 3D Floating Glass Showcase */}
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.55 }}
            className="lg:col-span-5 relative flex items-center justify-center py-6"
          >
            <div className="relative w-full max-w-md aspect-square flex items-center justify-center">
              {/* Outer 3D Glass Ring */}
              <div className="absolute inset-4 rounded-[2.5rem] border border-violet-300/40 dark:border-violet-600/30 bg-gradient-to-br from-white/75 via-violet-50/60 to-cyan-50/70 dark:from-slate-900/80 dark:via-violet-950/30 dark:to-slate-900/70 backdrop-blur-2xl shadow-2xl rotate-3" />

              {/* Center Brand Card */}
              <div className="relative z-10 glass-panel rounded-3xl p-6 w-72 sm:w-80 text-center animate-float-slow">
                <div className="mx-auto mb-3 w-44 h-44 rounded-2xl overflow-hidden bg-white p-2 shadow-md border border-slate-100">
                  <img
                    src={brandingConfig.logoFull}
                    alt="NEXORA AI — Create. Automate. Grow."
                    className="w-full h-full object-contain"
                  />
                </div>
                <div className="flex items-center justify-center gap-2 text-xs font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/50 rounded-full py-1 px-3 border border-emerald-200/70 dark:border-emerald-800/50">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  100% Client-Side Native Tools
                </div>
              </div>

              {/* Floating Satellite Glass Cards */}
              <Link
                href="/image-studio"
                className="hidden sm:flex items-center gap-2 glass-panel rounded-2xl px-3.5 py-2.5 absolute -left-3 top-10 z-20 animate-float-delayed hover:scale-105 transition"
              >
                <div className="h-8 w-8 rounded-lg bg-blue-500/15 text-blue-600 flex items-center justify-center">
                  <ImageIcon className="w-4 h-4" />
                </div>
                <div className="text-left">
                  <p className="text-xs font-bold text-slate-900 dark:text-white">Image Studio</p>
                  <p className="text-[10px] text-slate-500">8 Native Tools</p>
                </div>
              </Link>

              <Link
                href="/document-studio"
                className="hidden sm:flex items-center gap-2 glass-panel rounded-2xl px-3.5 py-2.5 absolute -right-2 top-16 z-20 animate-float-slow hover:scale-105 transition"
              >
                <div className="h-8 w-8 rounded-lg bg-violet-500/15 text-violet-600 flex items-center justify-center">
                  <FileText className="w-4 h-4" />
                </div>
                <div className="text-left">
                  <p className="text-xs font-bold text-slate-900 dark:text-white">PDF Studio</p>
                  <p className="text-[10px] text-slate-500">Merge · Split · Text</p>
                </div>
              </Link>

              <Link
                href="/client-outreach"
                className="hidden sm:flex items-center gap-2 glass-panel rounded-2xl px-3.5 py-2.5 absolute left-0 bottom-8 z-20 animate-float-slow hover:scale-105 transition"
              >
                <div className="h-8 w-8 rounded-lg bg-cyan-500/15 text-cyan-600 flex items-center justify-center">
                  <Mail className="w-4 h-4" />
                </div>
                <div className="text-left">
                  <p className="text-xs font-bold text-slate-900 dark:text-white">Outreach</p>
                  <p className="text-[10px] text-slate-500">Bulk .EML & CSV</p>
                </div>
              </Link>

              <Link
                href="/ai-creative"
                className="hidden sm:flex items-center gap-2 glass-panel rounded-2xl px-3.5 py-2.5 absolute right-2 bottom-6 z-20 animate-float-delayed hover:scale-105 transition"
              >
                <div className="h-8 w-8 rounded-lg bg-fuchsia-500/15 text-fuchsia-600 flex items-center justify-center">
                  <Zap className="w-4 h-4" />
                </div>
                <div className="text-left">
                  <p className="text-xs font-bold text-slate-900 dark:text-white">Custom Gemini</p>
                  <p className="text-[10px] text-slate-500">Image & Voiceover</p>
                </div>
              </Link>
            </div>
          </motion.div>
        </div>

        {/* Honest Platform Capabilities Strip (No fake user counts) */}
        <div className="mt-10 grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            { icon: Layers, label: "10 Integrated Studios", sub: "Modular SaaS Architecture" },
            { icon: Zap, label: `${toolsConfig.length} Working Tools`, sub: "Browser-Native & Custom AI" },
            { icon: ShieldCheck, label: "Zero Paid APIs", sub: "Privacy-First Local Processing" },
            { icon: Sparkles, label: "PWA Installable", sub: "Mobile & Desktop Ready" },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.label}
                className="glass-panel rounded-2xl px-4 py-3 flex items-center gap-3"
              >
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-violet-100/80 dark:bg-violet-950/60 text-violet-700 dark:text-cyan-300">
                  <Icon className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
                    {item.label}
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">{item.sub}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
