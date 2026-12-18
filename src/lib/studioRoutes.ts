import type { StudioSlug, ToolDefinition } from "@/types";

/**
 * Maps legacy studio ids (used in tools.config / categories.config)
 * to the real App Router pages that exist under src/app.
 * Every value here MUST correspond to a folder in src/app.
 */
export const STUDIO_ROUTES: Record<string, string> = {
  "ai-studio": "/ai-creative",
  "ai-creative": "/ai-creative",
  "image-tools": "/image-studio",
  "image-studio": "/image-studio",
  "pdf-tools": "/document-studio",
  "document-studio": "/document-studio",
  "seo-tools": "/creator-studio",
  "social-media": "/creator-studio",
  "creator-studio": "/creator-studio",
  "client-outreach": "/client-outreach",
  "freelancer-tools": "/client-outreach",
  productivity: "/workspace",
  "media-tools": "/media-studio",
  "media-studio": "/media-studio",
  assistant: "/#studios",
  voiceover: "/voiceover",
  notes: "/notes",
};

export function studioRoute(studioId: StudioSlug | string): string {
  return STUDIO_ROUTES[studioId] ?? "/#studios";
}

/** Link for a tool card / search result: opens the studio that hosts the tool. */
export function toolRoute(tool: Pick<ToolDefinition, "studio" | "slug">): string {
  const base = studioRoute(tool.studio);
  return base.includes("#") ? base : `${base}?tool=${encodeURIComponent(tool.slug)}`;
}
