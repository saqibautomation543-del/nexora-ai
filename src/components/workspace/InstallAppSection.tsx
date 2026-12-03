"use client";

import React, { useEffect, useState } from "react";
import { Download, Smartphone, Laptop, CheckCircle2, Sparkles } from "lucide-react";
import { brandingConfig } from "@/config/branding.config";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

export function InstallAppSection() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [installed, setInstalled] = useState(false);
  const [hint, setHint] = useState("");

  useEffect(() => {
    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    const onInstalled = () => setInstalled(true);
    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onBeforeInstall);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  const handleInstallClick = async () => {
    if (deferredPrompt) {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice.outcome === "accepted") setInstalled(true);
      setDeferredPrompt(null);
    } else {
      setHint(
        "To install now: On Chrome/Edge Desktop click the Install icon in the address bar; on Android Chrome tap Menu (⋮) → Install App; on iPhone Safari tap Share → Add to Home Screen."
      );
    }
  };

  return (
    <section className="py-16 bg-nexora-soft border-y border-slate-200/70 dark:border-slate-800">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="glass-panel rounded-3xl p-6 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-4">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-violet-100 dark:bg-violet-950/60 px-3 py-1 text-xs font-bold text-violet-700 dark:text-cyan-300">
              <Sparkles className="w-3.5 h-3.5" />
              Installable Progressive Web App (Android · iOS · Windows · Mac)
            </div>
            <h2 className="font-display text-2xl sm:text-4xl font-extrabold text-slate-900 dark:text-white">
              Download the <span className="text-gradient-nexora">Nexora AI App</span>
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed max-w-xl">
              Install Nexora AI directly on your phone or laptop for one-tap fullscreen access to Image Studio, Voice Studio, PDF Tools, Smart Notes, and Video Downloader — zero app store fees.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button type="button" onClick={handleInstallClick} className="btn-nexora !px-6 !py-3">
                {installed ? <CheckCircle2 className="w-4 h-4" /> : <Download className="w-4 h-4" />}
                {installed ? "Nexora AI App Installed!" : "Install / Download App"}
              </button>
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300">
                <Smartphone className="w-4 h-4 text-violet-600" /> Mobile Ready
              </span>
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300">
                <Laptop className="w-4 h-4 text-cyan-600" /> Desktop Ready
              </span>
            </div>

            {hint && (
              <p className="rounded-xl bg-violet-50 dark:bg-violet-950/40 border border-violet-200 dark:border-violet-800 p-3 text-xs text-slate-700 dark:text-slate-200">
                {hint}
              </p>
            )}
          </div>

          <div className="lg:col-span-5 flex justify-center">
            <div className="glass-panel rounded-3xl p-5 flex items-center gap-4 max-w-sm w-full shadow-xl">
              <img
                src={brandingConfig.icon192}
                alt="Nexora AI App Icon"
                className="h-20 w-20 rounded-2xl border border-slate-200 bg-white p-1.5 shadow-md shrink-0"
              />
              <div className="space-y-1">
                <p className="font-display text-lg font-extrabold text-slate-900 dark:text-white">NEXORA AI</p>
                <p className="text-xs text-slate-500">Create. Automate. Grow.</p>
                <span className="inline-block rounded-full bg-emerald-50 dark:bg-emerald-950/60 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                  Free PWA · Instant Launch
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
