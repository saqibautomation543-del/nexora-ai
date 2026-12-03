"use client";

import React, { useRef, useState } from "react";
import {
  Scissors,
  Music,
  Camera,
  Captions,
  Upload,
  Download,
  Loader2,
  AlertCircle,
  Square,
} from "lucide-react";
import { SubtitleEditorTool } from "@/modules/social-media-studio/SocialMediaToolsSuite";
import { downloadBlob, formatBytes, sanitizeFilename } from "@/utils/cn";

type MediaTab = "audio-extract" | "video-trim" | "frame-extract" | "subtitles";

/** Encodes an AudioBuffer slice [startSec, endSec] into a genuine playable PCM WAV Blob. */
function encodeAudioBufferToWav(buffer: AudioBuffer, startSec: number, endSec: number): Blob {
  const sampleRate = buffer.sampleRate;
  const startSample = Math.max(0, Math.floor(startSec * sampleRate));
  const endSample = Math.min(buffer.length, Math.floor(endSec * sampleRate));
  const frameCount = Math.max(1, endSample - startSample);
  const numChannels = Math.min(2, buffer.numberOfChannels);
  const bytesPerSample = 2;
  const blockAlign = numChannels * bytesPerSample;
  const dataSize = frameCount * blockAlign;
  const arrayBuffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(arrayBuffer);

  const writeStr = (offset: number, s: string) => {
    for (let i = 0; i < s.length; i++) view.setUint8(offset + i, s.charCodeAt(i));
  };

  writeStr(0, "RIFF");
  view.setUint32(4, 36 + dataSize, true);
  writeStr(8, "WAVE");
  writeStr(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * blockAlign, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, 16, true);
  writeStr(36, "data");
  view.setUint32(40, dataSize, true);

  let offset = 44;
  for (let i = 0; i < frameCount; i++) {
    for (let ch = 0; ch < numChannels; ch++) {
      const sample = buffer.getChannelData(ch)[startSample + i] || 0;
      const clamped = Math.max(-1, Math.min(1, sample));
      view.setInt16(offset, clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff, true);
      offset += 2;
    }
  }
  return new Blob([arrayBuffer], { type: "audio/wav" });
}

