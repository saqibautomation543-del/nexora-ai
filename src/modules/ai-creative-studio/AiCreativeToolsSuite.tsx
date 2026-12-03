"use client";

import React, { useEffect, useState } from "react";
import { Copy, Check, ExternalLink, Volume2, Square, BookmarkPlus, Download } from "lucide-react";
import { GlassCard } from "@/components/glass-cards/GlassCard";
import { downloadText } from "@/utils/cn";
import { workspaceStorage } from "@/storage/workspace";

const CUSTOM_GEMINI_IMAGE_URL =
  "https://gemini.google.com/share/c4d0adb5187bde6ae09ad7848fc726bb?social_preview=true&skid=934fb49c-4706-4c0e-ac2d-2999128cc71c";
const CUSTOM_GEMINI_VOICE_URL =
  "https://gemini.google.com/share/1f54271761f215a9920a6451f6c0eac2?social_preview=true&skid=9c5f75f9-58dd-4bd8-90c5-92f1e04cdea0";

// 1. AI IMAGE PROMPT STUDIO & CUSTOM GEMINI LAUNCHER
export function AiImageGeneratorTool() {
  const [subject, setSubject] = useState("Futuristic glassmorphism workspace floating above soft lavender clouds");
  const [style, setStyle] = useState("Photorealistic 3D SaaS Render");
  const [lighting, setLighting] = useState("Soft studio rim lighting with electric cyan and violet reflections");
  const [ratio, setRatio] = useState("16:9");
  const [negative, setNegative] = useState("blurry, low quality, distorted text, watermark");
  const [copied, setCopied] = useState(false);
  const [savedMsg, setSavedMsg] = useState("");

  const assembled = `${subject}, in the style of ${style}, ${lighting}, ultra-clean composition, sharp focus, aspect ratio ${ratio}. Avoid: ${negative}.`;

  return (
    <GlassCard className="space-y-5">
      <div className="rounded-xl bg-violet-50/80 dark:bg-violet-950/40 border border-violet-200 dark:border-violet-800 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <p className="text-xs font-bold text-violet-700 dark:text-cyan-300">
            Owner Custom Integration Connected
          </p>
          <p className="text-xs text-slate-600 dark:text-slate-300">
            Craft your prompt below, copy it in one click, and launch Saqib Khan&apos;s custom Gemini Image Generator.
          </p>
        </div>
        <a
          href={CUSTOM_GEMINI_IMAGE_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="btn-nexora !text-xs shrink-0"
        >
          Open Custom Gemini Image Tool
          <ExternalLink className="w-3.5 h-3.5" />
        </a>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="sm:col-span-2">
          <label className="block text-xs font-semibold mb-1">Main Subject / Scene</label>
          <textarea rows={2} value={subject} onChange={(e) => setSubject(e.target.value)} className="input-nexora" />
        </div>
        <div>
          <label className="block text-xs font-semibold mb-1">Visual Style</label>
          <select value={style} onChange={(e) => setStyle(e.target.value)} className="input-nexora">
            <option>Photorealistic 3D SaaS Render</option>
            <option>Cinematic Editorial Photography</option>
            <option>Minimalist Flat Vector Illustration</option>
            <option>YouTube Thumbnail High-Contrast Pop</option>
            <option>Product Studio Commercial Shot</option>
          </select>
        </div>
        <div>
          <label className="block text-xs font-semibold mb-1">Aspect Ratio</label>
          <select value={ratio} onChange={(e) => setRatio(e.target.value)} className="input-nexora">
            <option>16:9</option><option>1:1</option><option>9:16</option><option>4:5</option><option>3:2</option>
          </select>
        </div>
        <div>
          <label className="block text-xs font-semibold mb-1">Lighting &amp; Mood</label>
          <input value={lighting} onChange={(e) => setLighting(e.target.value)} className="input-nexora" />
        </div>
        <div>
          <label className="block text-xs font-semibold mb-1">Negative Constraints (Avoid)</label>
          <input value={negative} onChange={(e) => setNegative(e.target.value)} className="input-nexora" />
        </div>
      </div>

      <div className="rounded-xl bg-slate-950 text-cyan-100 p-4 text-xs leading-relaxed font-mono">
        {assembled}
      </div>

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => {
            navigator.clipboard.writeText(assembled);
            setCopied(true);
            setTimeout(() => setCopied(false), 1600);
          }}
          className="btn-nexora !text-xs"
        >
          {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
          {copied ? "Copied Prompt!" : "Copy Prompt"}
        </button>
        <button
          type="button"
          onClick={() => {
            workspaceStorage.savePrompt({ title: subject.slice(0, 48), prompt: assembled, category: "AI Image" });
            setSavedMsg("Saved to your local Nexora Prompt Library!");
          }}
          className="btn-glass !text-xs"
        >
          <BookmarkPlus className="w-4 h-4" /> Save to Prompt Library
        </button>
        <a href="https://labs.google/fx/" target="_blank" rel="noopener noreferrer" className="btn-glass !text-xs">
          Google ImageFX <ExternalLink className="w-3.5 h-3.5" />
        </a>
        <a href="https://ideogram.ai/" target="_blank" rel="noopener noreferrer" className="btn-glass !text-xs">
          Ideogram <ExternalLink className="w-3.5 h-3.5" />
        </a>
      </div>
      {savedMsg && <p className="text-xs font-semibold text-emerald-600">{savedMsg}</p>}
    </GlassCard>
  );
}

// 2. BULK IMAGE PROMPT BATCH BUILDER
export function BulkImageGeneratorTool() {
  const [scenes, setScenes] = useState(
    "A freelancer working on a sunlit laptop in a modern cafe\nA glowing 3D PDF document merging into a clean crystal cube\nA content creator filming a YouTube studio setup with purple rim light"
  );
  const [styleSuffix, setStyleSuffix] = useState("clean editorial 3D lighting, ultra-sharp, 9:16 vertical");

  const lines = scenes.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const batch = lines.map((l, idx) => ({ id: idx + 1, prompt: `${l}, ${styleSuffix}` }));

  return (
    <GlassCard className="space-y-4">
      <div>
        <label className="block text-xs font-semibold mb-1">Enter One Scene / Subject Per Line</label>
        <textarea rows={5} value={scenes} onChange={(e) => setScenes(e.target.value)} className="input-nexora" />
      </div>
      <div>
        <label className="block text-xs font-semibold mb-1">Shared Art Direction Suffix</label>
        <input value={styleSuffix} onChange={(e) => setStyleSuffix(e.target.value)} className="input-nexora" />
      </div>

      <div className="space-y-2">
        {batch.map((b) => (
          <div key={b.id} className="rounded-xl border border-slate-200 dark:border-slate-700 p-3 text-xs bg-white/70 dark:bg-slate-900">
            <strong>#{b.id}:</strong> {b.prompt}
          </div>
        ))}
      </div>

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => navigator.clipboard.writeText(batch.map((b) => `${b.id}. ${b.prompt}`).join("\n"))}
          className="btn-nexora !text-xs"
        >
          <Copy className="w-4 h-4" /> Copy All {batch.length} Prompts
        </button>
        <button
          type="button"
          onClick={() =>
            downloadText(
              "Scene,Prompt\n" + batch.map((b) => `${b.id},"${b.prompt.replace(/"/g, '""')}"`).join("\n"),
              "nexora-prompt-batch.csv",
              "text/csv"
            )
          }
          className="btn-glass !text-xs"
        >
          <Download className="w-4 h-4" /> Export CSV
        </button>
        <a href={CUSTOM_GEMINI_IMAGE_URL} target="_blank" rel="noopener noreferrer" className="btn-glass !text-xs">
          Open Custom Gemini Tool <ExternalLink className="w-3.5 h-3.5" />
        </a>
      </div>
    </GlassCard>
  );
}

