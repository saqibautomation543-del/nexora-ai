"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ChevronRight,
  Star,
  ShieldCheck,
  AlertTriangle,
  BookOpen,
  FileType,
  Users,
} from "lucide-react";
import { ToolDefinition } from "@/types";
import { studioCategories, audienceProfiles } from "@/config/categories.config";
import { getToolBySlug } from "@/config/tools.config";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { DynamicIcon } from "@/components/ui/DynamicIcon";
import { GlassCard } from "@/components/glass-cards/GlassCard";
import { ToolCard } from "@/components/tool-cards/ToolCard";
import { workspaceStorage } from "@/storage/workspace";

interface ToolPageShellProps {
  tool: ToolDefinition;
  children: React.ReactNode;
}

export function ToolPageShell({ tool, children }: ToolPageShellProps) {
  const [isFavorite, setIsFavorite] = useState(false);
  const studio = studioCategories.find((s) => s.id === tool.studio);
  const related = (tool.relatedSlugs || [])
    .map((s) => getToolBySlug(s))
    .filter((t): t is ToolDefinition => Boolean(t));

  useEffect(() => {
    workspaceStorage.recordRecent(tool.slug);
    setIsFavorite(workspaceStorage.getFavorites().includes(tool.slug));
  }, [tool.slug]);

  const toggleFav = () => {
    const next = workspaceStorage.toggleFavorite(tool.slug);
    setIsFavorite(next.includes(tool.slug));
  };

  return (
    <div className="min-h-screen bg-nexora-soft py-8 sm:py-12">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 space-y-8">
        {/* 1. Breadcrumb */}
        <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
          <Link href="/" className="hover:text-violet-700">
            Home
          </Link>
          <ChevronRight className="w-3.5 h-3.5" />
          <Link href="/tools" className="hover:text-violet-700">
            Tools
          </Link>
          {studio && (
            <>
              <ChevronRight className="w-3.5 h-3.5" />
              <Link href={studio.route} className="hover:text-violet-700">
                {studio.shortName}
              </Link>
            </>
          )}
          <ChevronRight className="w-3.5 h-3.5" />
          <span className="font-semibold text-slate-900 dark:text-white">{tool.name}</span>
        </nav>

        {/* 2-5. Header Block */}
        <GlassCard className="!p-6 flex flex-col md:flex-row md:items-start justify-between gap-4">
          <div className="flex items-start gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-nexora-gradient text-white shadow-md">
              <DynamicIcon name={tool.icon} className="w-7 h-7" />
            </div>
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge status={tool.status} />
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  {tool.processingType}
                </span>
              </div>
              <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
                {tool.name}
              </h1>
              <p className="text-sm text-slate-600 dark:text-slate-300 max-w-3xl">
                {tool.fullDescription}
              </p>
              <div className="flex flex-wrap items-center gap-1.5 pt-1">
                <Users className="w-3.5 h-3.5 text-slate-400 mr-1" />
                {tool.audiences.map((audSlug) => {
                  const aud = audienceProfiles.find((a) => a.slug === audSlug);
                  return (
                    <Link
                      key={audSlug}
                      href={`/tools?audience=${audSlug}`}
                      className="rounded-md bg-slate-100 dark:bg-slate-800 px-2 py-0.5 text-[11px] font-medium text-slate-600 dark:text-slate-300 hover:text-violet-700"
                    >
                      {aud?.title || audSlug}
                    </Link>
                  );
                })}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={toggleFav}
            className="btn-glass shrink-0 !py-2 !px-3.5 !text-xs self-start"
          >
            <Star className={`w-4 h-4 ${isFavorite ? "fill-amber-400 text-amber-400" : ""}`} />
            {isFavorite ? "Saved" : "Favorite"}
          </button>
        </GlassCard>

        {/* 6-13. Interactive Tool Workspace */}
        <div>{children}</div>

        {/* 14-17. Instructions, Privacy, Formats, Limitations */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <GlassCard className="space-y-3">
            <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
              <BookOpen className="w-4 h-4 text-violet-600" />
              How To Use
            </h2>
            <ol className="space-y-2 text-xs text-slate-600 dark:text-slate-300 list-decimal list-inside">
              {tool.howToUse.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ol>
          </GlassCard>

          <GlassCard className="space-y-4">
            <div>
              <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white mb-1">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                Privacy Information
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-300">{tool.privacyNote}</p>
            </div>

            {tool.supportedFormats && tool.supportedFormats.length > 0 && (
              <div>
                <h3 className="flex items-center gap-2 text-xs font-bold text-slate-900 dark:text-white mb-1.5">
                  <FileType className="w-3.5 h-3.5 text-blue-600" />
                  Supported Formats
                </h3>
                <div className="flex flex-wrap gap-1.5">
                  {tool.supportedFormats.map((f) => (
                    <span
                      key={f}
                      className="rounded-md bg-blue-50 dark:bg-blue-950/50 border border-blue-200/60 dark:border-blue-800 px-2 py-0.5 text-[11px] font-semibold text-blue-700 dark:text-blue-300"
                    >
                      {f}
                    </span>
                  ))}
                </div>
              </div>
            )}

            <div>
              <h3 className="flex items-center gap-2 text-xs font-bold text-slate-900 dark:text-white mb-1">
                <AlertTriangle className="w-3.5 h-3.5 text-amber-500" />
                Honest Limitations
              </h3>
              <ul className="space-y-1 text-xs text-slate-600 dark:text-slate-400 list-disc list-inside">
                {tool.limitations.map((lim) => (
                  <li key={lim}>{lim}</li>
                ))}
              </ul>
            </div>
          </GlassCard>
        </div>

        {/* 18. Related Tools */}
        {related.length > 0 && (
          <div className="space-y-4 pt-2">
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              Related Tools
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {related.map((rt) => (
                <ToolCard key={rt.slug} tool={rt} />
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
