import React from "react";
import Link from "next/link";
import {
  ArrowRight,
  Sparkles,
  Image as ImageIcon,
  Video,
  Mail,
  FileText,
  Film,
  Mic,
  Eraser,
  Download,
  ExternalLink,
  CheckCircle2,
  GraduationCap,
} from "lucide-react";
import { siteConfig } from "@/config/site.config";
import { integrationsConfig } from "@/config/integrations.config";
import { TeamSection } from "@/sections/team/TeamSection";
import { LiveProductDemo } from "@/components/workspace/LiveProductDemo";
import { InstallAppSection } from "@/components/workspace/InstallAppSection";
import { FloatingBubbles } from "@/components/three-d/FloatingBubbles";
import { HeroScene } from "@/components/three-d/HeroScene";
import { TiltGlassCard } from "@/components/three-d/TiltGlassCard";

const QUICK_LAUNCH = [
  { label: "AI Voiceover Generator", href: "/voiceover", icon: Mic, color: "text-violet-600 bg-violet-50 dark:bg-violet-950/50" },
  { label: "Image Resizer", href: "/image-studio", icon: ImageIcon, color: "text-blue-600 bg-blue-50 dark:bg-blue-950/50" },
  { label: "Background Remover", href: "/image-studio", icon: Eraser, color: "text-fuchsia-600 bg-fuchsia-50 dark:bg-fuchsia-950/50" },
  { label: "Video Analyzer", href: "/creator-studio", icon: Video, color: "text-pink-600 bg-pink-50 dark:bg-pink-950/50" },
  { label: "Video Downloader", href: "/creator-studio", icon: Download, color: "text-rose-600 bg-rose-50 dark:bg-rose-950/50" },
  { label: "PDF Tools & OCR", href: "/document-studio", icon: FileText, color: "text-indigo-600 bg-indigo-50 dark:bg-indigo-950/50" },
  { label: "Bulk Email Drafts", href: "/client-outreach", icon: Mail, color: "text-cyan-600 bg-cyan-50 dark:bg-cyan-950/50" },
  { label: "Media Converter", href: "/media-studio", icon: Film, color: "text-emerald-600 bg-emerald-50 dark:bg-emerald-950/50" },
];

const STUDIO_STYLES: Record<string, { span: string; gradient: string; icon: React.ComponentType<{ className?: string }> }> = {
  "image-studio": { span: "lg:col-span-7", gradient: "from-blue-600 to-cyan-500", icon: ImageIcon },
  "ai-creative": { span: "lg:col-span-5", gradient: "from-violet-600 to-fuchsia-500", icon: Sparkles },
  "document-studio": { span: "lg:col-span-5", gradient: "from-indigo-600 to-violet-600", icon: FileText },
  "creator-studio": { span: "lg:col-span-7", gradient: "from-pink-600 to-violet-600", icon: Video },
  "client-outreach": { span: "lg:col-span-6", gradient: "from-cyan-600 to-blue-600", icon: Mail },
  "media-studio": { span: "lg:col-span-6", gradient: "from-emerald-600 to-cyan-600", icon: Film },
};

const AUDIENCES = [
  { role: "Creators", desc: "Generate MP3/WAV voiceovers, download & inspect public videos, design 1280×720 thumbnails, and launch Gemini tools." },
  { role: "Freelancers", desc: "Validate CSV leads, personalize outreach templates, and export ready-to-send .EML batches." },
  { role: "Designers", desc: "Batch-resize, compress, convert PNG/JPG/WebP, crop, enhance, and remove solid backgrounds locally." },
  { role: "Marketers", desc: "Extract TF-IDF keywords, refine titles & hashtags, and measure engagement transparently." },
  { role: "Students", desc: "Merge lecture PDFs, reorder pages, extract text, and run browser OCR privately." },
  { role: "Businesses", desc: "Process documents, clean outreach lists, and edit media at zero subscription cost." },
];

