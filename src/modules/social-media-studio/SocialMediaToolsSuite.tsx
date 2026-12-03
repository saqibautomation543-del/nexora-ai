"use client";

import React, { useRef, useState } from "react";
import { Upload, Download, Camera, Server, AlertCircle, Plus, Trash2 } from "lucide-react";
import { GlassCard } from "@/components/glass-cards/GlassCard";
import { downloadBlob, downloadText, formatBytes } from "@/utils/cn";
import { workspaceStorage } from "@/storage/workspace";

// 1. ENGAGEMENT & CONTENT POTENTIAL ANALYZER
export function EngagementCalculatorTool() {
  const [views, setViews] = useState(12500);
  const [likes, setLikes] = useState(840);
  const [comments, setComments] = useState(95);
  const [shares, setShares] = useState(62);

  const interactions = likes + comments + shares;
  const engRate = views > 0 ? (interactions / views) * 100 : 0;
  const likeRatio = views > 0 ? (likes / views) * 100 : 0;
  const commentRatio = views > 0 ? (comments / views) * 100 : 0;

  // Transparent rule-based score (0-100) — never claims virality prediction
  const likeScore = Math.min(40, Math.round((likeRatio / 6) * 40));
  const commentScore = Math.min(35, Math.round((commentRatio / 1) * 35));
  const shareScore = Math.min(25, Math.round(((views > 0 ? (shares / views) * 100 : 0) / 0.5) * 25));
  const totalScore = Math.min(100, likeScore + commentScore + shareScore);

  return (
    <GlassCard className="space-y-5">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div><label className="block text-xs font-semibold mb-1">Views</label><input type="number" min={0} value={views} onChange={(e) => setViews(Number(e.target.value) || 0)} className="input-nexora" /></div>
        <div><label className="block text-xs font-semibold mb-1">Likes</label><input type="number" min={0} value={likes} onChange={(e) => setLikes(Number(e.target.value) || 0)} className="input-nexora" /></div>
        <div><label className="block text-xs font-semibold mb-1">Comments</label><input type="number" min={0} value={comments} onChange={(e) => setComments(Number(e.target.value) || 0)} className="input-nexora" /></div>
        <div><label className="block text-xs font-semibold mb-1">Shares / Saves</label><input type="number" min={0} value={shares} onChange={(e) => setShares(Number(e.target.value) || 0)} className="input-nexora" /></div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
        <div className="rounded-xl bg-violet-50 dark:bg-slate-800 p-4"><p className="text-xs text-slate-500">Engagement Rate</p><p className="font-display text-2xl font-extrabold text-violet-700 dark:text-cyan-300">{engRate.toFixed(2)}%</p></div>
        <div className="rounded-xl bg-blue-50 dark:bg-slate-800 p-4"><p className="text-xs text-slate-500">Like-to-View Ratio</p><p className="font-display text-2xl font-extrabold text-blue-600">{likeRatio.toFixed(2)}%</p></div>
        <div className="rounded-xl bg-cyan-50 dark:bg-slate-800 p-4"><p className="text-xs text-slate-500">Comment Ratio</p><p className="font-display text-2xl font-extrabold text-cyan-600">{commentRatio.toFixed(2)}%</p></div>
        <div className="rounded-xl bg-emerald-50 dark:bg-slate-800 p-4"><p className="text-xs text-slate-500">Transparent Quality Score</p><p className="font-display text-2xl font-extrabold text-emerald-600">{totalScore}/100</p></div>
      </div>

      <div className="rounded-xl border border-slate-200 dark:border-slate-700 p-4 text-xs text-slate-600 dark:text-slate-300 space-y-1">
        <p className="font-bold text-slate-900 dark:text-white">Transparent Scoring Breakdown:</p>
        <p>• Like Response Weight: <strong>{likeScore}/40</strong> (benchmark 6% like-to-view)</p>
        <p>• Discussion / Comment Depth: <strong>{commentScore}/35</strong> (benchmark 1% comment-to-view)</p>
        <p>• Shareability Signal: <strong>{shareScore}/25</strong> (benchmark 0.5% share-to-view)</p>
        <p className="text-[11px] text-slate-400 pt-1">Note: Based strictly on the numbers you entered; does not predict future virality.</p>
      </div>
    </GlassCard>
  );
}

