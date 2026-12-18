"use client";

import React, { useRef, useState } from "react";
import { cn } from "@/utils/cn";

interface TiltGlassCardProps {
  className?: string;
  children: React.ReactNode;
}

export function TiltGlassCard({ className = "", children }: TiltGlassCardProps) {
  const [transform, setTransform] = useState(
    "perspective(900px) rotateX(0deg) rotateY(0deg) translateZ(0)"
  );
  const [sheen, setSheen] = useState({ x: 50, y: 50, opacity: 0 });
  const reducedRef = useRef<boolean | null>(null);

  const prefersReduced = () => {
    if (reducedRef.current === null && typeof window !== "undefined") {
      reducedRef.current = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    }
    return reducedRef.current;
  };

  const handleMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (prefersReduced()) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    const rotY = (px - 0.5) * 13;
    const rotX = (0.5 - py) * 13;
    setTransform(
      `perspective(900px) rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg) translateY(-4px) scale(1.012)`
    );
    setSheen({ x: px * 100, y: py * 100, opacity: 0.5 });
  };

  const handleLeave = () => {
    setTransform("perspective(900px) rotateX(0deg) rotateY(0deg) translateZ(0)");
    setSheen((s) => ({ ...s, opacity: 0 }));
  };

  return (
    <div
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      style={{
        transform,
        transition: "transform 0.25s cubic-bezier(0.22, 1, 0.36, 1)",
        transformStyle: "preserve-3d",
        willChange: "transform",
      }}
      className={cn("group relative overflow-hidden glass-panel rounded-3xl", className)}
    >
      {/* Dynamic specular sheen following the pointer */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[1] transition-opacity duration-300"
        style={{
          opacity: sheen.opacity,
          background: `radial-gradient(420px circle at ${sheen.x}% ${sheen.y}%, rgba(255,255,255,0.55), rgba(124,58,237,0.14) 42%, rgba(6,182,212,0.08) 58%, transparent 72%)`,
        }}
      />
      {/* Animated gradient edge glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[1] rounded-[inherit] opacity-0 transition-opacity duration-300 group-hover:opacity-100 nexora-gradient-border"
      />
      <div
        className="relative z-10 h-full flex flex-col justify-between"
        style={{ transform: "translateZ(24px)" }}
      >
        {children}
      </div>
    </div>
  );
}