export default function HomePage() {
  const curatedAi = integrationsConfig.filter((i) => i.enabled && i.featured).slice(0, 8);

  return (
    <div className="flex flex-col">
      {/* V3.0 3D FLOATING GLASS BUBBLES HERO */}
      <section className="relative overflow-hidden bg-nexora-soft pt-10 pb-14 sm:pt-14 sm:pb-20">
        <FloatingBubbles variant="hero" />

        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7 space-y-5">
              <div className="inline-flex items-center gap-2 rounded-full border border-violet-200/80 dark:border-violet-800 bg-white/85 dark:bg-slate-900/80 px-3.5 py-1.5 text-xs font-semibold text-violet-700 dark:text-cyan-300 shadow-sm backdrop-blur">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Nexora AI V3.0 · 3D Creative &amp; Local AI Ecosystem</span>
              </div>

              <div className="space-y-2">
                <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-slate-900 dark:text-white leading-[1.06]">
                  Create <span className="text-gradient-nexora">Beyond Limits.</span>
                </h1>
                <p className="font-display text-lg sm:text-xl font-bold text-slate-700 dark:text-slate-200">
                  Your All-in-One AI &amp; Digital Productivity Studio.
                </p>
              </div>

              <p className="max-w-xl text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
                Create extraordinary content, edit images and videos, generate voiceovers, automate digital workflows, and unlock your creativity with Nexora AI.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link href="/voiceover" className="btn-nexora !px-6 !py-3">
                  Start Creating
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <a href="#studios" className="btn-glass !px-6 !py-3">
                  Explore Tools
                </a>
              </div>
            </div>

            <div className="lg:col-span-5">
              <HeroScene />
            </div>
          </div>

          {/* 8 DIRECT QUICK LAUNCH ACTIONS */}
          <div className="mt-10 grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2.5">
            {QUICK_LAUNCH.map((qa) => {
              const Icon = qa.icon;
              return (
                <Link
                  key={qa.label}
                  href={qa.href}
                  className="glass-panel glass-card-hover rounded-2xl p-3 flex flex-col items-start gap-2"
                >
                  <div className={`flex h-8 w-8 items-center justify-center rounded-xl ${qa.color}`}>
                    <Icon className="w-4 h-4" />
                  </div>
                  <span className="text-[11px] font-bold text-slate-900 dark:text-white leading-tight">
                    {qa.label}
                  </span>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* SIX PREMIUM BENTO STUDIO CARDS */}
      <section id="studios" className="py-16 sm:py-20 bg-white dark:bg-[#0B1120]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="max-w-2xl">
              <h2 className="font-display text-2xl sm:text-4xl font-extrabold text-slate-900 dark:text-white">
                Six Focused Studios + Nexora Voice Studio
              </h2>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
                Every workspace unites genuinely working local tools with verified AI workflows — zero clutter, zero fake buttons.
              </p>
            </div>
            <Link href="/voiceover" className="btn-nexora !text-xs shrink-0">
              <Mic className="w-4 h-4" /> Open Voice Studio
            </Link>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {siteConfig.studios.map((studio) => {
              const style = STUDIO_STYLES[studio.id];
              const Icon = style.icon;
              return (
                <TiltGlassCard
                  key={studio.id}
                  className={`${style.span} p-6`}
                >
                  <div className="space-y-4">
                    <div className="flex items-center justify-between gap-3">
                      <div className={`flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br ${style.gradient} text-white shadow-md`}>
                        <Icon className="w-6 h-6" />
                      </div>
                      <span className="rounded-full bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200/70 dark:border-emerald-800 px-3 py-0.5 text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
                        {studio.status}
                      </span>
                    </div>

                    <div>
                      <h3 className="font-display text-xl font-extrabold text-slate-900 dark:text-white">
                        {studio.name}
                      </h3>
                      <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                        {studio.benefit}
                      </p>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {studio.capabilities.map((cap) => (
                        <span
                          key={cap}
                          className="inline-flex items-center gap-1 rounded-lg bg-slate-100 dark:bg-slate-800 px-2.5 py-1 text-xs font-medium text-slate-700 dark:text-slate-300"
                        >
                          <CheckCircle2 className="w-3 h-3 text-violet-600" />
                          {cap}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="mt-6 pt-4 border-t border-slate-100 dark:border-slate-800">
                    <Link href={studio.href} className="inline-flex items-center gap-1.5 text-sm font-bold text-violet-700 dark:text-cyan-300 hover:underline">
                      Open Studio <ArrowRight className="w-4 h-4" />
                    </Link>
                  </div>
                </TiltGlassCard>
              );
            })}
          </div>
        </div>
      </section>

      {/* INTERACTIVE PRODUCT DEMO */}
      <section className="py-14 bg-nexora-lavender/40 dark:bg-slate-900/40 border-y border-slate-200/60 dark:border-slate-800">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <LiveProductDemo />
        </div>
      </section>

      {/* OFFICIAL & CUSTOM AI TOOLS */}
      <section className="py-16 bg-white dark:bg-[#0B1120]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
                Official AI Tools &amp; Custom Integrations
              </h2>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                Saqib Khan&apos;s connected Gemini Image &amp; Voiceover tools alongside verified official AI platforms.
              </p>
            </div>
            <Link href="/explore-ai" className="btn-glass shrink-0">
              Explore Full AI Hub <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="flex gap-4 overflow-x-auto pb-3 snap-x">
            {curatedAi.map((item) => (
              <a
                key={item.id}
                href={item.customUrl || item.officialUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="min-w-[260px] max-w-[280px] snap-start glass-panel glass-card-hover rounded-2xl p-4 flex flex-col justify-between shrink-0"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="rounded-full bg-violet-50 dark:bg-violet-950/60 px-2.5 py-0.5 text-[10px] font-bold text-violet-700 dark:text-cyan-300">
                      {item.integrationType === "Custom Integration" ? "Custom Owner Tool" : "External AI Tool"}
                    </span>
                    <ExternalLink className="w-3.5 h-3.5 text-slate-400" />
                  </div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">{item.name}</h3>
                  <p className="mt-1 text-xs text-slate-600 dark:text-slate-400 line-clamp-2">{item.description}</p>
                </div>
                <p className="mt-3 pt-2 border-t border-slate-100 dark:border-slate-800 text-[11px] text-slate-500">
                  {item.accessInfo}
                </p>
              </a>
            ))}
          </div>
        </div>
      </section>

      {/* WHO IS IT FOR */}
      <section className="py-16 bg-nexora-soft border-y border-slate-200/60 dark:border-slate-800">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="text-center max-w-xl mx-auto">
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
              Who Is Nexora AI Built For?
            </h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {AUDIENCES.map((a) => (
              <div key={a.role} className="glass-panel rounded-2xl p-5 space-y-1.5">
                <h3 className="text-base font-bold text-slate-900 dark:text-white">{a.role}</h3>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{a.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* DOWNLOAD / INSTALL NEXORA AI APP */}
      <InstallAppSection />

      {/* THE MINDS BEHIND NEXORA AI */}
      <section className="relative py-16 sm:py-20 bg-white dark:bg-[#0B1120] overflow-hidden">
        <FloatingBubbles variant="subtle" />
        <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="text-center max-w-2xl mx-auto space-y-2">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-violet-50 dark:bg-violet-950/50 border border-violet-200 dark:border-violet-800 px-3 py-1 text-xs font-semibold text-violet-700 dark:text-cyan-300">
              <GraduationCap className="w-4 h-4" />
              {siteConfig.institution}
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
              The Minds Behind Nexora AI
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              A passionate team bringing creativity, artificial intelligence, automation, and digital innovation together.
            </p>
          </div>
          <TeamSection />
        </div>
      </section>
    </div>
  );
}