// 2. UNIVERSAL VIDEO URL WORKSPACE & LOCAL INSPECTOR
export function UniversalVideoDownloaderTool() {
  const [url, setUrl] = useState("");
  const [backendData, setBackendData] = useState<Record<string, unknown> | null>(null);
  const [backendErr, setBackendErr] = useState("");
  const [loading, setLoading] = useState(false);
  const [localMeta, setLocalMeta] = useState<{ name: string; size: string; width: number; height: number; duration: number } | null>(null);

  const detectPlatform = (u: string) => {
    const l = u.toLowerCase();
    if (l.includes("youtube.com") || l.includes("youtu.be")) return "YouTube";
    if (l.includes("tiktok.com")) return "TikTok";
    if (l.includes("instagram.com")) return "Instagram";
    if (l.includes("facebook.com") || l.includes("fb.watch")) return "Facebook";
    return u.trim() ? "General Public URL" : "None";
  };

  const inspectViaLocalBackend = async () => {
    if (!url.trim()) return;
    setLoading(true);
    setBackendErr("");
    setBackendData(null);
    try {
      const base = workspaceStorage.getBackendUrl().replace(/\/$/, "");
      const res = await fetch(`${base}/api/video/metadata`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: url.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || "Backend returned an error.");
      setBackendData(data);
    } catch (err) {
      setBackendErr(
        err instanceof Error
          ? `${err.message} — Make sure optional local Python backend (backend/main.py) is running.`
          : "Local backend unavailable."
      );
    } finally {
      setLoading(false);
    }
  };

  const onLocalVideo = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    const objUrl = URL.createObjectURL(f);
    const v = document.createElement("video");
    v.preload = "metadata";
    v.onloadedmetadata = () => {
      setLocalMeta({
        name: f.name,
        size: formatBytes(f.size),
        width: v.videoWidth,
        height: v.videoHeight,
        duration: Math.round(v.duration),
      });
      URL.revokeObjectURL(objUrl);
    };
    v.src = objUrl;
  };

  return (
    <div className="space-y-5">
      <GlassCard className="space-y-4">
        <div className="flex items-center gap-2 text-xs font-bold text-violet-700 dark:text-cyan-300">
          <Server className="w-4 h-4" /> Option A — Public Video URL Inspector (Optional Local Python + yt-dlp Backend)
        </div>
        <div className="flex flex-col sm:flex-row gap-2">
          <input
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="Paste public video URL (YouTube, TikTok, Instagram, Facebook)..."
            className="input-nexora"
          />
          <button type="button" disabled={loading || !url.trim()} onClick={inspectViaLocalBackend} className="btn-nexora shrink-0 disabled:opacity-50">
            {loading ? "Inspecting..." : "Fetch Metadata"}
          </button>
        </div>
        <p className="text-xs text-slate-500">Detected Platform: <strong>{detectPlatform(url)}</strong></p>

        {backendErr && (
          <div className="flex items-start gap-2 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 p-3 text-xs text-amber-800 dark:text-amber-200">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{backendErr}</span>
          </div>
        )}

        {backendData && (
          <pre className="rounded-xl bg-slate-950 text-cyan-200 p-4 text-xs overflow-x-auto">
            {JSON.stringify(backendData, null, 2)}
          </pre>
        )}
      </GlassCard>

      <GlassCard className="space-y-3">
        <p className="text-xs font-bold text-emerald-700 dark:text-emerald-300">
          Option B — Reliable Browser-Native Local Video Inspector (No Backend Required)
        </p>
        <label className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-violet-300/70 p-6 cursor-pointer hover:border-violet-500">
          <Upload className="w-6 h-6 text-violet-600 mb-1" />
          <span className="text-xs font-semibold">Select any local MP4 / WebM video to inspect resolution &amp; duration</span>
          <input type="file" accept="video/*" onChange={onLocalVideo} className="hidden" />
        </label>
        {localMeta && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs pt-2">
            <div className="rounded-xl bg-slate-100 dark:bg-slate-800 p-3"><strong>File:</strong><p className="truncate">{localMeta.name}</p></div>
            <div className="rounded-xl bg-slate-100 dark:bg-slate-800 p-3"><strong>Size:</strong><p>{localMeta.size}</p></div>
            <div className="rounded-xl bg-slate-100 dark:bg-slate-800 p-3"><strong>Resolution:</strong><p>{localMeta.width}×{localMeta.height}</p></div>
            <div className="rounded-xl bg-slate-100 dark:bg-slate-800 p-3"><strong>Duration:</strong><p>{localMeta.duration}s</p></div>
          </div>
        )}
      </GlassCard>
    </div>
  );
}

