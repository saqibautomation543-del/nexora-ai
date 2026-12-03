const ALLOWED_HOST_SUFFIXES = [
  "youtube.com",
  "youtu.be",
  "tiktok.com",
  "instagram.com",
  "facebook.com",
  "fb.watch",
  "vimeo.com",
  "x.com",
  "twitter.com",
];

export function validateVideoUrl(raw: string): { ok: true; url: string } | { ok: false; error: string } {
  const trimmed = (raw || "").trim();
  if (!trimmed) return { ok: false, error: "Please enter a public video URL." };
  if (trimmed.length > 2048) return { ok: false, error: "URL is too long." };

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { ok: false, error: "Invalid URL format. Include https:// at the beginning." };
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    return { ok: false, error: "Only public http:// or https:// video URLs are supported." };
  }

  const host = parsed.hostname.toLowerCase();
  if (
    host === "localhost" ||
    host === "127.0.0.1" ||
    host === "::1" ||
    host.startsWith("192.168.") ||
    host.startsWith("10.") ||
    host.endsWith(".local")
  ) {
    return { ok: false, error: "Local or private network URLs are blocked for security." };
  }

  const allowed = ALLOWED_HOST_SUFFIXES.some((s) => host === s || host.endsWith(`.${s}`));
  if (!allowed) {
    return {
      ok: false,
      error: "Unsupported domain. Supported platforms: YouTube, TikTok, Instagram, Facebook, Vimeo, and X.",
    };
  }

  return { ok: true, url: parsed.toString() };
}

export function safeFileTitle(title: string): string {
  return (
    title
      .replace(/[^\x20-\x7E]/g, "")
      .replace(/[<>:"/\\|?*\x00-\x1f]/g, "")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 80) || "nexora-video"
  );
}
