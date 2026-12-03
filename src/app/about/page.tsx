import React from "react";
import Link from "next/link";
import { GraduationCap, Target, Eye, Cpu, ShieldCheck, ArrowRight } from "lucide-react";
import { GlassCard } from "@/components/glass-cards/GlassCard";
import { TeamSection } from "@/sections/team/TeamSection";
import { FloatingBubbles } from "@/components/three-d/FloatingBubbles";
import { siteConfig } from "@/config/site.config";
import { brandingConfig } from "@/config/branding.config";

export const metadata = {
  title: "About Us — The Minds Behind Nexora AI",
  description:
    "Meet the four-member Emerson University Multan team behind Nexora AI — bringing creativity, AI, automation, and digital innovation together.",
};

export default function AboutPage() {
  return (
    <div className="relative min-h-screen bg-nexora-soft py-12 sm:py-16 overflow-hidden">
      <FloatingBubbles variant="section" />

      <div className="relative z-10 mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 space-y-12">
        {/* About Hero */}
        <div className="text-center space-y-4 max-w-3xl mx-auto">
          <img
            src={brandingConfig.logoFull}
            alt="NEXORA AI"
            className="mx-auto h-32 w-32 rounded-3xl object-contain bg-white p-2 shadow-lg border border-slate-200/70"
          />
          <div className="inline-flex items-center gap-1.5 rounded-full bg-white/85 dark:bg-slate-900/80 border border-violet-200 dark:border-violet-800 px-3.5 py-1 text-xs font-bold text-violet-700 dark:text-cyan-300">
            <GraduationCap className="w-4 h-4" />
            {siteConfig.institution}
          </div>
          <h1 className="font-display text-3xl sm:text-5xl font-extrabold text-slate-900 dark:text-white">
            The Minds Behind <span className="text-gradient-nexora">Nexora AI</span>
          </h1>
          <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
            A passionate team bringing creativity, artificial intelligence, automation, and digital innovation together to build practical solutions for everyone.
          </p>
        </div>

        {/* Team Grid */}
        <div className="space-y-5">
          <TeamSection showNotes />
        </div>

        {/* Mission & Vision */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <GlassCard className="!p-6 space-y-2.5">
            <div className="flex items-center gap-2 font-bold text-slate-900 dark:text-white">
              <Target className="w-5 h-5 text-violet-600" />
              Our Mission
            </div>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              Deliver a unified, zero-cost, browser-first digital workspace that respects user privacy, works smoothly on everyday laptops and mobile phones, and transparently bridges local utilities with AI tools.
            </p>
          </GlassCard>
          <GlassCard className="!p-6 space-y-2.5">
            <div className="flex items-center gap-2 font-bold text-slate-900 dark:text-white">
              <Eye className="w-5 h-5 text-cyan-600" />
              Vision &amp; Digital Innovation
            </div>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              Evolve Nexora AI from an Emerson University Multan software innovation project into a scalable creative and workflow automation platform empowering creators, freelancers, students, and businesses worldwide.
            </p>
          </GlassCard>
          <GlassCard className="!p-6 space-y-2">
            <div className="flex items-center gap-2 font-bold text-slate-900 dark:text-white">
              <Cpu className="w-5 h-5 text-blue-600" />
              Open-Source Engineering
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              Built with Next.js, React, TypeScript, Tailwind CSS, Canvas/createImageBitmap, pdf-lib, PDF.js, Tesseract.js OCR, Web Audio API, and local open-source media &amp; speech engines.
            </p>
          </GlassCard>
          <GlassCard className="!p-6 space-y-2">
            <div className="flex items-center gap-2 font-bold text-slate-900 dark:text-white">
              <ShieldCheck className="w-5 h-5 text-emerald-600" />
              Honest Transparency
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              Zero fabricated outputs, zero fake user counts, clear separation between local processing and external AI links, and honest documentation of technical limits.
            </p>
          </GlassCard>
        </div>

        <div className="flex flex-wrap justify-center gap-3">
          <Link href="/voiceover" className="btn-nexora">
            Try Nexora Voice Studio <ArrowRight className="w-4 h-4" />
          </Link>
          <Link href="/image-studio" className="btn-glass">
            Open Image Studio
          </Link>
        </div>
      </div>
    </div>
  );
}
