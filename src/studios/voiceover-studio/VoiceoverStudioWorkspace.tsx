"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import JSZip from "jszip";
import {
  Mic,
  Volume2,
  Play,
  Pause,
  Square,
  Download,
  Loader2,
  Trash2,
  BookmarkPlus,
  ExternalLink,
  Layers,
  Upload,
  AlertCircle,
  CheckCircle2,
} from "lucide-react";
import { downloadBlob, formatBytes } from "@/utils/cn";

const CUSTOM_GEMINI_VOICE_URL =
  "https://gemini.google.com/share/1f54271761f215a9920a6451f6c0eac2?social_preview=true&skid=9c5f75f9-58dd-4bd8-90c5-92f1e04cdea0";

interface VoiceOption {
  id: string;
  label: string;
  lang: "American English" | "British English" | "Urdu" | "Hindi";
  gender: "Female" | "Male";
  style: string;
}

const NEURAL_VOICES: VoiceOption[] = [
  { id: "en-US-AriaNeural", label: "Aria (Natural Narration)", lang: "American English", gender: "Female", style: "Natural & Clear" },
  { id: "en-US-GuyNeural", label: "Guy (Professional Male)", lang: "American English", gender: "Male", style: "Documentary / News" },
  { id: "en-US-JennyNeural", label: "Jenny (Conversational)", lang: "American English", gender: "Female", style: "Friendly & Warm" },
  { id: "en-US-ChristopherNeural", label: "Christopher (Storyteller)", lang: "American English", gender: "Male", style: "Deep Storytelling" },
  { id: "en-GB-SoniaNeural", label: "Sonia (British Clear)", lang: "British English", gender: "Female", style: "Educational / Studio" },
  { id: "en-GB-RyanNeural", label: "Ryan (British Male)", lang: "British English", gender: "Male", style: "Executive Narration" },
  { id: "ur-PK-UzmaNeural", label: "Uzma (Urdu Female)", lang: "Urdu", gender: "Female", style: "Natural Pakistani Urdu" },
  { id: "ur-PK-AsadNeural", label: "Asad (Urdu Male)", lang: "Urdu", gender: "Male", style: "Clear Pakistani Urdu" },
  { id: "hi-IN-SwaraNeural", label: "Swara (Hindi Female)", lang: "Hindi", gender: "Female", style: "Natural Hindi" },
  { id: "hi-IN-MadhurNeural", label: "Madhur (Hindi Male)", lang: "Hindi", gender: "Male", style: "Clear Hindi" },
];

interface HistoryItem {
  id: string;
  scriptPreview: string;
  voice: string;
  format: string;
  size: string;
  createdAt: string;
}