export function MediaStudioWorkspace() {
  const [tab, setTab] = useState<MediaTab>("audio-extract");

  // Audio Extract / Trim state
  const [mediaFile, setMediaFile] = useState<File | null>(null);
  const [mediaUrl, setMediaUrl] = useState("");
  const [duration, setDuration] = useState(0);
  const [startSec, setStartSec] = useState(0);
  const [endSec, setEndSec] = useState(10);
  const [wavUrl, setWavUrl] = useState("");
  const [wavBlob, setWavBlob] = useState<Blob | null>(null);
  const [busy, setBusy] = useState(false);
  const [statusMsg, setStatusMsg] = useState("");
  const [err, setErr] = useState("");

  // Video Trim / Aspect state
  const [aspect, setAspect] = useState<"original" | "16:9" | "9:16" | "1:1">("original");
  const [trimmedUrl, setTrimmedUrl] = useState("");
  const [trimmedBlob, setTrimmedBlob] = useState<Blob | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  // Frame capture state
  const [capturedUrl, setCapturedUrl] = useState("");

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    setErr("");
    setStatusMsg("");
    setWavBlob(null);
    setWavUrl("");
    setTrimmedBlob(null);
    setTrimmedUrl("");
    if (f.size > 150 * 1024 * 1024) {
      setErr("File exceeds 150 MB browser safety limit. Please use a smaller clip.");
      return;
    }
    const url = URL.createObjectURL(f);
    setMediaFile(f);
    setMediaUrl(url);
  };

  const extractAndTrimAudio = async () => {
    if (!mediaFile) return;
    setBusy(true);
    setErr("");
    setStatusMsg("Decoding audio track in browser...");
    try {
      const ctx = new AudioContext();
      const buf = await ctx.decodeAudioData(await mediaFile.arrayBuffer());
      const s = Math.max(0, Math.min(startSec, buf.duration));
      const e = Math.max(s + 0.2, Math.min(endSec, buf.duration));
      setStatusMsg("Encoding WAV audio file...");
      const wav = encodeAudioBufferToWav(buf, s, e);
      await ctx.close();
      setWavBlob(wav);
      setWavUrl(URL.createObjectURL(wav));
      setStatusMsg(`Ready! Extracted ${(e - s).toFixed(1)}s WAV audio (${formatBytes(wav.size)}).`);
    } catch {
      setErr("Browser could not decode an audio track from this file. Ensure it contains standard AAC/MP3/Opus/WAV audio.");
    } finally {
      setBusy(false);
    }
  };

  const recordTrimmedVideo = async () => {
    const v = videoRef.current;
    if (!v || !mediaFile) return;
    if (typeof MediaRecorder === "undefined") {
      setErr("MediaRecorder is not supported in this browser.");
      return;
    }
    setBusy(true);
    setErr("");
    setTrimmedBlob(null);
    setTrimmedUrl("");

    try {
      const targetW =
        aspect === "16:9" ? 1280 : aspect === "9:16" ? 720 : aspect === "1:1" ? 720 : v.videoWidth || 1280;
      const targetH =
        aspect === "16:9" ? 720 : aspect === "9:16" ? 1280 : aspect === "1:1" ? 720 : v.videoHeight || 720;

      const canvas = document.createElement("canvas");
      canvas.width = targetW;
      canvas.height = targetH;
      const ctx = canvas.getContext("2d")!;

      const stream = canvas.captureStream(30);
      const chunks: Blob[] = [];
      const mime = MediaRecorder.isTypeSupported("video/webm;codecs=vp9")
        ? "video/webm;codecs=vp9"
        : "video/webm";
      const rec = new MediaRecorder(stream, { mimeType: mime });
      recorderRef.current = rec;
      rec.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunks.push(ev.data);
      };
      rec.onstop = () => {
        const blob = new Blob(chunks, { type: "video/webm" });
        setTrimmedBlob(blob);
        setTrimmedUrl(URL.createObjectURL(blob));
        setBusy(false);
        setStatusMsg(`Trimmed WebM clip ready (${formatBytes(blob.size)}).`);
      };

      v.currentTime = startSec;
      await new Promise((r) => {
        v.onseeked = () => r(null);
      });

      rec.start();
      setStatusMsg(`Recording trimmed clip (${startSec.toFixed(1)}s → ${endSec.toFixed(1)}s)...`);
      await v.play();

      const drawLoop = () => {
        if (v.paused || v.ended || v.currentTime >= endSec || rec.state !== "recording") {
          v.pause();
          if (rec.state === "recording") rec.stop();
          return;
        }
        const srcR = v.videoWidth / v.videoHeight;
        const dstR = targetW / targetH;
        let sw = v.videoWidth;
        let sh = v.videoHeight;
        if (srcR > dstR) sw = Math.round(sh * dstR);
        else sh = Math.round(sw / dstR);
        const sx = Math.round((v.videoWidth - sw) / 2);
        const sy = Math.round((v.videoHeight - sh) / 2);
        ctx.drawImage(v, sx, sy, sw, sh, 0, 0, targetW, targetH);
        requestAnimationFrame(drawLoop);
      };
      requestAnimationFrame(drawLoop);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Trimming failed.");
      setBusy(false);
    }
  };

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

  const tabs: { id: MediaTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: "audio-extract", label: "Audio Extract & Trim", icon: Music },
    { id: "video-trim", label: "Video Trim & Ratio", icon: Scissors },
    { id: "frame-extract", label: "Frame Extractor", icon: Camera },
    { id: "subtitles", label: "Subtitle Editor", icon: Captions },
  ];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <aside className="lg:col-span-3 glass-panel rounded-2xl p-3 space-y-1.5">
        <p className="px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400">
          Media Operations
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
        <p className="px-3 pt-3 text-[11px] text-slate-500 border-t border-slate-200/70 dark:border-slate-800">
          Runs natively via Web Audio &amp; Canvas MediaRecorder (max 150 MB per clip).
        </p>
      </aside>

      <div className="lg:col-span-9 space-y-5">
        {tab === "subtitles" ? (
          <SubtitleEditorTool />
        ) : (
          <div className="glass-panel rounded-2xl p-6 space-y-5">
            <label className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-300 dark:border-slate-700 p-6 cursor-pointer hover:border-violet-500">
              <Upload className="w-6 h-6 text-violet-600 mb-1" />
              <span className="text-sm font-semibold">
                {mediaFile ? `${mediaFile.name} (${formatBytes(mediaFile.size)})` : "Upload local MP4, WebM, MP3, or WAV file"}
              </span>
              <input type="file" accept="video/*,audio/*" onChange={handleFileSelect} className="hidden" />
            </label>

            {err && (
              <div className="flex items-start gap-2 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 p-3 text-xs text-rose-700 dark:text-rose-200">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" /> <span>{err}</span>
              </div>
            )}

            {mediaUrl && (
              <video
                ref={videoRef}
                src={mediaUrl}
                controls
                onLoadedMetadata={(e) => {
                  const d = e.currentTarget.duration || 0;
                  setDuration(d);
                  setStartSec(0);
                  setEndSec(Math.min(d, 15));
                }}
                className="w-full max-h-80 rounded-xl bg-black"
              />
            )}

            {mediaFile && (tab === "audio-extract" || tab === "video-trim") && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Start Time (sec)</label>
                  <input type="number" min={0} max={duration} step={0.5} value={startSec} onChange={(e) => setStartSec(Number(e.target.value) || 0)} className="input-nexora" />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">End Time (sec · max {duration.toFixed(1)}s)</label>
                  <input type="number" min={0.5} max={duration || 999} step={0.5} value={endSec} onChange={(e) => setEndSec(Number(e.target.value) || 1)} className="input-nexora" />
                </div>
                {tab === "video-trim" && (
                  <div>
                    <label className="block text-xs font-semibold mb-1">Aspect Ratio</label>
                    <select value={aspect} onChange={(e) => setAspect(e.target.value as "original" | "16:9" | "9:16" | "1:1")} className="input-nexora">
                      <option value="original">Original Ratio</option>
                      <option value="16:9">16:9 Landscape (1280×720)</option>
                      <option value="9:16">9:16 Shorts/Reels (720×1280)</option>
                      <option value="1:1">1:1 Square (720×720)</option>
                    </select>
                  </div>
                )}
              </div>
            )}

            <div className="flex flex-wrap gap-2">
              {tab === "audio-extract" && (
                <button type="button" disabled={!mediaFile || busy} onClick={extractAndTrimAudio} className="btn-nexora !text-xs disabled:opacity-50">
                  {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Music className="w-4 h-4" />}
                  Extract &amp; Trim Audio (.WAV)
                </button>
              )}
              {tab === "video-trim" && (
                <>
                  <button type="button" disabled={!mediaFile || busy} onClick={recordTrimmedVideo} className="btn-nexora !text-xs disabled:opacity-50">
                    {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Scissors className="w-4 h-4" />}
                    Trim &amp; Export Clip (.WebM)
                  </button>
                  {busy && (
                    <button
                      type="button"
                      onClick={() => {
                        recorderRef.current?.stop();
                        videoRef.current?.pause();
                      }}
                      className="btn-glass !text-xs"
                    >
                      <Square className="w-3.5 h-3.5" /> Cancel
                    </button>
                  )}
                </>
              )}
              {tab === "frame-extract" && (
                <button type="button" disabled={!mediaFile} onClick={captureFrame} className="btn-nexora !text-xs disabled:opacity-50">
                  <Camera className="w-4 h-4" /> Capture Current Frame (PNG)
                </button>
              )}
            </div>

            {statusMsg && <p className="text-xs font-semibold text-violet-700 dark:text-cyan-300">{statusMsg}</p>}

            {wavUrl && wavBlob && (
              <div className="rounded-xl border border-emerald-200 dark:border-emerald-800 p-4 space-y-3">
                <audio src={wavUrl} controls className="w-full" />
                <button
                  type="button"
                  onClick={() => downloadBlob(wavBlob, `${sanitizeFilename(mediaFile?.name.replace(/\.[^.]+$/, "") || "audio")}-extracted.wav`)}
                  className="btn-nexora !text-xs"
                >
                  <Download className="w-4 h-4" /> Download Extracted WAV
                </button>
              </div>
            )}

            {trimmedUrl && trimmedBlob && (
              <div className="rounded-xl border border-emerald-200 dark:border-emerald-800 p-4 space-y-3">
                <video src={trimmedUrl} controls className="w-full max-h-64 rounded-lg bg-black" />
                <button
                  type="button"
                  onClick={() => downloadBlob(trimmedBlob, `${sanitizeFilename(mediaFile?.name.replace(/\.[^.]+$/, "") || "clip")}-trimmed.webm`)}
                  className="btn-nexora !text-xs"
                >
                  <Download className="w-4 h-4" /> Download Trimmed WebM
                </button>
              </div>
            )}

            {capturedUrl && (
              <img src={capturedUrl} alt="Captured Frame" className="max-h-56 rounded-xl border mx-auto" />
            )}
          </div>
        )}
      </div>
    </div>
  );
}
