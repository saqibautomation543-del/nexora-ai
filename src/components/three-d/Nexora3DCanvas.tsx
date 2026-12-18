"use client";

import React, { useEffect, useRef } from "react";

/**
 * Interactive 3D neural particle / perspective-mesh background.
 * Performance-safe: capped particle count, capped DPR, pauses when the
 * tab is hidden, and renders a single static frame when the user
 * prefers reduced motion. Purely decorative (aria-hidden, no layout shift).
 */
export function Nexora3DCanvas({ className = "" }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let width = 0;
    let height = 0;
    let raf = 0;
    let running = true;
    const mouse = { x: 0.5, y: 0.5, tx: 0.5, ty: 0.5 };

    interface Particle {
      x: number;
      y: number;
      z: number; // depth 0..1 (1 = nearest)
      vx: number;
      vy: number;
      r: number;
      hue: number;
    }
    let particles: Particle[] = [];

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      width = Math.max(1, rect.width);
      height = Math.max(1, rect.height);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = Math.min(90, Math.max(28, Math.floor((width * height) / 22000)));
      particles = Array.from({ length: count }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        z: 0.25 + Math.random() * 0.75,
        vx: (Math.random() - 0.5) * 0.22,
        vy: (Math.random() - 0.5) * 0.22,
        r: 1 + Math.random() * 2.2,
        hue: [262, 199, 217, 292][Math.floor(Math.random() * 4)],
      }));
    };

    const draw = () => {
      ctx.clearRect(0, 0, width, height);
      mouse.x += (mouse.tx - mouse.x) * 0.045;
      mouse.y += (mouse.ty - mouse.y) * 0.045;
      const parallaxX = (mouse.x - 0.5) * 2;
      const parallaxY = (mouse.y - 0.5) * 2;
      const dark = document.documentElement.classList.contains("dark");
      const linkDist = Math.min(150, width / 7);

      const projected = particles.map((p) => ({
        p,
        sx: p.x + parallaxX * 26 * p.z,
        sy: p.y + parallaxY * 18 * p.z,
      }));

      // Perspective mesh links
      for (let i = 0; i < projected.length; i++) {
        for (let j = i + 1; j < projected.length; j++) {
          const a = projected[i];
          const b = projected[j];
          const dx = a.sx - b.sx;
          const dy = a.sy - b.sy;
          const dist = Math.hypot(dx, dy);
          if (dist < linkDist) {
            const alpha = (1 - dist / linkDist) * 0.28 * Math.min(a.p.z, b.p.z);
            ctx.strokeStyle = dark
              ? `rgba(129, 140, 248, ${alpha})`
              : `rgba(124, 58, 237, ${alpha})`;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(a.sx, a.sy);
            ctx.lineTo(b.sx, b.sy);
            ctx.stroke();
          }
        }
      }

      for (const { p, sx, sy } of projected) {
        const alpha = (dark ? 0.75 : 0.55) * p.z;
        const glow = ctx.createRadialGradient(sx, sy, 0, sx, sy, p.r * 5);
        glow.addColorStop(0, `hsla(${p.hue}, 90%, ${dark ? 72 : 58}%, ${alpha})`);
        glow.addColorStop(1, `hsla(${p.hue}, 90%, 60%, 0)`);
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(sx, sy, p.r * 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = `hsla(${p.hue}, 92%, ${dark ? 78 : 52}%, ${Math.min(1, alpha + 0.25)})`;
        ctx.beginPath();
        ctx.arc(sx, sy, p.r * p.z + 0.4, 0, Math.PI * 2);
        ctx.fill();

        if (!reduced) {
          p.x += p.vx * p.z;
          p.y += p.vy * p.z;
          if (p.x < -20) p.x = width + 20;
          if (p.x > width + 20) p.x = -20;
          if (p.y < -20) p.y = height + 20;
          if (p.y > height + 20) p.y = -20;
        }
      }
    };

    const loop = () => {
      if (!running) return;
      draw();
      raf = requestAnimationFrame(loop);
    };

    const onMouse = (e: MouseEvent) => {
      const rect = canvas.getBoundingClientRect();
      mouse.tx = Math.min(1, Math.max(0, (e.clientX - rect.left) / Math.max(1, rect.width)));
      mouse.ty = Math.min(1, Math.max(0, (e.clientY - rect.top) / Math.max(1, rect.height)));
    };
    const onVisibility = () => {
      if (document.hidden) {
        running = false;
        cancelAnimationFrame(raf);
      } else if (!reduced) {
        running = true;
        loop();
      }
    };

    resize();
    if (reduced) {
      draw();
    } else {
      loop();
      window.addEventListener("mousemove", onMouse, { passive: true });
    }
    window.addEventListener("resize", resize);
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      running = false;
      cancelAnimationFrame(raf);
      window.removeEventListener("mousemove", onMouse);
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`pointer-events-none ${className}`}
    />
  );
}