export function VoiceoverStudioWorkspace() {
  const [mode, setMode] = useState<"single" | "bulk">("single");
  const [script, setScript] = useState(
    "Welcome to Nexora AI Voice Studio. Create studio-quality voiceovers, preview narration instantly, and download ready-to-use MP3 or WAV audio files at zero cost."
  );
  const [language, setLanguage] = useState<VoiceOption["lang"]>("American English");
  const [voiceId, setVoiceId] = useState("en-US-AriaNeural");
  const [ratePct, setRatePct] = useState(0);
  const [pitchHz, setPitchHz] = useState(0);
  const [volume, setVolume] = useState(1);
  const [format, setFormat] = useState<"mp3" | "wav">("mp3");

  // Generated audio state
  const [generating, setGenerating] = useState(false);
  const [audioUrl, setAudioUrl] = useState("");
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [actualExt, setActualExt] = useState<"mp3" | "wav">("mp3");
  const [audioDuration, setAudioDuration] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const waveformCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  // Browser SpeechSynthesis instant preview state
  const [browserSpeaking, setBrowserSpeaking] = useState(false);
  const [browserPaused, setBrowserPaused] = useState(false);

  // Saved scripts & history
  const [savedScripts, setSavedScripts] = useState<string[]>([]);
  const [history, setHistory] = useState<HistoryItem[]>([]);

  // Bulk voiceover state
  const [bulkText, setBulkText] = useState(
    "Scene 1: Stop wasting hours switching between twenty disconnected websites.\nScene 2: Nexora AI brings image editing, PDF tools, and voiceovers into one studio.\nScene 3: Start creating faster today with zero subscription fees."
  );
  const [bulkProgress, setBulkProgress] = useState("");
  const [bulkBusy, setBulkBusy] = useState(false);

  useEffect(() => {
    try {
      setSavedScripts(JSON.parse(localStorage.getItem("nexora_voice_scripts_v3") || "[]"));
      setHistory(JSON.parse(localStorage.getItem("nexora_voice_history_v3") || "[]"));
    } catch {
      // ignore
    }
    return () => {
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  useEffect(() => {
    if (audioRef.current) audioRef.current.volume = volume;
  }, [volume]);

  const langVoices = useMemo(
    () => NEURAL_VOICES.filter((v) => v.lang === language),
    [language]
  );

  const handleLanguageChange = (nextLang: VoiceOption["lang"]) => {
    setLanguage(nextLang);
    const first = NEURAL_VOICES.find((v) => v.lang === nextLang);
    if (first) setVoiceId(first.id);
  };

  const wordCount = script.trim() ? script.trim().split(/\s+/).length : 0;
  const charCount = script.length;
  const estDurationSec = Math.max(1, Math.round((wordCount / (145 * (1 + ratePct / 100))) * 60));

  const drawWaveform = async (blob: Blob) => {
    const canvas = waveformCanvasRef.current;
    if (!canvas) return;
    try {
      const ctxAudio = new AudioContext();
      const audioBuf = await ctxAudio.decodeAudioData(await blob.arrayBuffer());
      setAudioDuration(audioBuf.duration);
      const data = audioBuf.getChannelData(0);
      await ctxAudio.close();

      canvas.width = 720;
      canvas.height = 96;
      const ctx = canvas.getContext("2d")!;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const bars = 90;
      const step = Math.max(1, Math.floor(data.length / bars));
      const barWidth = canvas.width / bars;
      const grad = ctx.createLinearGradient(0, 0, canvas.width, 0);
      grad.addColorStop(0, "#2563EB");
      grad.addColorStop(0.55, "#7C3AED");
      grad.addColorStop(1, "#06B6D4");
      ctx.fillStyle = grad;

      for (let i = 0; i < bars; i++) {
        let peak = 0;
        for (let j = 0; j < step; j++) {
          const val = Math.abs(data[i * step + j] || 0);
          if (val > peak) peak = val;
        }
        const h = Math.max(6, peak * canvas.height * 0.9);
        const y = (canvas.height - h) / 2;
        ctx.fillRect(i * barWidth + 2, y, Math.max(2, barWidth - 4), h);
      }
    } catch {
      // Waveform is optional visual enhancement
    }
  };

  const generateVoiceover = async () => {
    if (!script.trim()) {
      setError("Please enter a narration script first.");
      return;
    }
    setGenerating(true);
    setError("");
    setSuccessMsg("");
    try {
      const res = await fetch("/api/voiceover/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: script.trim(),
          voice: voiceId,
          ratePct,
          pitchHz,
          format,
        }),
      });
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        throw new Error(d.error || "Voiceover generation failed.");
      }
      const extHeader = (res.headers.get("X-Audio-Format") === "wav" ? "wav" : "mp3") as "mp3" | "wav";
      const blob = await res.blob();
      if (audioUrl) URL.revokeObjectURL(audioUrl);
      const url = URL.createObjectURL(blob);
      setAudioBlob(blob);
      setAudioUrl(url);
      setActualExt(extHeader);
      setSuccessMsg(`Generated ${extHeader.toUpperCase()} audio (${formatBytes(blob.size)})!`);
      drawWaveform(blob);

      const entry: HistoryItem = {
        id: `v-${Date.now()}`,
        scriptPreview: script.trim().slice(0, 64),
        voice: voiceId,
        format: extHeader.toUpperCase(),
        size: formatBytes(blob.size),
        createdAt: new Date().toLocaleTimeString(),
      };
      const nextHist = [entry, ...history].slice(0, 12);
      setHistory(nextHist);
      localStorage.setItem("nexora_voice_history_v3", JSON.stringify(nextHist));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Voiceover generation failed.");
    } finally {
      setGenerating(false);
    }
  };

  // Instant Browser SpeechSynthesis Preview
  const playBrowserPreview = () => {
    if (typeof window === "undefined" || !("speechSynthesis" in window) || !script.trim()) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(script);
    u.rate = Math.max(0.5, Math.min(2, 1 + ratePct / 100));
    u.pitch = Math.max(0.5, Math.min(2, 1 + pitchHz / 30));
    u.volume = volume;
    u.onstart = () => {
      setBrowserSpeaking(true);
      setBrowserPaused(false);
    };
    u.onend = () => {
      setBrowserSpeaking(false);
      setBrowserPaused(false);
    };
    window.speechSynthesis.speak(u);
  };

  const runBulkGeneration = async () => {
    const lines = bulkText.split(/\r?\n/).map((l) => l.trim()).filter(Boolean).slice(0, 20);
    if (lines.length === 0) return;
    setBulkBusy(true);
    setError("");
    try {
      const zip = new JSZip();
      for (let i = 0; i < lines.length; i++) {
        setBulkProgress(`Generating voiceover ${i + 1} of ${lines.length}...`);
        const res = await fetch("/api/voiceover/generate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text: lines[i], voice: voiceId, ratePct, pitchHz, format }),
        });
        if (!res.ok) throw new Error(`Failed on line ${i + 1}`);
        const ext = res.headers.get("X-Audio-Format") || format;
        zip.file(`scene-${String(i + 1).padStart(2, "0")}.${ext}`, await res.blob());
      }
      setBulkProgress("Packaging ZIP archive...");
      const zipBlob = await zip.generateAsync({ type: "blob" });
      downloadBlob(zipBlob, `nexora-bulk-voiceovers-${lines.length}.zip`);
      setBulkProgress(`Completed! Downloaded ${lines.length} voiceover files in ZIP (${formatBytes(zipBlob.size)}).`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Bulk generation failed.");
    } finally {
      setBulkBusy(false);
    }
  };

  return (
    <div className="w-full space-y-6">
      {/* Mode Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-xl bg-white/80 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 p-1">
          <button
            type="button"
            onClick={() => setMode("single")}
            className={`flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-bold transition ${
              mode === "single" ? "bg-nexora-gradient text-white shadow" : "text-slate-600 dark:text-slate-300"
            }`}
          >
            <Mic className="w-3.5 h-3.5" /> Single Voiceover
          </button>
          <button
            type="button"
            onClick={() => setMode("bulk")}
            className={`flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-bold transition ${
              mode === "bulk" ? "bg-nexora-gradient text-white shadow" : "text-slate-600 dark:text-slate-300"
            }`}
          >
            <Layers className="w-3.5 h-3.5" /> Bulk Voiceover (ZIP)
          </button>
        </div>

        <div className="flex flex-wrap gap-2">
          <a href={CUSTOM_GEMINI_VOICE_URL} target="_blank" rel="noopener noreferrer" className="btn-glass !text-xs">
            Custom Gemini Voiceover <ExternalLink className="w-3.5 h-3.5 text-violet-600" />
          </a>
          <a href="https://elevenlabs.io/" target="_blank" rel="noopener noreferrer" className="btn-glass !text-xs">
            ElevenLabs <ExternalLink className="w-3.5 h-3.5 text-slate-400" />
          </a>
        </div>
      </div>

      {/* Shared Voice Settings */}
      <div className="glass-panel rounded-2xl p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        <div>
          <label className="block text-xs font-semibold mb-1">Language</label>
          <select
            value={language}
            onChange={(e) => handleLanguageChange(e.target.value as VoiceOption["lang"])}
            className="input-nexora"
          >
            <option value="American English">American English</option>
            <option value="British English">British English</option>
            <option value="Urdu">Urdu (Pakistan)</option>
            <option value="Hindi">Hindi</option>
          </select>
        </div>
        <div className="lg:col-span-2">
          <label className="block text-xs font-semibold mb-1">Neural Voice</label>
          <select value={voiceId} onChange={(e) => setVoiceId(e.target.value)} className="input-nexora">
            {langVoices.map((v) => (
              <option key={v.id} value={v.id}>
                {v.label} · {v.gender} ({v.style})
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs font-semibold mb-1">Speed ({ratePct >= 0 ? `+${ratePct}%` : `${ratePct}%`})</label>
          <input type="range" min={-40} max={50} step={5} value={ratePct} onChange={(e) => setRatePct(Number(e.target.value))} className="w-full accent-violet-600 mt-2" />
        </div>
        <div>
          <label className="block text-xs font-semibold mb-1">Output Format</label>
          <select value={format} onChange={(e) => setFormat(e.target.value as "mp3" | "wav")} className="input-nexora">
            <option value="mp3">MP3 Audio</option>
            <option value="wav">WAV (Uncompressed)</option>
          </select>
        </div>
      </div>

      {error && (
        <div role="alert" className="flex items-start gap-2 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 p-3.5 text-xs text-rose-700 dark:text-rose-200">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" /> <span>{error}</span>
        </div>
      )}

      {mode === "single" ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Script Editor */}
          <div className="lg:col-span-8 glass-panel rounded-2xl p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <label htmlFor="voice-script" className="font-bold text-slate-900 dark:text-white">
                Narration Script
              </label>
              <span className="text-slate-500">
                {wordCount} words · {charCount}/5000 chars · ~{estDurationSec}s
              </span>
            </div>
            <textarea
              id="voice-script"
              rows={7}
              value={script}
              onChange={(e) => setScript(e.target.value)}
              placeholder="Write or paste your narration script here (English, Urdu, or Hindi)..."
              className="input-nexora text-sm leading-relaxed"
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <label>
                Pitch Shift ({pitchHz >= 0 ? `+${pitchHz}Hz` : `${pitchHz}Hz`})
                <input type="range" min={-15} max={15} step={1} value={pitchHz} onChange={(e) => setPitchHz(Number(e.target.value))} className="w-full accent-violet-600" />
              </label>
              <label>
                Playback Volume ({Math.round(volume * 100)}%)
                <input type="range" min={0.1} max={1} step={0.1} value={volume} onChange={(e) => setVolume(Number(e.target.value))} className="w-full accent-violet-600" />
              </label>
            </div>

            <div className="flex flex-wrap gap-2 pt-2">
              <button
                type="button"
                disabled={generating || !script.trim()}
                onClick={generateVoiceover}
                className="btn-nexora disabled:opacity-50"
              >
                {generating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Mic className="w-4 h-4" />}
                {generating ? "Generating Audio..." : `Generate ${format.toUpperCase()} Voiceover`}
              </button>

              <button type="button" onClick={playBrowserPreview} className="btn-glass !text-xs">
                <Volume2 className="w-4 h-4 text-violet-600" /> Instant Browser Preview
              </button>

              {browserSpeaking && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      if (browserPaused) {
                        window.speechSynthesis.resume();
                        setBrowserPaused(false);
                      } else {
                        window.speechSynthesis.pause();
                        setBrowserPaused(true);
                      }
                    }}
                    className="btn-glass !text-xs"
                  >
                    {browserPaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
                    {browserPaused ? "Resume" : "Pause"}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      window.speechSynthesis.cancel();
                      setBrowserSpeaking(false);
                      setBrowserPaused(false);
                    }}
                    className="btn-glass !text-xs"
                  >
                    <Square className="w-3.5 h-3.5" /> Stop
                  </button>
                </>
              )}

              <button
                type="button"
                onClick={() => {
                  if (!script.trim()) return;
                  const next = [script.trim(), ...savedScripts.filter((s) => s !== script.trim())].slice(0, 10);
                  setSavedScripts(next);
                  localStorage.setItem("nexora_voice_scripts_v3", JSON.stringify(next));
                }}
                className="btn-glass !text-xs"
              >
                <BookmarkPlus className="w-4 h-4" /> Save Script
              </button>

              <button type="button" onClick={() => setScript("")} className="btn-glass !text-xs ml-auto">
                <Trash2 className="w-3.5 h-3.5" /> Clear
              </button>
            </div>

            {successMsg && (
              <p className="text-xs font-semibold text-emerald-600 flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4" /> {successMsg}
              </p>
            )}

            {/* Generated Audio Player + Real Waveform */}
            {audioUrl && audioBlob && (
              <div className="rounded-2xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50/40 dark:bg-slate-900 p-4 space-y-3">
                <div className="flex items-center justify-between text-xs font-bold text-emerald-700 dark:text-emerald-300">
                  <span>Studio Audio Output Ready ({actualExt.toUpperCase()})</span>
                  <span>
                    {audioDuration ? `${audioDuration.toFixed(1)}s · ` : ""}
                    {formatBytes(audioBlob.size)}
                  </span>
                </div>
                <canvas ref={waveformCanvasRef} className="w-full h-16 rounded-xl bg-white/80 dark:bg-slate-950 border border-slate-200 dark:border-slate-800" />
                <audio ref={audioRef} src={audioUrl} controls className="w-full" />
                <button
                  type="button"
                  onClick={() => downloadBlob(audioBlob, `nexora-voiceover-${Date.now()}.${actualExt}`)}
                  className="btn-nexora !text-xs"
                >
                  <Download className="w-4 h-4" /> Download {actualExt.toUpperCase()} Audio
                </button>
              </div>
            )}
          </div>

          {/* Saved Scripts & Recent History */}
          <div className="lg:col-span-4 space-y-4">
            <div className="glass-panel rounded-2xl p-5 space-y-3">
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">Saved Scripts ({savedScripts.length})</h2>
              {savedScripts.length === 0 ? (
                <p className="text-xs text-slate-500">Click &ldquo;Save Script&rdquo; to keep reusable narrations locally.</p>
              ) : (
                <div className="space-y-2 max-h-48 overflow-y-auto">
                  {savedScripts.map((s, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setScript(s)}
                      className="w-full text-left rounded-xl border border-slate-200 dark:border-slate-700 p-2.5 text-xs hover:border-violet-400 line-clamp-2"
                    >
                      {s}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="glass-panel rounded-2xl p-5 space-y-3">
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">Recent Generations ({history.length})</h2>
              {history.length === 0 ? (
                <p className="text-xs text-slate-500">Your local generation log appears here.</p>
              ) : (
                <div className="space-y-2 max-h-56 overflow-y-auto text-xs">
                  {history.map((h) => (
                    <div key={h.id} className="rounded-xl border border-slate-200 dark:border-slate-700 p-2.5">
                      <p className="font-semibold truncate">{h.scriptPreview}</p>
                      <p className="text-[11px] text-slate-500">
                        {h.voice} · {h.format} · {h.size} · {h.createdAt}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      ) : (
        /* BULK VOICEOVER MODE */
        <div className="glass-panel rounded-2xl p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">Bulk Voiceover Batch Generator (ZIP)</h2>
              <p className="text-xs text-slate-500">Enter one script per line (up to 20 scenes) or import a TXT/CSV file.</p>
            </div>
            <label className="btn-glass !text-xs cursor-pointer">
              <Upload className="w-3.5 h-3.5" /> Import TXT / CSV
              <input type="file" accept=".txt,.csv" className="hidden" onChange={(e) => e.target.files?.[0]?.text().then(setBulkText)} />
            </label>
          </div>
          <textarea rows={7} value={bulkText} onChange={(e) => setBulkText(e.target.value)} className="input-nexora text-xs" />
          <button type="button" disabled={bulkBusy} onClick={runBulkGeneration} className="btn-nexora disabled:opacity-50">
            {bulkBusy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
            {bulkBusy ? "Generating Batch..." : `Generate All & Download ZIP (${format.toUpperCase()})`}
          </button>
          {bulkProgress && <p className="text-xs font-semibold text-violet-700 dark:text-cyan-300">{bulkProgress}</p>}
        </div>
      )}
    </div>
  );
}
