"use client";

import React from "react";
import Link from "next/link";
import { ArrowUpRight, Star } from "lucide-react";
import { ToolDefinition } from "@/types";
import { DynamicIcon } from "@/components/ui/DynamicIcon";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { GlassCard } from "@/components/glass-cards/GlassCard";
import { toolRoute } from "@/lib/studioRoutes";

interface ToolCardProps {
  tool: ToolDefinition;
  isFavorite?: boolean;
  onToggleFavorite?: (slug: string) => void;
}

export function ToolCard({ tool, isFavorite, onToggleFavorite }: ToolCardProps) {
  return (
    <GlassCard hoverable className="flex flex-col justify-between h-full group relative overflow-hidden">
      <div className="pointer-events-none absolute -right-10 -top-10 h-28 w-28 rounded-full bg-gradient-to-br from-violet-500/10 to-cyan-400/10 blur-2xl group-hover:from-violet-500/20 group-hover:to-cyan-400/20 transition" />
      <div>
        <div className="flex items-start justify-between gap-3 mb-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600/10 via-violet-600/15 to-cyan-500/15 text-violet-700 dark:text-cyan-300 border border-violet-200/60 dark:border-violet-700/40">
            <DynamicIcon name={tool.icon} className="w-5 h-5" />
          </div>
          <div className="flex items-center gap-1.5">
            {onToggleFavorite && (
              <button
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  onToggleFavorite(tool.slug);
                }}
                aria-label={isFavorite ? "Remove from favorites" : "Add to favorites"}
                className="rounded-lg p-1.5 text-slate-400 hover:text-amber-500 hover:bg-amber-50 dark:hover:bg-slate-800 transition"
              >
                <Star className={`w-4 h-4 ${isFavorite ? "fill-amber-400 text-amber-400" : ""}`} />
              </button>
            )}
          </div>
        </div>

        <div className="mb-2 flex flex-wrap items-center gap-2">
          <StatusBadge status={tool.status} />
          <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
            {tool.processingType}
          </span>
        </div>

        <h3 className="text-base font-bold text-slate-900 dark:text-white group-hover:text-violet-700 dark:group-hover:text-cyan-300 transition">
          {tool.name}
        </h3>
        <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300 line-clamp-3">
          {tool.shortDescription}
        </p>
      </div>

      <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
        <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
          {tool.categoryLabel}
        </span>
        <Link
          href={toolRoute(tool)}
          className="inline-flex items-center gap-1 text-xs font-semibold text-violet-700 dark:text-cyan-300 hover:underline"
        >
          Launch Tool
          <ArrowUpRight className="w-3.5 h-3.5" />
        </Link>
      </div>
    </GlassCard>
  );
}