// 3. AI VOICEOVER STUDIO (NATIVE WEB SPEECH + CUSTOM GEMINI VOICEOVER LAUNCHER)
export function AiVoiceoverTool() {
  const [script, setScript] = useState(
    "Welcome to Nexora AI. Create extraordinary content, automate repetitive tasks, and grow your digital productivity from one unified workspace."
  );
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [selectedVoice, setSelectedVoice] = useState("");
  const [rate, setRate] = useState(1);
  const [pitch, setPitch] = useState(1);
  const [speaking, setSpeaking] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    const loadVoices = () => {
      const list = window.speechSynthesis.getVoices();
      setVoices(list);
      if (list.length > 0 && !selectedVoice) setSelectedVoice(list[0].name);
    };
    loadVoices();
    window.speechSynthesis.onvoiceschanged = loadVoices;
    return () => {
      window.speechSynthesis.cancel();
    };
  }, [selectedVoice]);

  const speak = () => {
    if (!("speechSynthesis" in window) || !script.trim()) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(script);
    const match = voices.find((v) => v.name === selectedVoice);
    if (match) utter.voice = match;
    utter.rate = rate;
    utter.pitch = pitch;
    utter.onstart = () => setSpeaking(true);
    utter.onend = () => setSpeaking(false);
    utter.onerror = () => setSpeaking(false);
    window.speechSynthesis.speak(utter);
  };

  const stop = () => {
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    setSpeaking(false);
  };

  const wordCount = script.trim() ? script.trim().split(/\s+/).length : 0;
  const estSeconds = Math.round((wordCount / (140 * rate)) * 60);

  return (
    <GlassCard className="space-y-5">
      <div className="rounded-xl bg-cyan-50/80 dark:bg-cyan-950/30 border border-cyan-200 dark:border-cyan-800 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <p className="text-xs font-bold text-cyan-800 dark:text-cyan-300">
            Custom Gemini Voiceover Tool Connected
          </p>
          <p className="text-xs text-slate-600 dark:text-slate-300">
            Preview pacing live using your browser&apos;s native speech engine, or launch Saqib Khan&apos;s Custom Gemini Voiceover Tool.
          </p>
        </div>
        <a
          href={CUSTOM_GEMINI_VOICE_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="btn-nexora !text-xs shrink-0"
        >
          Open Custom Gemini Voiceover
          <ExternalLink className="w-3.5 h-3.5" />
        </a>
      </div>

      <div>
        <div className="flex justify-between text-xs mb-1">
          <label className="font-semibold">Narration Script</label>
          <span className="text-slate-500">{wordCount} words · Est. duration ~{estSeconds}s</span>
        </div>
        <textarea rows={5} value={script} onChange={(e) => setScript(e.target.value)} className="input-nexora" />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div>
          <label className="block text-xs font-semibold mb-1">Browser System Voice</label>
          <select value={selectedVoice} onChange={(e) => setSelectedVoice(e.target.value)} className="input-nexora">
            {voices.length === 0 && <option>Default System Voice</option>}
            {voices.map((v) => (
              <option key={v.name} value={v.name}>
                {v.name} ({v.lang})
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs font-semibold mb-1">Speed: {rate}x</label>
          <input type="range" min={0.6} max={1.6} step={0.1} value={rate} onChange={(e) => setRate(Number(e.target.value))} className="w-full accent-violet-600 mt-2" />
        </div>
        <div>
          <label className="block text-xs font-semibold mb-1">Pitch: {pitch}</label>
          <input type="range" min={0.6} max={1.5} step={0.1} value={pitch} onChange={(e) => setPitch(Number(e.target.value))} className="w-full accent-violet-600 mt-2" />
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={speak} className="btn-nexora !text-xs">
          <Volume2 className="w-4 h-4" /> {speaking ? "Speaking..." : "Play Native Voice Preview"}
        </button>
        {speaking && (
          <button type="button" onClick={stop} className="btn-glass !text-xs">
            <Square className="w-4 h-4" /> Stop
          </button>
        )}
        <button
          type="button"
          onClick={() => {
            navigator.clipboard.writeText(script);
            setCopied(true);
            setTimeout(() => setCopied(false), 1500);
          }}
          className="btn-glass !text-xs"
        >
          {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
          {copied ? "Copied Script" : "Copy Script"}
        </button>
      </div>
    </GlassCard>
  );
}

// 4. PROMPT ENHANCER & NEGATIVE PROMPT BUILDER
export function PromptEnhancerTool() {
  const [goal, setGoal] = useState("Write a landing page hero section for an AI productivity platform");
  const [category, setCategory] = useState("Marketing & Copywriting");
  const [tone, setTone] = useState("Clear, confident, and practical");
  const [format, setFormat] = useState("Structured bullet points with 3 variations");
  const [copied, setCopied] = useState(false);

  const enhanced = `Role: Act as a senior specialist in ${category}.
Objective: ${goal}.
Tone & Style: ${tone}.
Constraints:
- Be concise, accurate, and practical.
- Avoid fluff, generic clichés, or fabricated statistics.
- Highlight clear user benefits.
Output Format: ${format}.`;

  return (
    <GlassCard className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="sm:col-span-3">
          <label className="block text-xs font-semibold mb-1">Your Rough Idea / Task</label>
          <textarea rows={2} value={goal} onChange={(e) => setGoal(e.target.value)} className="input-nexora" />
        </div>
        <div>
          <label className="block text-xs font-semibold mb-1">Domain</label>
          <select value={category} onChange={(e) => setCategory(e.target.value)} className="input-nexora">
            <option>Marketing & Copywriting</option>
            <option>Software Engineering</option>
            <option>YouTube & Short-Form Scripting</option>
            <option>Academic Research & Study</option>
            <option>Freelance Client Communication</option>
          </select>
        </div>
        <div><label className="block text-xs font-semibold mb-1">Tone</label><input value={tone} onChange={(e) => setTone(e.target.value)} className="input-nexora" /></div>
        <div><label className="block text-xs font-semibold mb-1">Output Format</label><input value={format} onChange={(e) => setFormat(e.target.value)} className="input-nexora" /></div>
      </div>

      <pre className="whitespace-pre-wrap rounded-xl bg-slate-950 text-cyan-100 p-4 text-xs font-mono">
        {enhanced}
      </pre>

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => {
            navigator.clipboard.writeText(enhanced);
            setCopied(true);
            setTimeout(() => setCopied(false), 1500);
          }}
          className="btn-nexora !text-xs"
        >
          {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
          {copied ? "Copied!" : "Copy Enhanced Prompt"}
        </button>
        <a href="https://gemini.google.com/" target="_blank" rel="noopener noreferrer" className="btn-glass !text-xs">
          Open Gemini <ExternalLink className="w-3.5 h-3.5" />
        </a>
        <a href="https://chatgpt.com/" target="_blank" rel="noopener noreferrer" className="btn-glass !text-xs">
          Open ChatGPT <ExternalLink className="w-3.5 h-3.5" />
        </a>
      </div>
    </GlassCard>
  );
}
