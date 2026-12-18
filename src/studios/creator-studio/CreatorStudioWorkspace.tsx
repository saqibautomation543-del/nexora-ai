"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Video,
  Search,
  Image as ImageIcon,
  BarChart3,
  Upload,
  Download,
  Copy,
  AlertCircle,
  Loader2,
  Zap,
  CheckCircle2,
  XCircle,
} from "lucide-react";
import { downloadBlob, formatBytes } from "@/utils/cn";

type CreatorTab = "video-url" | "seo" | "thumbnail" | "performance";

const STOPWORDS = new Set(["the","and","for","that","this","with","from","your","have","are","was","were","will","can","not","but","you","all","our","out","has","had","its","into","more","also","than","then","about","which","when","what","where","who","how","why"]);

export function CreatorStudioWorkspace({ initialTab = "video-url" }: { initialTab?: CreatorTab }) {
  const [tab, setTab] = useState<CreatorTab>(initialTab);

  // Tab 1: Video URL Analyzer & Downloader
  const [videoUrl, setVideoUrl] = useState("");
  const [videoInfo, setVideoInfo] = useState<{
    title: string;
    uploader: string;
    platform: string;
    thumbnail: string | null;
    durationFormatted: string | null;
    viewCount: number | null;
    likeCount: number | null;
    description: string | null;
    webpageUrl: string;
  } | null>(null);
  const [downloadQuality, setDownloadQuality] = useState<"best" | "720" | "480" | "audio">("best");
  const [urlLoading, setUrlLoading] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [urlError, setUrlError] = useState("");
  const [autoDownload, setAutoDownload] = useState(true);
  const [engineStatus, setEngineStatus] = useState<{
    available: boolean;
    message: string;
    ytDlp: { available: boolean; via: string | null };
    ffmpeg: { available: boolean };
  } | null>(null);
  const autoBusyRef = useRef(false);

  useEffect(() => {
    fetch("/api/video/status")
      .then((r) => r.json())
      .then((d) => setEngineStatus(d))
      .catch(() => setEngineStatus(null));
  }, []);
  const [localVid, setLocalVid] = useState<{ name: string; size: string; width: number; height: number; duration: number } | null>(null);

  // Tab 2: Unified Content SEO Workspace
  const [seoTitle, setSeoTitle] = useState("How to Resize & Optimize Images for YouTube in 30 Seconds");
  const [seoBody, setSeoBody] = useState(
    "Learn how content creators resize, compress, and optimize thumbnails and social graphics directly in the browser without expensive subscriptions or slow cloud uploads."
  );

  // Tab 3: Thumbnail Editor (1280x720 Canvas + Reference Subject Photo Customization)
  const [thumbFile, setThumbFile] = useState<File | null>(null);
  const [thumbImg, setThumbImg] = useState<HTMLImageElement | null>(null);
  const [refFile, setRefFile] = useState<File | null>(null);
  const [refImg, setRefImg] = useState<HTMLImageElement | null>(null);
  const [refX, setRefX] = useState(74);
  const [refY, setRefY] = useState(55);
  const [refScale, setRefScale] = useState(72);
  const [refFlip, setRefFlip] = useState(false);
  const [refBrightness, setRefBrightness] = useState(105);
  const [refContrast, setRefContrast] = useState(108);
  const [refGlow, setRefGlow] = useState(true);
  const [refGlowColor, setRefGlowColor] = useState("#06B6D4");
  const [refShape, setRefShape] = useState<"rounded" | "circle" | "full">("rounded");
  const [headline, setHeadline] = useState("10X FASTER WORKFLOW");
  const [subtext, setSubtext] = useState("FREE BROWSER STUDIO");
  const [textColor, setTextColor] = useState("#FFFFFF");
  const [accentBg, setAccentBg] = useState("#7C3AED");
  const [fontFamily, setFontFamily] = useState("Impact, sans-serif");
  const [textX, setTextX] = useState(36);
  const [textY, setTextY] = useState(58);
  const [thumbContrast, setThumbContrast] = useState(110);
  const thumbCanvasRef = useRef<HTMLCanvasElement | null>(null);

  // Tab 4: Performance Calculator
  const [views, setViews] = useState(15000);
  const [likes, setLikes] = useState(920);
  const [comments, setComments] = useState(84);
  const [shares, setShares] = useState(55);
  const [followers, setFollowers] = useState(5000);

  const detectPlatform = (u: string) => {
    const l = u.toLowerCase();
    if (l.includes("youtube.com") || l.includes("youtu.be")) return "YouTube";
    if (l.includes("tiktok.com")) return "TikTok";
    if (l.includes("instagram.com")) return "Instagram";
    if (l.includes("facebook.com") || l.includes("fb.watch")) return "Facebook";
    if (l.includes("vimeo.com")) return "Vimeo";
    if (l.includes("x.com") || l.includes("twitter.com")) return "X";
    return u.trim() ? "Unsupported URL" : "Not entered";
  };

  const isSupportedVideoUrl = (u: string) => {
    try {
      const host = new URL(u.trim()).hostname.toLowerCase();
      return [
        "youtube.com",
        "youtu.be",
        "tiktok.com",
        "instagram.com",
        "facebook.com",
        "fb.watch",
        "vimeo.com",
        "x.com",
        "twitter.com",
      ].some((suffix) => host === suffix || host.endsWith(`.${suffix}`));
    } catch {
      return false;
    }
  };

  type VideoInfo = NonNullable<typeof videoInfo>;

  const analyzeUrl = async (urlOverride?: string): Promise<VideoInfo | null> => {
    const trimmed = (urlOverride ?? videoUrl).trim();
    if (!trimmed) return null;
    setUrlLoading(true);
    setUrlError("");
    setVideoInfo(null);
    try {
      const res = await fetch("/api/video/info", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: trimmed }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not analyze this video URL.");
      setVideoInfo(data);
      return data as VideoInfo;
    } catch (err) {
      setUrlError(err instanceof Error ? err.message : "Could not analyze video URL.");
      return null;
    } finally {
      setUrlLoading(false);
    }
  };

  const downloadWith = async (info: VideoInfo, sourceUrl: string) => {
    setDownloading(true);
    setUrlError("");
    try {
      const params = new URLSearchParams({
        url: info.webpageUrl || sourceUrl,
        quality: downloadQuality,
        title: info.title,
      });
      const res = await fetch(`/api/video/download?${params.toString()}`);
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "Download failed.");
      }
      const blob = await res.blob();
      const disposition = res.headers.get("Content-Disposition") || "";
      const extMatch = disposition.match(/filename="[^"]+\.(\w+)"/);
      const ext = extMatch?.[1] || (downloadQuality === "audio" ? "mp3" : "mp4");
      const safeName =
        info.title.replace(/[<>:"/\\|?*\x00-\x1f]/g, "").trim().slice(0, 80) || "nexora-video";
      downloadBlob(blob, `${safeName}.${ext}`);
    } catch (err) {
      setUrlError(err instanceof Error ? err.message : "Video download failed.");
    } finally {
      setDownloading(false);
    }
  };

  const handleVideoDownload = async () => {
    if (videoInfo) {
      await downloadWith(videoInfo, videoUrl.trim());
      return;
    }
    const trimmed = videoUrl.trim();
    if (!trimmed) return;
    const info = await analyzeUrl(trimmed);
    if (info) await downloadWith(info, trimmed);
  };

  const handlePaste = async (e: React.ClipboardEvent<HTMLInputElement>) => {
    if (!autoDownload || autoBusyRef.current) return;
    const pasted = e.clipboardData.getData("text").trim();
    if (!pasted || !isSupportedVideoUrl(pasted)) return;
    autoBusyRef.current = true;
    setVideoUrl(pasted);
    try {
      const info = await analyzeUrl(pasted);
      if (info) await downloadWith(info, pasted);
    } finally {
      autoBusyRef.current = false;
    }
  };

  // SEO Analysis
  const seoAnalysis = useMemo(() => {
    const combined = `${seoTitle} ${seoBody}`.toLowerCase();
    const words = combined.replace(/[^a-z0-9\s]/g, " ").split(/\s+/).filter((w) => w.length > 2 && !STOPWORDS.has(w));
    const freq = new Map<string, number>();
    words.forEach((w) => freq.set(w, (freq.get(w) || 0) + 1));
    const topKeywords = Array.from(freq.entries()).sort((a, b) => b[1] - a[1]).slice(0, 10);
    const hashtags = topKeywords.slice(0, 6).map(([w]) => `#${w.charAt(0).toUpperCase() + w.slice(1)}`);
    const titleScore = seoTitle.length >= 35 && seoTitle.length <= 65 ? "Ideal length (35–65 chars)" : "Consider trimming/expanding to 35–65 chars";
    const totalWords = seoBody.trim() ? seoBody.trim().split(/\s+/).length : 0;
    return { topKeywords, hashtags, titleScore, totalWords };
  }, [seoTitle, seoBody]);

  // Render 1280x720 Thumbnail Canvas
  useEffect(() => {
    const canvas = thumbCanvasRef.current;
    if (!canvas) return;
    canvas.width = 1280;
    canvas.height = 720;
    const ctx = canvas.getContext("2d")!;

    // Background gradient or uploaded photo
    if (thumbImg) {
      ctx.filter = `contrast(${thumbContrast}%)`;
      const srcR = thumbImg.naturalWidth / thumbImg.naturalHeight;
      const dstR = 1280 / 720;
      let sw = thumbImg.naturalWidth;
      let sh = thumbImg.naturalHeight;
      if (srcR > dstR) sw = Math.round(sh * dstR);
      else sh = Math.round(sw / dstR);
      const sx = Math.round((thumbImg.naturalWidth - sw) / 2);
      const sy = Math.round((thumbImg.naturalHeight - sh) / 2);
      ctx.drawImage(thumbImg, sx, sy, sw, sh, 0, 0, 1280, 720);
      ctx.filter = "none";
      ctx.fillStyle = "rgba(15, 23, 42, 0.35)";
      ctx.fillRect(0, 0, 1280, 720);
    } else {
      const grad = ctx.createLinearGradient(0, 0, 1280, 720);
      grad.addColorStop(0, "#0F172A");
      grad.addColorStop(0.55, "#4C1D95");
      grad.addColorStop(1, "#0891B2");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 1280, 720);
    }

    // Render Reference / Subject Photo Overlay with Glow, Flip, Scale, Position & Shape
    if (refImg) {
      const targetH = Math.round((refScale / 100) * 620);
      const ratio = refImg.naturalWidth / Math.max(1, refImg.naturalHeight);
      const targetW = refShape === "circle" ? targetH : Math.round(targetH * ratio);
      const cx = Math.round((refX / 100) * 1280);
      const cy = Math.round((refY / 100) * 720);

      ctx.save();
      ctx.translate(cx, cy);
      if (refFlip) ctx.scale(-1, 1);

      if (refGlow) {
        ctx.shadowColor = refGlowColor;
        ctx.shadowBlur = 32;
      }

      if (refShape === "circle") {
        ctx.beginPath();
        ctx.arc(0, 0, targetH / 2, 0, Math.PI * 2);
        ctx.closePath();
        ctx.clip();
      } else if (refShape === "rounded") {
        const r = 28;
        const x = -targetW / 2;
        const y = -targetH / 2;
        ctx.beginPath();
        ctx.moveTo(x + r, y);
        ctx.lineTo(x + targetW - r, y);
        ctx.quadraticCurveTo(x + targetW, y, x + targetW, y + r);
        ctx.lineTo(x + targetW, y + targetH - r);
        ctx.quadraticCurveTo(x + targetW, y + targetH, x + targetW - r, y + targetH);
        ctx.lineTo(x + r, y + targetH);
        ctx.quadraticCurveTo(x, y + targetH, x, y + targetH - r);
        ctx.lineTo(x, y + r);
        ctx.quadraticCurveTo(x, y, x + r, y);
        ctx.closePath();
        ctx.clip();
      }

      ctx.filter = `brightness(${refBrightness}%) contrast(${refContrast}%)`;
      ctx.drawImage(refImg, -targetW / 2, -targetH / 2, targetW, targetH);
      ctx.restore();
    }

    const centerX = refImg ? Math.round((textX / 100) * 1280) : 640;
    const centerY = Math.round((textY / 100) * 720);

    // Subtext badge
    if (subtext.trim()) {
      ctx.font = `bold 34px sans-serif`;
      const tw = ctx.measureText(subtext).width;
      const bw = tw + 44;
      ctx.fillStyle = accentBg;
      ctx.fillRect(centerX - bw / 2, centerY - 122, bw, 56);
      ctx.fillStyle = "#FFFFFF";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(subtext, centerX, centerY - 94);
    }

    // Main headline
    ctx.font = `900 88px ${fontFamily}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.lineWidth = 14;
    ctx.strokeStyle = "rgba(15, 23, 42, 0.88)";
    ctx.strokeText(headline, centerX, centerY);
    ctx.fillStyle = textColor;
    ctx.fillText(headline, centerX, centerY);
  }, [thumbImg, refImg, refX, refY, refScale, refFlip, refBrightness, refContrast, refGlow, refGlowColor, refShape, headline, subtext, textColor, accentBg, fontFamily, textX, textY, thumbContrast]);

  const exportThumb = (mime: "image/png" | "image/jpeg") => {
    const canvas = thumbCanvasRef.current;
    if (!canvas) return;
    canvas.toBlob(
      (blob) => {
        if (blob) downloadBlob(blob, `nexora-thumbnail-1280x720.${mime === "image/png" ? "png" : "jpg"}`);
      },
      mime,
      0.94
    );
  };

  // Performance Metrics
  const engRate = views > 0 ? ((likes + comments + shares) / views) * 100 : 0;
  const reachRatio = followers > 0 ? (views / followers) * 100 : 0;

  const tabs: { id: CreatorTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: "video-url", label: "Video URL Analyzer", icon: Video },
    { id: "seo", label: "Content SEO", icon: Search },
    { id: "thumbnail", label: "Thumbnail Editor", icon: ImageIcon },
    { id: "performance", label: "Performance Calc", icon: BarChart3 },
  ];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <aside className="lg:col-span-3 glass-panel rounded-2xl p-3 space-y-1.5">
        <p className="px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400">
          Creator Tools
        </p>
        {tabs.map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`w-full flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition ${
                tab === t.id
                  ? "bg-nexora-gradient text-white shadow-md"
                  : "text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{t.label}</span>
            </button>
          );
        })}
      </aside>

      <div className="lg:col-span-9 space-y-5">
        {tab === "video-url" && (
          <div className="space-y-5">
            <div className="glass-panel rounded-2xl p-6 space-y-4">
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  Automatic Video Downloader (TikTok · YouTube · Facebook · Instagram · Vimeo · X)
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Paste any public video link — with Auto-Download on, Nexora fetches it and starts the
                  direct MP4/MP3 download immediately, no extra clicks.
                </p>
                <div
                  className={`mt-2.5 inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-bold ${
                    engineStatus === null
                      ? "bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-500"
                      : engineStatus.available
                        ? "bg-emerald-50 dark:bg-emerald-950/50 border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300"
                        : "bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-200"
                  }`}
                  title={engineStatus?.message || "Checking video engine…"}
                >
                  {engineStatus === null ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : engineStatus.available ? (
                    <CheckCircle2 className="w-3.5 h-3.5" />
                  ) : (
                    <XCircle className="w-3.5 h-3.5" />
                  )}
                  {engineStatus === null
                    ? "Checking video engine…"
                    : engineStatus.available
                      ? `Engine ready · yt-dlp${engineStatus.ffmpeg.available ? " + ffmpeg" : " (no ffmpeg — single-stream MP4)"}`
                      : "Engine unavailable on this host — yt-dlp not installed (expected on serverless preview; run locally to download)"}
                </div>
              </div>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  value={videoUrl}
                  onChange={(e) => setVideoUrl(e.target.value)}
                  onPaste={handlePaste}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && videoUrl.trim() && !urlLoading) analyzeUrl();
                  }}
                  placeholder="Paste TikTok, YouTube, Facebook, Instagram, Vimeo or X link..."
                  className="input-nexora"
                />
                <select
                  value={downloadQuality}
                  onChange={(e) => setDownloadQuality(e.target.value as "best" | "720" | "480" | "audio")}
                  className="input-nexora sm:w-48 shrink-0"
                  aria-label="Download quality"
                >
                  <option value="best">Best MP4</option>
                  <option value="720">HD 720p</option>
                  <option value="480">SD 480p</option>
                  <option value="audio">Audio MP3</option>
                </select>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={downloading || urlLoading || !videoUrl.trim()}
                  onClick={handleVideoDownload}
                  className="btn-nexora disabled:opacity-50"
                >
                  {downloading || urlLoading ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Download className="w-4 h-4" />
                  )}
                  {downloading ? "Downloading…" : urlLoading ? "Fetching video…" : "Direct Download"}
                </button>
                <button
                  type="button"
                  disabled={urlLoading || !videoUrl.trim()}
                  onClick={() => analyzeUrl()}
                  className="btn-glass disabled:opacity-50"
                >
                  Fetch Info Only
                </button>
                <label className="ml-auto flex cursor-pointer items-center gap-2 text-xs font-bold text-slate-700 dark:text-slate-200">
                  <Zap className="w-3.5 h-3.5 text-violet-600" />
                  Auto-Download on Paste
                  <button
                    type="button"
                    role="switch"
                    aria-checked={autoDownload}
                    aria-label="Auto-download on paste"
                    onClick={() => setAutoDownload((v) => !v)}
                    className={`relative h-6 w-11 rounded-full transition ${autoDownload ? "bg-violet-600" : "bg-slate-300 dark:bg-slate-700"}`}
                  >
                    <span
                      className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${autoDownload ? "left-[22px]" : "left-0.5"}`}
                    />
                  </button>
                  <span className={autoDownload ? "text-violet-700 dark:text-cyan-300" : "text-slate-400"}>
                    {autoDownload ? "ON" : "OFF"}
                  </span>
                </label>
              </div>
              <p className="text-xs text-slate-500">
                Detected Platform: <strong>{detectPlatform(videoUrl)}</strong>
                {autoDownload && " · Paste a supported link and the download starts automatically."}
              </p>

              {urlError && (
                <div className="flex items-start gap-2 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 p-3 text-xs text-amber-800 dark:text-amber-200">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{urlError}</span>
                </div>
              )}

              {videoInfo && (
                <div className="rounded-2xl border border-violet-200/80 dark:border-violet-800 bg-white/90 dark:bg-slate-900 p-5 space-y-4">
                  <div className="flex flex-col sm:flex-row gap-4">
                    {videoInfo.thumbnail && (
                      <img
                        src={videoInfo.thumbnail}
                        alt={videoInfo.title}
                        className="w-full sm:w-56 h-36 rounded-xl object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                      />
                    )}
                    <div className="space-y-2 min-w-0 flex-1">
                      <span className="inline-block rounded-full bg-violet-100 dark:bg-violet-950/70 px-2.5 py-0.5 text-[11px] font-bold text-violet-700 dark:text-cyan-300">
                        {videoInfo.platform}
                      </span>
                      <h3 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white leading-snug">
                        {videoInfo.title}
                      </h3>
                      <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600 dark:text-slate-300">
                        <span>Creator: <strong>{videoInfo.uploader}</strong></span>
                        {videoInfo.durationFormatted && <span>Duration: <strong>{videoInfo.durationFormatted}</strong></span>}
                        {videoInfo.viewCount !== null && <span>Views: <strong>{videoInfo.viewCount.toLocaleString()}</strong></span>}
                        {videoInfo.likeCount !== null && <span>Likes: <strong>{videoInfo.likeCount.toLocaleString()}</strong></span>}
                      </div>
                      {videoInfo.description && (
                        <p className="text-xs text-slate-500 line-clamp-2">{videoInfo.description}</p>
                      )}
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-200/70 dark:border-slate-800 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                    <select
                      value={downloadQuality}
                      onChange={(e) => setDownloadQuality(e.target.value as "best" | "720" | "480" | "audio")}
                      className="input-nexora sm:w-56"
                      aria-label="Download quality"
                    >
                      <option value="best">Best Quality (MP4)</option>
                      <option value="720">HD 720p (MP4)</option>
                      <option value="480">SD 480p (MP4 — Faster)</option>
                      <option value="audio">Audio Only (MP3)</option>
                    </select>
                    <button
                      type="button"
                      disabled={downloading}
                      onClick={handleVideoDownload}
                      className="btn-nexora disabled:opacity-50"
                    >
                      {downloading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
                      {downloading ? "Downloading…" : "Direct Download"}
                    </button>
                  </div>
                </div>
              )}
            </div>

            <div className="glass-panel rounded-2xl p-6 space-y-3">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">Local Video File Fallback Inspector</h3>
              <label className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 dark:border-slate-700 p-5 cursor-pointer hover:border-violet-500">
                <Upload className="w-6 h-6 text-violet-600 mb-1" />
                <span className="text-xs font-semibold">Select any local MP4 / WebM video</span>
                <input
                  type="file"
                  accept="video/*"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (!f) return;
                    const u = URL.createObjectURL(f);
                    const v = document.createElement("video");
                    v.preload = "metadata";
                    v.onloadedmetadata = () => {
                      setLocalVid({ name: f.name, size: formatBytes(f.size), width: v.videoWidth, height: v.videoHeight, duration: Math.round(v.duration) });
                      URL.revokeObjectURL(u);
                    };
                    v.src = u;
                  }}
                />
              </label>
              {localVid && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                  <div className="rounded-xl bg-slate-100 dark:bg-slate-800 p-3"><strong>File</strong><p className="truncate">{localVid.name}</p></div>
                  <div className="rounded-xl bg-slate-100 dark:bg-slate-800 p-3"><strong>Size</strong><p>{localVid.size}</p></div>
                  <div className="rounded-xl bg-slate-100 dark:bg-slate-800 p-3"><strong>Resolution</strong><p>{localVid.width}×{localVid.height}</p></div>
                  <div className="rounded-xl bg-slate-100 dark:bg-slate-800 p-3"><strong>Duration</strong><p>{localVid.duration}s</p></div>
                </div>
              )}
            </div>
          </div>
        )}

        {tab === "seo" && (
          <div className="glass-panel rounded-2xl p-6 space-y-5">
            <div>
              <label className="block text-xs font-semibold mb-1">
                Content Title ({seoTitle.length} chars — {seoAnalysis.titleScore})
              </label>
              <input value={seoTitle} onChange={(e) => setSeoTitle(e.target.value)} className="input-nexora" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Description / Script ({seoAnalysis.totalWords} words)</label>
              <textarea rows={5} value={seoBody} onChange={(e) => setSeoBody(e.target.value)} className="input-nexora" />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="rounded-xl border border-slate-200 dark:border-slate-700 p-4 space-y-2">
                <p className="text-xs font-bold">Extracted Top Keywords</p>
                <div className="flex flex-wrap gap-1.5">
                  {seoAnalysis.topKeywords.map(([w, c]) => (
                    <span key={w} className="rounded-lg bg-violet-50 dark:bg-violet-950/60 px-2.5 py-1 text-xs font-semibold text-violet-700 dark:text-cyan-300">
                      {w} ({c})
                    </span>
                  ))}
                </div>
              </div>
              <div className="rounded-xl border border-slate-200 dark:border-slate-700 p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-bold">Suggested Hashtags</p>
                  <button type="button" onClick={() => navigator.clipboard.writeText(seoAnalysis.hashtags.join(" "))} className="text-xs font-semibold text-violet-600 flex items-center gap-1">
                    <Copy className="w-3 h-3" /> Copy
                  </button>
                </div>
                <p className="text-xs text-slate-700 dark:text-slate-300">{seoAnalysis.hashtags.join(" ")}</p>
              </div>
            </div>
          </div>
        )}

        {tab === "thumbnail" && (
          <div className="glass-panel rounded-2xl p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-bold text-slate-900 dark:text-white">1280 × 720 Thumbnail &amp; Reference Photo Editor</h2>
              <div className="flex flex-wrap gap-2">
                <label className="btn-glass !text-xs cursor-pointer">
                  <Upload className="w-3.5 h-3.5" /> {thumbFile ? "Change Background" : "Upload Background"}
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (!f) return;
                      setThumbFile(f);
                      const img = new Image();
                      img.onload = () => setThumbImg(img);
                      img.src = URL.createObjectURL(f);
                    }}
                  />
                </label>
                <label className="btn-nexora !text-xs cursor-pointer">
                  <Upload className="w-3.5 h-3.5" /> {refFile ? "Change Reference Pic" : "Upload Reference Pic"}
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (!f) return;
                      setRefFile(f);
                      const img = new Image();
                      img.onload = () => setRefImg(img);
                      img.src = URL.createObjectURL(f);
                    }}
                  />
                </label>
                {refImg && (
                  <button
                    type="button"
                    onClick={() => {
                      setRefImg(null);
                      setRefFile(null);
                    }}
                    className="btn-glass !text-xs !text-rose-600"
                  >
                    Remove Ref Pic
                  </button>
                )}
              </div>
            </div>

            {refImg && (
              <div className="rounded-xl border border-violet-200 dark:border-violet-800 bg-violet-50/40 dark:bg-slate-900 p-4 space-y-3">
                <p className="text-xs font-bold text-violet-700 dark:text-cyan-300">
                  Reference Picture Customization ({refFile?.name})
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                  <label>Position X ({refX}%)<input type="range" min={10} max={90} value={refX} onChange={(e) => setRefX(Number(e.target.value))} className="w-full accent-violet-600" /></label>
                  <label>Position Y ({refY}%)<input type="range" min={10} max={90} value={refY} onChange={(e) => setRefY(Number(e.target.value))} className="w-full accent-violet-600" /></label>
                  <label>Scale ({refScale}%)<input type="range" min={25} max={130} value={refScale} onChange={(e) => setRefScale(Number(e.target.value))} className="w-full accent-violet-600" /></label>
                  <label>Brightness ({refBrightness}%)<input type="range" min={60} max={150} value={refBrightness} onChange={(e) => setRefBrightness(Number(e.target.value))} className="w-full accent-violet-600" /></label>
                  <label>Contrast ({refContrast}%)<input type="range" min={60} max={160} value={refContrast} onChange={(e) => setRefContrast(Number(e.target.value))} className="w-full accent-violet-600" /></label>
                  <div>
                    <label className="block font-semibold mb-1">Frame Shape</label>
                    <select value={refShape} onChange={(e) => setRefShape(e.target.value as "rounded" | "circle" | "full")} className="input-nexora !py-1.5 !text-xs">
                      <option value="rounded">Rounded Card</option>
                      <option value="circle">Circle Portrait</option>
                      <option value="full">Full Cutout</option>
                    </select>
                  </div>
                  <label className="flex items-center gap-2 pt-4 cursor-pointer font-semibold">
                    <input type="checkbox" checked={refFlip} onChange={(e) => setRefFlip(e.target.checked)} className="accent-violet-600" />
                    Flip Horizontal
                  </label>
                  <div className="flex items-center gap-2 pt-3">
                    <label className="flex items-center gap-1.5 cursor-pointer font-semibold">
                      <input type="checkbox" checked={refGlow} onChange={(e) => setRefGlow(e.target.checked)} className="accent-violet-600" />
                      Glow
                    </label>
                    <input type="color" value={refGlowColor} onChange={(e) => setRefGlowColor(e.target.value)} className="h-7 w-9 rounded cursor-pointer" />
                  </div>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div><label className="block text-xs font-semibold mb-1">Main Headline</label><input value={headline} onChange={(e) => setHeadline(e.target.value)} className="input-nexora" /></div>
              <div><label className="block text-xs font-semibold mb-1">Top Badge Text</label><input value={subtext} onChange={(e) => setSubtext(e.target.value)} className="input-nexora" /></div>
              <div>
                <label className="block text-xs font-semibold mb-1">Font Style</label>
                <select value={fontFamily} onChange={(e) => setFontFamily(e.target.value)} className="input-nexora">
                  <option value="Impact, sans-serif">Impact Bold</option>
                  <option value="'Arial Black', sans-serif">Arial Black</option>
                  <option value="Georgia, serif">Editorial Serif</option>
                </select>
              </div>
              <div><label className="block text-xs font-semibold mb-1">Text Horizontal ({textX}%)</label><input type="range" min={15} max={85} value={textX} onChange={(e) => setTextX(Number(e.target.value))} className="w-full accent-violet-600" /></div>
              <div><label className="block text-xs font-semibold mb-1">Text Vertical ({textY}%)</label><input type="range" min={30} max={85} value={textY} onChange={(e) => setTextY(Number(e.target.value))} className="w-full accent-violet-600" /></div>
              <div className="flex items-center gap-3 pt-2">
                <label className="text-xs font-semibold flex items-center gap-1.5">Text <input type="color" value={textColor} onChange={(e) => setTextColor(e.target.value)} className="h-8 w-10 rounded" /></label>
                <label className="text-xs font-semibold flex items-center gap-1.5">Badge <input type="color" value={accentBg} onChange={(e) => setAccentBg(e.target.value)} className="h-8 w-10 rounded" /></label>
                <label className="text-xs font-semibold flex-1">BG Contrast ({thumbContrast}%)<input type="range" min={80} max={150} value={thumbContrast} onChange={(e) => setThumbContrast(Number(e.target.value))} className="w-full accent-violet-600" /></label>
              </div>
            </div>

            <div className="rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-900">
              <canvas ref={thumbCanvasRef} className="w-full h-auto block" />
            </div>

            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => exportThumb("image/png")} className="btn-nexora !text-xs">
                <Download className="w-4 h-4" /> Export 1280×720 PNG
              </button>
              <button type="button" onClick={() => exportThumb("image/jpeg")} className="btn-glass !text-xs">
                <Download className="w-4 h-4" /> Export 1280×720 JPG
              </button>
            </div>
          </div>
        )}

        {tab === "performance" && (
          <div className="glass-panel rounded-2xl p-6 space-y-5">
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              <div><label className="block text-xs font-semibold mb-1">Views</label><input type="number" min={0} value={views} onChange={(e) => setViews(Number(e.target.value) || 0)} className="input-nexora" /></div>
              <div><label className="block text-xs font-semibold mb-1">Likes</label><input type="number" min={0} value={likes} onChange={(e) => setLikes(Number(e.target.value) || 0)} className="input-nexora" /></div>
              <div><label className="block text-xs font-semibold mb-1">Comments</label><input type="number" min={0} value={comments} onChange={(e) => setComments(Number(e.target.value) || 0)} className="input-nexora" /></div>
              <div><label className="block text-xs font-semibold mb-1">Shares</label><input type="number" min={0} value={shares} onChange={(e) => setShares(Number(e.target.value) || 0)} className="input-nexora" /></div>
              <div><label className="block text-xs font-semibold mb-1">Followers</label><input type="number" min={0} value={followers} onChange={(e) => setFollowers(Number(e.target.value) || 0)} className="input-nexora" /></div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-center">
              <div className="rounded-xl bg-violet-50 dark:bg-slate-800 p-4">
                <p className="text-xs text-slate-500">Engagement Rate</p>
                <p className="font-display text-3xl font-extrabold text-violet-700 dark:text-cyan-300">{engRate.toFixed(2)}%</p>
              </div>
              <div className="rounded-xl bg-blue-50 dark:bg-slate-800 p-4">
                <p className="text-xs text-slate-500">Views / Follower Ratio</p>
                <p className="font-display text-3xl font-extrabold text-blue-600">{reachRatio.toFixed(0)}%</p>
              </div>
              <div className="rounded-xl bg-emerald-50 dark:bg-slate-800 p-4">
                <p className="text-xs text-slate-500">Total Interactions</p>
                <p className="font-display text-3xl font-extrabold text-emerald-600">{(likes + comments + shares).toLocaleString()}</p>
              </div>
            </div>
            <p className="text-xs text-slate-500">
              Formula: `(Likes + Comments + Shares) / Views × 100`. Transparent mathematical metrics only — no fabricated predictions.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
