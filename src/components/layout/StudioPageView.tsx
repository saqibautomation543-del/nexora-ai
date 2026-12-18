"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ExternalLink, Sparkles } from "lucide-react";
import { StudioSlug } from "@/types";
import { studioCategories } from "@/config/categories.config";
import { getToolsByStudio } from "@/config/tools.config";
import { integrationsConfig } from "@/config/integrations.config";
import { ToolCard } from "@/components/tool-cards/ToolCard";
import { GlassCard } from "@/components/glass-cards/GlassCard";
import { DynamicIcon } from "@/components/ui/DynamicIcon";
import { workspaceStorage } from "@/storage/workspace";

interface StudioPageViewProps {
  studioId: StudioSlug;
  showExternalDirectory?: boolean;
}

export function StudioPageView({ studioId, showExternalDirectory = false }: StudioPageViewProps) {
  const studio = studioCategories.find((s) => s.id === studioId);
  const tools = getToolsByStudio(studioId);
  const [favorites, setFavorites] = useState<string[]>([]);
  const [extCategory, setExtCategory] = useState<string>("All");

  useEffect(() => {
    setFavorites(workspaceStorage.getFavorites());
  }, []);

  const handleToggleFav = (slug: string) => {
    setFavorites(workspaceStorage.toggleFavorite(slug));
  };

  if (!studio) return null;

  const extCategories = [
    "All",
    "Custom Owner Tools",
    "General AI Assistants",
    "AI Image & Creative",
    "AI Video",
    "AI Voice & Music",
    "Coding & Development",
    "Research & Productivity",
  ];

  const filteredIntegrations = integrationsConfig.filter(
    (item) => item.enabled && (extCategory === "All" || item.category === extCategory)
  );

  return (
    <div className="min-h-screen bg-nexora-soft py-10 sm:py-14">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-10">
        {/* Studio Header */}
        <div className="space-y-4">
          <Link
            href="/#studios"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-violet-700 transition"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            All Studios
          </Link>

          <GlassCard className="!p-6 sm:!p-8 flex flex-col sm:flex-row items-start sm:items-center gap-5">
            <div
              className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl text-white shadow-lg"
              style={{
                background: `linear-gradient(135deg, ${studio.accentFrom}, ${studio.accentTo})`,
              }}
            >
              <DynamicIcon name={studio.icon} className="w-8 h-8" />
            </div>
            <div className="space-y-1.5">
              <span className="inline-block rounded-full bg-violet-100 dark:bg-violet-950/60 px-3 py-0.5 text-[11px] font-bold text-violet-700 dark:text-cyan-300">
                {studio.badgeText}
              </span>
              <h1 className="font-display text-2xl sm:text-4xl font-extrabold text-slate-900 dark:text-white">
                {studio.name}
              </h1>
              <p className="text-sm text-slate-600 dark:text-slate-300 max-w-3xl">
                {studio.description}
              </p>
            </div>
          </GlassCard>
        </div>

        {/* Studio Tools */}
        <div>
          <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white mb-4">
            Interactive Tools ({tools.length})
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {tools.map((tool) => (
              <ToolCard
                key={tool.slug}
                tool={tool}
                isFavorite={favorites.includes(tool.slug)}
                onToggleFavorite={handleToggleFav}
              />
            ))}
          </div>
        </div>

        {/* Full Official & Custom AI Directory (on AI Studio) */}
        {showExternalDirectory && (
          <div className="space-y-5 pt-4">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
              <div>
                <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-violet-600 dark:text-cyan-400">
                  <Sparkles className="w-3.5 h-3.5" />
                  Official & Custom External Directory
                </div>
                <h2 className="font-display text-2xl font-extrabold text-slate-900 dark:text-white mt-1">
                  Verified AI Platforms & Saqib&apos;s Custom Gemini Tools
                </h2>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                  External websites open in a new tab. Account requirements and quotas belong to each respective platform.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              {extCategories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setExtCategory(cat)}
                  className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold transition ${
                    extCategory === cat
                      ? "bg-violet-600 text-white shadow-sm"
                      : "bg-white/80 dark:bg-slate-900/70 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:border-violet-400"
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredIntegrations.map((item) => (
                <a
                  key={item.id}
                  href={item.customUrl || item.officialUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group"
                >
                  <GlassCard hoverable className="h-full flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-2.5">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                            item.integrationType === "Custom Integration"
                              ? "bg-violet-100 text-violet-700 dark:bg-violet-950 dark:text-violet-300"
                              : "bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300"
                          }`}
                        >
                          {item.integrationType}
                        </span>
                        <ExternalLink className="w-4 h-4 text-slate-400 group-hover:text-violet-600 transition" />
                      </div>
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white group-hover:text-violet-700 dark:group-hover:text-cyan-300">
                        {item.name}
                      </h3>
                      <p className="mt-1 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                        {item.description}
                      </p>
                      <p className="mt-2 text-[11px] text-slate-500 dark:text-slate-400">
                        <strong>Tip:</strong> {item.instructions}
                      </p>
                    </div>
                    <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px] text-slate-500">
                      <span>{item.accessInfo}</span>
                      <span className="font-semibold text-violet-600 dark:text-cyan-400">Open ↗</span>
                    </div>
                  </GlassCard>
                </a>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
