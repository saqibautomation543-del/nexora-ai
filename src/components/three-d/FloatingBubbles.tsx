"use client";

import React, { useEffect, useState } from "react";
import { GlassSphere } from "./GlassSphere";

interface BubbleSpec {
  id: string;
  size: number;
  top: string;
  left: string;
  tint: "purple" | "cyan" | "blue" | "iridescent";
  depth: number; // parallax strength
  duration: string;
  delay: string;
  mobileHidden?: boolean;
}

const PRESET_BUBBLES: Record<"hero" | "section" | "subtle", BubbleSpec[]> = {
  hero: [
    { id: "h1", size: 124, top: "6%", left: "4%", tint: "iridescent", depth: 22, duration: "9s", delay: "0s" },
    { id: "h2", size: 78, top: "14%", left: "86%", tint: "cyan", depth: 30, duration: "7.5s", delay: "1.2s" },
    { id: "h3", size: 54, top: "68%", left: "8%", tint: "purple", depth: 18, duration: "8s", delay: "0.6s" },
    { id: "h4", size: 102, top: "72%", left: "82%", tint: "blue", depth: 26, duration: "10s", delay: "2s", mobileHidden: true },
    { id: "h5", size: 42, top: "36%", left: "48%", tint: "cyan", depth: 14, duration: "7s", delay: "1.6s", mobileHidden: true },
    { id: "h6", size: 64, top: "82%", left: "42%", tint: "iridescent", depth: 20, duration: "9.5s", delay: "0.4s", mobileHidden: true },
  ],
  section: [
    { id: "s1", size: 92, top: "8%", left: "3%", tint: "purple", depth: 18, duration: "9s", delay: "0s" },
    { id: "s2", size: 68, top: "16%", left: "88%", tint: "cyan", depth: 24, duration: "8s", delay: "1s" },
    { id: "s3", size: 46, top: "74%", left: "82%", tint: "iridescent", depth: 15, duration: "7.5s", delay: "0.5s", mobileHidden: true },
  ],
  subtle: [
    { id: "u1", size: 74, top: "10%", left: "88%", tint: "iridescent", depth: 14, duration: "9s", delay: "0s" },
    { id: "u2", size: 48, top: "72%", left: "4%", tint: "cyan", depth: 12, duration: "8s", delay: "1.2s" },
  ],
};

export function FloatingBubbles({
  variant = "hero",
}: {
  variant?: "hero" | "section" | "subtle";
}) {
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(mq.matches);
    const onChange = () => setReduced(mq.matches);
    mq.addEventListener("change", onChange);

    const onMove = (e: MouseEvent) => {
      if (mq.matches) return;
      const nx = (e.clientX / window.innerWidth - 0.5) * 2;
      const ny = (e.clientY / window.innerHeight - 0.5) * 2;
      setOffset({ x: nx, y: ny });
    };

    window.addEventListener("mousemove", onMove, { passive: true });
    return () => {
      mq.removeEventListener("change", onChange);
      window.removeEventListener("mousemove", onMove);
    };
  }, []);

  const bubbles = PRESET_BUBBLES[variant];

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden z-0"
    >
      {bubbles.map((b) => (
        <div
          key={b.id}
          className={`absolute ${b.mobileHidden ? "hidden md:block" : ""}`}
          style={{
            top: b.top,
            left: b.left,
            transform: reduced
              ? "none"
              : `translate3d(${(offset.x * b.depth).toFixed(1)}px, ${(offset.y * b.depth).toFixed(1)}px, 0)`,
            transition: "transform 0.35s cubic-bezier(0.22, 1, 0.36, 1)",
          }}
        >
          <div
            style={{
              animation: reduced ? "none" : `float ${b.duration} ease-in-out ${b.delay} infinite`,
            }}
          >
            <GlassSphere size={b.size} tint={b.tint} />
          </div>
        </div>
      ))}
    </div>
  );
}
