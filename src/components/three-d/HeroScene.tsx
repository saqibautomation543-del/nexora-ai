"use client";

import React, { useRef, useState } from "react";
import Link from "next/link";
import { Image as ImageIcon, Mic, Video, Sparkles, PhoneCall } from "lucide-react";
import { brandingConfig } from "@/config/branding.config";
import { GlassSphere } from "./GlassSphere";
import { openNexoraAssistant } from "@/components/assistant/openAssistant";

const SATELLITES = [
  {
    href: "/voiceover",
    icon: Mic,
    title: "Voice Studio",
    sub: "MP3 & WAV Local",
    iconClass: "bg-violet-500/15 text-violet-600",
    pos: "-left-3 top-12",
    anim: "animate-float-delayed",
    z: 70,
  },
  {
    href: "/image-studio",
    icon: ImageIcon,
    title: "Image Studio",
    sub: "Resize · Crop · BG",
    iconClass: "bg-blue-500/15 text-blue-600",
    pos: "-right-3 top-20",
    anim: "animate-float-slow",
    z: 55,
  },
  {
    href: "/creator-studio",
    icon: Video,
    title: "Video Engine",
    sub: "Fetch & Download",
    iconClass: "bg-pink-500/15 text-pink-600",
    pos: "left-2 bottom-6",
    anim: "animate-float-slow",
    z: 60,
  },
  {
    href: "/ai-creative",
    icon: Sparkles,
    title: "AI Creative",
    sub: "Custom Gemini",
    iconClass: "bg-cyan-500/15 text-cyan-600",
    pos: "right-1 bottom-8",
    anim: "animate-float-delayed",
    z: 45,
  },
];

export function HeroScene() {
  const [tilt, setTilt] = useState("rotateX(0deg) rotateY(0deg)");
  const reducedRef = useRef<boolean | null>(null);

  const handleMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (reducedRef.current === null) {
      reducedRef.current = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    }
    if (reducedRef.current) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    setTilt(`rotateX(${((0.5 - py) * 11).toFixed(2)}deg) rotateY(${((px - 0.5) * 13).toFixed(2)}deg)`);
  };

  return (
    <div
      className="relative w-full max-w-md mx-auto aspect-square flex items-center justify-center py-4"
      style={{ perspective: "1200px" }}
      onMouseMove={handleMove}
      onMouseLeave={() => setTilt("rotateX(0deg) rotateY(0deg)")}
    >
      <div
        className="absolute inset-0 flex items-center justify-center"
        style={{
          transform: tilt,
          transformStyle: "preserve-3d",
          transition: "transform 0.3s cubic-bezier(0.22, 1, 0.36, 1)",
        }}
      >
        {/* Layered depth glass backdrop */}
        <div
          className="absolute inset-6 rounded-[2.5rem] border border-violet-200/80 dark:border-violet-700/40 bg-gradient-to-br from-white/80 via-violet-50/70 to-cyan-50/70 dark:from-slate-900/80 dark:via-violet-950/40 dark:to-slate-900/75 backdrop-blur-2xl shadow-2xl rotate-3 overflow-hidden"
          style={{ transform: "translateZ(-40px)" }}
        >
          <div aria-hidden="true" className="nexora-shimmer-band absolute inset-y-0 w-1/3" />
        </div>

        {/* Dual orbiting neon-glass rings */}
        <div
          aria-hidden="true"
          className="animate-nexora-orbit absolute h-[86%] w-[86%] rounded-full border-2 border-violet-400/45 dark:border-violet-400/35 shadow-[0_0_36px_rgba(124,58,237,0.25)]"
          style={{ transform: "translateZ(10px)" }}
        >
          <span className="absolute -top-1.5 left-1/2 h-3 w-3 -translate-x-1/2 rounded-full bg-cyan-400 shadow-[0_0_14px_rgba(6,182,212,0.9)]" />
        </div>
        <div
          aria-hidden="true"
          className="animate-nexora-orbit-rev absolute h-[72%] w-[72%] rounded-full border border-cyan-400/50 dark:border-cyan-300/35 shadow-[0_0_28px_rgba(6,182,212,0.22)]"
        >
          <span className="absolute top-1/2 -right-1 h-2.5 w-2.5 -translate-y-1/2 rounded-full bg-fuchsia-400 shadow-[0_0_12px_rgba(232,121,249,0.9)]" />
        </div>

        {/* Decorative orbit glass bubbles */}
        <div className="absolute -top-2 right-8 animate-float-delayed pointer-events-none" style={{ transform: "translateZ(50px)" }}>
          <GlassSphere size={58} tint="cyan" />
        </div>
        <div className="absolute bottom-2 -left-1 animate-float-slow pointer-events-none" style={{ transform: "translateZ(35px)" }}>
          <GlassSphere size={48} tint="purple" />
        </div>

        {/* Center 3D Brand Glass Monolith */}
        <div
          className="relative z-10 glass-panel rounded-3xl p-5 w-64 sm:w-72 text-center animate-float-slow overflow-hidden"
          style={{ transform: "translateZ(65px)" }}
        >
          <div aria-hidden="true" className="nexora-shimmer-band pointer-events-none absolute inset-y-0 w-1/3" />
          <div className="relative mx-auto w-40 h-40 rounded-2xl overflow-hidden bg-white p-2 shadow-md border border-slate-100">
            <img
              src={brandingConfig.logoFull}
              alt="NEXORA AI — Create. Automate. Grow."
              className="w-full h-full object-contain"
            />
          </div>
          {/* Live pulsing AI waveform */}
          <div className="relative mt-3 flex items-center justify-center gap-1 h-6" aria-hidden="true">
            {[10, 18, 13, 22, 15, 11, 19, 12, 17, 9].map((h, i) => (
              <span
                key={i}
                className="nexora-wave-bar w-1 rounded-full bg-nexora-gradient"
                style={{ height: `${h}px`, animationDelay: `${i * 0.11}s` }}
              />
            ))}
          </div>
          <p className="relative mt-1.5 text-[11px] font-semibold text-slate-500 dark:text-slate-300">
            Local AI · Voiceover · Image · Video
          </p>
          <button
            type="button"
            onClick={() => openNexoraAssistant("voice")}
            className="btn-nexora relative mt-3 !px-4 !py-2 !text-xs w-full"
          >
            <PhoneCall className="w-3.5 h-3.5" />
            AI Voice Call — Talk to Nexora
          </button>
        </div>

        {/* Floating Interactive Glass Satellites (depth-layered) */}
        {SATELLITES.map((s) => {
          const Icon = s.icon;
          return (
            <Link
              key={s.href}
              href={s.href}
              className={`hidden sm:flex items-center gap-2 glass-panel rounded-2xl px-3.5 py-2.5 absolute ${s.pos} z-20 ${s.anim} hover:scale-105 transition`}
              style={{ transform: `translateZ(${s.z}px)` }}
            >
              <div className={`h-8 w-8 rounded-lg flex items-center justify-center ${s.iconClass}`}>
                <Icon className="w-4 h-4" />
              </div>
              <div className="text-left">
                <p className="text-xs font-bold text-slate-900 dark:text-white">{s.title}</p>
                <p className="text-[10px] text-slate-500">{s.sub}</p>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
