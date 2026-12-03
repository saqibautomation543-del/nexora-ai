"use client";

import React from "react";
import Link from "next/link";
import { Image as ImageIcon, Mic, Video, Sparkles } from "lucide-react";
import { brandingConfig } from "@/config/branding.config";
import { GlassSphere } from "./GlassSphere";

export function HeroScene() {
  return (
    <div className="relative w-full max-w-md mx-auto aspect-square flex items-center justify-center py-4">
      {/* Layered depth glass backdrop */}
      <div className="absolute inset-6 rounded-[2.5rem] border border-violet-200/80 dark:border-violet-700/40 bg-gradient-to-br from-white/80 via-violet-50/70 to-cyan-50/70 dark:from-slate-900/80 dark:via-violet-950/40 dark:to-slate-900/75 backdrop-blur-2xl shadow-2xl rotate-3" />

      {/* Decorative orbit glass bubbles inside composition */}
      <div className="absolute -top-2 right-8 animate-float-delayed pointer-events-none">
        <GlassSphere size={58} tint="cyan" />
      </div>
      <div className="absolute bottom-2 -left-1 animate-float-slow pointer-events-none">
        <GlassSphere size={48} tint="purple" />
      </div>

      {/* Center 3D Brand Glass Monolith */}
      <div className="relative z-10 glass-panel rounded-3xl p-5 w-64 sm:w-72 text-center animate-float-slow">
        <div className="mx-auto w-40 h-40 rounded-2xl overflow-hidden bg-white p-2 shadow-md border border-slate-100">
          <img
            src={brandingConfig.logoFull}
            alt="NEXORA AI — Create. Automate. Grow."
            className="w-full h-full object-contain"
          />
        </div>
        {/* Animated Mini Audio Waveform */}
        <div className="mt-3 flex items-center justify-center gap-1 h-5">
          {[10, 18, 13, 20, 15, 11, 17, 12].map((h, i) => (
            <span
              key={i}
              className="w-1 rounded-full bg-nexora-gradient animate-pulse-soft"
              style={{ height: `${h}px`, animationDelay: `${i * 0.14}s` }}
            />
          ))}
        </div>
        <p className="mt-1.5 text-[11px] font-semibold text-slate-500 dark:text-slate-300">
          Local AI · Voiceover · Image · Video
        </p>
      </div>

      {/* Floating Interactive Glass Satellites */}
      <Link
        href="/voiceover"
        className="hidden sm:flex items-center gap-2 glass-panel rounded-2xl px-3.5 py-2.5 absolute -left-3 top-12 z-20 animate-float-delayed hover:scale-105 transition"
      >
        <div className="h-8 w-8 rounded-lg bg-violet-500/15 text-violet-600 flex items-center justify-center">
          <Mic className="w-4 h-4" />
        </div>
        <div className="text-left">
          <p className="text-xs font-bold text-slate-900 dark:text-white">Voice Studio</p>
          <p className="text-[10px] text-slate-500">MP3 &amp; WAV Local</p>
        </div>
      </Link>

      <Link
        href="/image-studio"
        className="hidden sm:flex items-center gap-2 glass-panel rounded-2xl px-3.5 py-2.5 absolute -right-3 top-20 z-20 animate-float-slow hover:scale-105 transition"
      >
        <div className="h-8 w-8 rounded-lg bg-blue-500/15 text-blue-600 flex items-center justify-center">
          <ImageIcon className="w-4 h-4" />
        </div>
        <div className="text-left">
          <p className="text-xs font-bold text-slate-900 dark:text-white">Image Studio</p>
          <p className="text-[10px] text-slate-500">Resize · Crop · BG</p>
        </div>
      </Link>

      <Link
        href="/creator-studio"
        className="hidden sm:flex items-center gap-2 glass-panel rounded-2xl px-3.5 py-2.5 absolute left-2 bottom-6 z-20 animate-float-slow hover:scale-105 transition"
      >
        <div className="h-8 w-8 rounded-lg bg-pink-500/15 text-pink-600 flex items-center justify-center">
          <Video className="w-4 h-4" />
        </div>
        <div className="text-left">
          <p className="text-xs font-bold text-slate-900 dark:text-white">Video Engine</p>
          <p className="text-[10px] text-slate-500">Fetch &amp; Download</p>
        </div>
      </Link>

      <Link
        href="/ai-creative"
        className="hidden sm:flex items-center gap-2 glass-panel rounded-2xl px-3.5 py-2.5 absolute right-1 bottom-8 z-20 animate-float-delayed hover:scale-105 transition"
      >
        <div className="h-8 w-8 rounded-lg bg-cyan-500/15 text-cyan-600 flex items-center justify-center">
          <Sparkles className="w-4 h-4" />
        </div>
        <div className="text-left">
          <p className="text-xs font-bold text-slate-900 dark:text-white">AI Creative</p>
          <p className="text-[10px] text-slate-500">Custom Gemini</p>
        </div>
      </Link>
    </div>
  );
}
