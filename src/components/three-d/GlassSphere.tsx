"use client";

import React from "react";

interface GlassSphereProps {
  size: number;
  className?: string;
  tint?: "purple" | "cyan" | "blue" | "iridescent";
  style?: React.CSSProperties;
}

const TINT_GRADIENTS: Record<NonNullable<GlassSphereProps["tint"]>, string> = {
  purple:
    "radial-gradient(circle at 30% 25%, rgba(255,255,255,0.92) 0%, rgba(245,243,255,0.48) 28%, rgba(124,58,237,0.22) 68%, rgba(6,182,212,0.18) 100%)",
  cyan:
    "radial-gradient(circle at 28% 24%, rgba(255,255,255,0.94) 0%, rgba(236,254,255,0.52) 30%, rgba(6,182,212,0.24) 68%, rgba(37,99,235,0.18) 100%)",
  blue:
    "radial-gradient(circle at 32% 26%, rgba(255,255,255,0.92) 0%, rgba(239,246,255,0.46) 30%, rgba(37,99,235,0.22) 68%, rgba(124,58,237,0.18) 100%)",
  iridescent:
    "radial-gradient(circle at 28% 22%, rgba(255,255,255,0.95) 0%, rgba(245,243,255,0.5) 26%, rgba(124,58,237,0.22) 55%, rgba(6,182,212,0.26) 84%, rgba(37,99,235,0.24) 100%)",
};

export function GlassSphere({ size, className = "", tint = "iridescent", style }: GlassSphereProps) {
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none select-none rounded-full relative ${className}`}
      style={{
        width: size,
        height: size,
        background: TINT_GRADIENTS[tint],
        boxShadow:
          "inset -10px -12px 24px rgba(124,58,237,0.22), inset 8px 10px 22px rgba(255,255,255,0.88), inset 0 -4px 14px rgba(6,182,212,0.25), 0 18px 40px rgba(15,23,42,0.08)",
        border: "1px solid rgba(255,255,255,0.72)",
        backdropFilter: "blur(6px)",
        WebkitBackdropFilter: "blur(6px)",
        ...style,
      }}
    >
      {/* Crisp top-left glass specular highlight */}
      <span
        className="absolute rounded-full"
        style={{
          top: "14%",
          left: "18%",
          width: "30%",
          height: "18%",
          background: "linear-gradient(135deg, rgba(255,255,255,0.95), rgba(255,255,255,0.15))",
          transform: "rotate(-28deg)",
          filter: "blur(1px)",
        }}
      />
      {/* Secondary pinpoint light reflection */}
      <span
        className="absolute rounded-full bg-white/90"
        style={{
          top: "33%",
          left: "15%",
          width: "8%",
          height: "8%",
          filter: "blur(0.5px)",
        }}
      />
      {/* Bottom-right cyan/purple refraction bounce */}
      <span
        className="absolute rounded-full"
        style={{
          bottom: "12%",
          right: "16%",
          width: "34%",
          height: "16%",
          background: "linear-gradient(135deg, rgba(6,182,212,0.35), rgba(124,58,237,0.35))",
          transform: "rotate(-22deg)",
          filter: "blur(4px)",
        }}
      />
    </div>
  );
}
