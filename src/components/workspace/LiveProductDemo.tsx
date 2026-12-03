"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowRight, Mail, Maximize2 } from "lucide-react";

export function LiveProductDemo() {
  const [demoTab, setDemoTab] = useState<"email" | "resize">("resize");
  const [sampleName, setSampleName] = useState("Ayesha");
  const [sampleCompany, setSampleCompany] = useState("BrightCraft Studio");
  const [resizeMode, setResizeMode] = useState<"fit" | "fill" | "stretch">("fit");

  return (
    <div className="glass-panel rounded-3xl p-6 sm:p-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-bold text-violet-700 dark:text-cyan-300">
            Interactive Preview · Sample Data
          </p>
          <h3 className="font-display text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white mt-0.5">
            See How Nexora Works Before Uploading
          </h3>
        </div>
        <div className="inline-flex rounded-xl bg-slate-100 dark:bg-slate-800 p-1">
          <button
            type="button"
            onClick={() => setDemoTab("resize")}
            className={`flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
              demoTab === "resize"
                ? "bg-white dark:bg-slate-900 text-violet-700 dark:text-cyan-300 shadow-sm"
                : "text-slate-600 dark:text-slate-400"
            }`}
          >
            <Maximize2 className="w-3.5 h-3.5" /> Image Resize Modes
          </button>
          <button
            type="button"
            onClick={() => setDemoTab("email")}
            className={`flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
              demoTab === "email"
                ? "bg-white dark:bg-slate-900 text-violet-700 dark:text-cyan-300 shadow-sm"
                : "text-slate-600 dark:text-slate-400"
            }`}
          >
            <Mail className="w-3.5 h-3.5" /> Live .EML Personalization
          </button>
        </div>
      </div>

      {demoTab === "resize" ? (
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
          <div className="md:col-span-5 space-y-3">
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              Test how our rebuilt Canvas Resizer converts a <strong>1600 × 900 (16:9)</strong> landscape photo into a{" "}
              <strong>1080 × 1080 (1:1)</strong> Instagram Square:
            </p>
            <div className="flex gap-2">
              {(["fit", "fill", "stretch"] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setResizeMode(m)}
                  className={`flex-1 rounded-xl border py-2 text-xs font-semibold capitalize transition ${
                    resizeMode === m
                      ? "border-violet-600 bg-violet-50 text-violet-700 dark:bg-violet-950/60 dark:text-cyan-300"
                      : "border-slate-200 dark:border-slate-700"
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
            <p className="text-xs text-slate-500">
              {resizeMode === "fit" && "Fit: Preserves full 16:9 frame inside 1080×1080 with zero cropping."}
              {resizeMode === "fill" && "Fill: Center-crops cleanly to fill all 1080×1080 pixels with no bars."}
              {resizeMode === "stretch" && "Stretch: Scales directly to exact 1080×1080 dimensions."}
            </p>
            <Link href="/image-studio" className="btn-nexora !text-xs">
              Open Professional Image Studio <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="md:col-span-7 flex items-center justify-center gap-6">
            <div className="text-center space-y-1.5">
              <div className="w-36 h-20 rounded-xl bg-nexora-gradient flex items-center justify-center text-white text-[11px] font-bold shadow">
                1600 × 900
              </div>
              <p className="text-[11px] text-slate-500">Sample Input</p>
            </div>
            <ArrowRight className="w-5 h-5 text-violet-500 shrink-0" />
            <div className="text-center space-y-1.5">
              <div className="w-32 h-32 rounded-xl border-2 border-violet-300 dark:border-violet-700 bg-slate-100 dark:bg-slate-800 overflow-hidden flex items-center justify-center shadow-md">
                <div
                  className={`bg-nexora-gradient text-white text-[11px] font-bold flex items-center justify-center transition-all duration-300 ${
                    resizeMode === "fit"
                      ? "w-full h-[56%]"
                      : resizeMode === "fill"
                      ? "w-[140%] h-full shrink-0"
                      : "w-full h-full"
                  }`}
                >
                  1080 × 1080
                </div>
              </div>
              <p className="text-[11px] font-semibold text-violet-700 dark:text-cyan-300">
                Output ({resizeMode})
              </p>
            </div>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
          <div className="md:col-span-5 space-y-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Sample Recipient Name</label>
              <input value={sampleName} onChange={(e) => setSampleName(e.target.value)} className="input-nexora" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Sample Company</label>
              <input value={sampleCompany} onChange={(e) => setSampleCompany(e.target.value)} className="input-nexora" />
            </div>
            <Link href="/client-outreach" className="btn-nexora !text-xs">
              Open Client Outreach Studio <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          <div className="md:col-span-7 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-4 text-xs space-y-2">
            <p className="text-[11px] font-bold text-violet-600">Rendered .EML Draft Preview</p>
            <p><strong>Subject:</strong> Streamlining {sampleCompany || "your team"}&apos;s digital workflow</p>
            <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
              Hi {sampleName || "there"},<br />
              I noticed {sampleCompany || "your company"} is scaling quickly and wanted to share a zero-cost browser automation workflow tailored for your team.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