// 3. VIDEO FRAME EXTRACTOR
export function VideoFrameExtractorTool() {
  const [videoUrl, setVideoUrl] = useState("");
  const [capturedUrl, setCapturedUrl] = useState("");
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const captureFrame = () => {
    const v = videoRef.current;
    if (!v || !v.videoWidth) return;
    const canvas = document.createElement("canvas");
    canvas.width = v.videoWidth;
    canvas.height = v.videoHeight;
    canvas.getContext("2d")!.drawImage(v, 0, 0);
    canvas.toBlob((blob) => {
      if (!blob) return;
      setCapturedUrl(URL.createObjectURL(blob));
      downloadBlob(blob, `nexora-frame-${Math.round(v.currentTime)}s.png`);
    }, "image/png");
  };

  return (
    <GlassCard className="space-y-4">
      <label className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-violet-300/70 p-6 cursor-pointer hover:border-violet-500">
        <Upload className="w-7 h-7 text-violet-600 mb-1" />
        <span className="text-sm font-semibold">Select a local MP4 or WebM video</span>
        <input
          type="file"
          accept="video/*"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) setVideoUrl(URL.createObjectURL(f));
          }}
          className="hidden"
        />
      </label>

      {videoUrl && (
        <div className="space-y-3">
          <video ref={videoRef} src={videoUrl} controls className="w-full max-h-80 rounded-xl bg-black" />
          <button type="button" onClick={captureFrame} className="btn-nexora">
            <Camera className="w-4 h-4" /> Capture Current Frame as PNG
          </button>
        </div>
      )}

      {capturedUrl && (
        <img src={capturedUrl} alt="Captured video frame" className="max-h-56 rounded-xl border border-slate-200 mx-auto" />
      )}
    </GlassCard>
  );
}

// 4. SRT & VTT SUBTITLE EDITOR
interface Cue {
  start: string;
  end: string;
  text: string;
}

export function SubtitleEditorTool() {
  const [cues, setCues] = useState<Cue[]>([
    { start: "00:00:00,000", end: "00:00:03,500", text: "Welcome to Nexora AI — Create. Automate. Grow." },
    { start: "00:00:03,600", end: "00:00:07,000", text: "All native tools run privately right inside your browser." },
  ]);

  const toSrt = () =>
    cues.map((c, i) => `${i + 1}\n${c.start} --> ${c.end}\n${c.text}`).join("\n\n");

  const toVtt = () =>
    "WEBVTT\n\n" +
    cues
      .map((c) => `${c.start.replace(",", ".")} --> ${c.end.replace(",", ".")}\n${c.text}`)
      .join("\n\n");

  return (
    <GlassCard className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-bold">Subtitle Cues ({cues.length})</span>
        <button
          type="button"
          onClick={() => setCues([...cues, { start: "00:00:07,100", end: "00:00:10,000", text: "New subtitle line" }])}
          className="btn-glass !py-1.5 !px-3 !text-xs"
        >
          <Plus className="w-3.5 h-3.5" /> Add Cue
        </button>
      </div>

      <div className="space-y-2.5">
        {cues.map((c, idx) => (
          <div key={idx} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center rounded-xl border border-slate-200 dark:border-slate-700 p-2.5">
            <input
              value={c.start}
              onChange={(e) => setCues(cues.map((x, i) => (i === idx ? { ...x, start: e.target.value } : x)))}
              className="input-nexora sm:col-span-2 font-mono text-xs"
            />
            <input
              value={c.end}
              onChange={(e) => setCues(cues.map((x, i) => (i === idx ? { ...x, end: e.target.value } : x)))}
              className="input-nexora sm:col-span-2 font-mono text-xs"
            />
            <input
              value={c.text}
              onChange={(e) => setCues(cues.map((x, i) => (i === idx ? { ...x, text: e.target.value } : x)))}
              className="input-nexora sm:col-span-7 text-xs"
            />
            <button
              type="button"
              onClick={() => setCues(cues.filter((_, i) => i !== idx))}
              className="sm:col-span-1 flex justify-center text-rose-500 hover:bg-rose-50 rounded-lg p-2"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={() => downloadText(toSrt(), "nexora-subtitles.srt")} className="btn-nexora !text-xs">
          <Download className="w-4 h-4" /> Download .SRT
        </button>
        <button type="button" onClick={() => downloadText(toVtt(), "nexora-subtitles.vtt", "text/vtt")} className="btn-glass !text-xs">
          <Download className="w-4 h-4" /> Download .VTT
        </button>
      </div>
    </GlassCard>
  );
}
