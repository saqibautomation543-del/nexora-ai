"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Search, X, ArrowUpRight, ExternalLink } from "lucide-react";
import { siteConfig } from "@/config/site.config";
import { integrationsConfig } from "@/config/integrations.config";

export function GlobalSearchModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [query, setQuery] = useState("");
  const router = useRouter();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && open) onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  const studios = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return siteConfig.studios;
    return siteConfig.studios.filter((s) =>
      [s.name, s.benefit, ...s.capabilities].join(" ").toLowerCase().includes(q)
    );
  }, [query]);

  const external = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return integrationsConfig.filter((i) => i.enabled && i.featured).slice(0, 4);
    return integrationsConfig
      .filter((i) => i.enabled && [i.name, i.description, i.category].join(" ").toLowerCase().includes(q))
      .slice(0, 6);
  }, [query]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-slate-900/40 backdrop-blur-sm p-4 pt-16 sm:pt-24"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-slate-200 dark:border-slate-800">
          <Search className="w-4 h-4 text-violet-600" />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search studios or capabilities (Resize, PDF, OCR, Thumbnail, .EML, Gemini)..."
            className="w-full bg-transparent text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none"
          />
          <button type="button" onClick={onClose} className="p-1 text-slate-400 hover:text-slate-600">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-[60vh] overflow-y-auto p-3 space-y-4">
          <div>
            <p className="px-2 pb-1 text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Nexora Studios ({studios.length})
            </p>
            <div className="space-y-1">
              {studios.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => {
                    onClose();
                    router.push(s.href);
                  }}
                  className="w-full flex items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left hover:bg-violet-50 dark:hover:bg-slate-800 transition"
                >
                  <div>
                    <p className="text-sm font-bold text-slate-900 dark:text-white">{s.name}</p>
                    <p className="text-xs text-slate-500">{s.capabilities.join(" · ")}</p>
                  </div>
                  <ArrowUpRight className="w-4 h-4 text-violet-600 shrink-0" />
                </button>
              ))}
            </div>
          </div>

          {external.length > 0 && (
            <div>
              <p className="px-2 pb-1 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                External &amp; Custom AI Tools
              </p>
              <div className="space-y-1">
                {external.map((e) => (
                  <a
                    key={e.id}
                    href={e.customUrl || e.officialUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={onClose}
                    className="flex items-center justify-between gap-3 rounded-xl px-3 py-2 hover:bg-cyan-50/70 dark:hover:bg-slate-800 transition"
                  >
                    <div>
                      <p className="text-xs font-bold text-slate-900 dark:text-white">{e.name}</p>
                      <p className="text-[11px] text-slate-500">{e.integrationType}</p>
                    </div>
                    <ExternalLink className="w-3.5 h-3.5 text-cyan-600 shrink-0" />
                  </a>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
