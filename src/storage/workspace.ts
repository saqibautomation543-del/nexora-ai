import { HistoryEntry, SavedPrompt } from "@/types";

const KEYS = {
  favorites: "nexora_favorites_v1",
  recent: "nexora_recent_v1",
  prompts: "nexora_saved_prompts_v1",
  history: "nexora_history_v1",
  theme: "nexora_theme_v1",
  reducedMotion: "nexora_reduced_motion_v1",
  backendUrl: "nexora_backend_url_v1",
  disabledTools: "nexora_disabled_tools_v1",
  customLinks: "nexora_custom_links_v1",
};

function safeGet<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function safeSet<T>(key: string, value: T) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export const workspaceStorage = {
  getFavorites: () => safeGet<string[]>(KEYS.favorites, []),
  toggleFavorite: (slug: string): string[] => {
    const curr = safeGet<string[]>(KEYS.favorites, []);
    const next = curr.includes(slug) ? curr.filter((s) => s !== slug) : [slug, ...curr];
    safeSet(KEYS.favorites, next);
    return next;
  },

  getRecent: () => safeGet<string[]>(KEYS.recent, []),
  recordRecent: (slug: string) => {
    const curr = safeGet<string[]>(KEYS.recent, []);
    const next = [slug, ...curr.filter((s) => s !== slug)].slice(0, 12);
    safeSet(KEYS.recent, next);
  },

  getPrompts: () => safeGet<SavedPrompt[]>(KEYS.prompts, []),
  savePrompt: (prompt: Omit<SavedPrompt, "id" | "createdAt">): SavedPrompt[] => {
    const curr = safeGet<SavedPrompt[]>(KEYS.prompts, []);
    const next: SavedPrompt[] = [
      {
        ...prompt,
        id: `prompt-${Date.now()}`,
        createdAt: new Date().toISOString(),
      },
      ...curr,
    ].slice(0, 100);
    safeSet(KEYS.prompts, next);
    return next;
  },
  deletePrompt: (id: string): SavedPrompt[] => {
    const curr = safeGet<SavedPrompt[]>(KEYS.prompts, []);
    const next = curr.filter((p) => p.id !== id);
    safeSet(KEYS.prompts, next);
    return next;
  },

  getHistory: () => safeGet<HistoryEntry[]>(KEYS.history, []),
  addHistory: (toolSlug: string, toolName: string, summary: string) => {
    const curr = safeGet<HistoryEntry[]>(KEYS.history, []);
    const next: HistoryEntry[] = [
      {
        id: `hist-${Date.now()}`,
        toolSlug,
        toolName,
        summary,
        timestamp: new Date().toISOString(),
      },
      ...curr,
    ].slice(0, 50);
    safeSet(KEYS.history, next);
  },
  clearHistory: () => safeSet<HistoryEntry[]>(KEYS.history, []),

  getBackendUrl: () => safeGet<string>(KEYS.backendUrl, "http://127.0.0.1:8000"),
  setBackendUrl: (url: string) => safeSet(KEYS.backendUrl, url),

  getDisabledTools: () => safeGet<string[]>(KEYS.disabledTools, []),
  setDisabledTools: (slugs: string[]) => safeSet(KEYS.disabledTools, slugs),

  exportAll: () => ({
    exportedAt: new Date().toISOString(),
    favorites: safeGet<string[]>(KEYS.favorites, []),
    recent: safeGet<string[]>(KEYS.recent, []),
    prompts: safeGet<SavedPrompt[]>(KEYS.prompts, []),
    history: safeGet<HistoryEntry[]>(KEYS.history, []),
    backendUrl: safeGet<string>(KEYS.backendUrl, "http://127.0.0.1:8000"),
  }),

  importAll: (data: Record<string, unknown>) => {
    if (Array.isArray(data.favorites)) safeSet(KEYS.favorites, data.favorites);
    if (Array.isArray(data.recent)) safeSet(KEYS.recent, data.recent);
    if (Array.isArray(data.prompts)) safeSet(KEYS.prompts, data.prompts);
    if (Array.isArray(data.history)) safeSet(KEYS.history, data.history);
    if (typeof data.backendUrl === "string") safeSet(KEYS.backendUrl, data.backendUrl);
  },

  clearAll: () => {
    if (typeof window === "undefined") return;
    Object.values(KEYS).forEach((k) => window.localStorage.removeItem(k));
  },
};
