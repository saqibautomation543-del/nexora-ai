"use client";

import React, { useEffect, useState } from "react";
import {
  ImagePlus,
  Layers,
  Mic,
  Compass,
  Copy,
  Check,
  ExternalLink,
  Volume2,
  Square,
  Download,
  BookmarkPlus,
  Upload,
} from "lucide-react";
import { integrationsConfig } from "@/config/integrations.config";
import { downloadText } from "@/utils/cn";
import { workspaceStorage } from "@/storage/workspace";

type AiTab = "image" | "bulk" | "voiceover" | "hub";

const CUSTOM_GEMINI_IMAGE =
  "https://gemini.google.com/share/c4d0adb5187bde6ae09ad7848fc726bb?social_preview=true&skid=934fb49c-4706-4c0e-ac2d-2999128cc71c";
const CUSTOM_GEMINI_VOICE =
  "https://gemini.google.com/share/1f54271761f215a9920a6451f6c0eac2?social_preview=true&skid=9c5f75f9-58dd-4bd8-90c5-92f1e04cdea0";

export function AiCreativeStudioWorkspace({ initialTab = "image" }: { initialTab?: AiTab }) {
  const [tab, setTab] = useState<AiTab>(initialTab);

  // Tab A: Image Prompt Workspace
  const [subject, setSubject] = useState("Minimalist 3D glass studio desk with soft lavender and electric cyan lighting");
  const [style, setStyle] = useState("Photorealistic 3D SaaS Render");
  const [ratio, setRatio] = useState("16:9");
  const [refImgUrl, setRefImgUrl] = useState("");
  const [copiedId, setCopiedId] = useState("");
  const [savedNotice, setSavedNotice] = useState("");

  // Tab B: Bulk Prompt Workspace
  const [projectName, setProjectName] = useState("YouTube Shorts Visual Batch");
  const [bulkInput, setBulkInput] = useState(
    "A designer editing a thumbnail on an ultrawide glass monitor\nA clean 3D crystal folder organizing PDF pages\nA creator recording a podcast with purple rim light"
  );
  const [bulkStyle, setBulkStyle] = useState("ultra-clean editorial 3D lighting, crisp detail, 9:16 vertical");

  // Tab C: Voiceover Workspace
  const [script, setScript] = useState(
    "Welcome to Nexora AI. Create, edit, analyze, and automate your digital work with powerful tools that actually work."
  );
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [voiceName, setVoiceName] = useState("");
  const [rate, setRate] = useState(1);
  const [pitch, setPitch] = useState(1);
  const [speaking, setSpeaking] = useState(false);

  // Tab D: Hub Filter
  const [hubCat, setHubCat] = useState("All");

  useEffect(() => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    const sync = () => {
      const v = window.speechSynthesis.getVoices();
      setVoices(v);
      if (v.length > 0 && !voiceName) setVoiceName(v[0].name);
    };
    sync();
    window.speechSynthesis.onvoiceschanged = sync;
    return () => window.speechSynthesis.cancel();
  }, [voiceName]);

  useEffect(() => {
    return () => {
      if (refImgUrl) URL.revokeObjectURL(refImgUrl);
    };
  }, [refImgUrl]);

  const copyText = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(""), 1600);
  };

  const assembledPrompt = `${subject}, in the style of ${style}, balanced studio lighting, sharp detail, clean composition, aspect ratio ${ratio}.`;

  const bulkLines = bulkInput
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean)
    .map((line, i) => ({ id: i + 1, text: `${line}, ${bulkStyle}` }));

  const scriptWords = script.trim() ? script.trim().split(/\s+/).length : 0;
  const estSeconds = Math.round((scriptWords / (140 * rate)) * 60);

  const playVoice = () => {
    if (!("speechSynthesis" in window) || !script.trim()) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(script);
    const match = voices.find((v) => v.name === voiceName);
    if (match) u.voice = match;
    u.rate = rate;
    u.pitch = pitch;
    u.onstart = () => setSpeaking(true);
    u.onend = () => setSpeaking(false);
    u.onerror = () => setSpeaking(false);
    window.speechSynthesis.speak(u);
  };

  const navItems: { id: AiTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: "image", label: "AI Image Workspace", icon: ImagePlus },
    { id: "bulk", label: "Bulk Prompt Batch", icon: Layers },
    { id: "voiceover", label: "Voiceover Studio", icon: Mic },
    { id: "hub", label: "Official AI Hub", icon: Compass },
  ];

  const curatedHub = integrationsConfig.filter(
    (i) => i.enabled && (hubCat === "All" || i.category === hubCat)
  );

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <aside className="lg:col-span-3 glass-panel rounded-2xl p-3 space-y-1.5">
        <p className="px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400">
          AI Creative Workflows
        </p>
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`w-full flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition ${
                tab === item.id
                  ? "bg-nexora-gradient text-white shadow-md"
                  : "text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </aside>

      <div className="lg:col-span-9 space-y-5">
        {/* TAB A: AI IMAGE WORKSPACE */}
        {tab === "image" && (
          <div className="glass-panel rounded-2xl p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl bg-violet-50/80 dark:bg-violet-950/40 border border-violet-200/80 dark:border-violet-800 p-4">
              <div>
                <span className="text-[11px] font-bold text-violet-700 dark:text-cyan-300">
                  Custom External Integration · Connected
                </span>
                <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                  Craft your structured prompt locally, then open Saqib Khan&apos;s custom Gemini Image Generator.
                </p>
              </div>
              <a href={CUSTOM_GEMINI_IMAGE} target="_blank" rel="noopener noreferrer" className="btn-nexora !text-xs shrink-0">
                Launch Custom Gemini Images <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold mb-1">Scene / Visual Prompt</label>
                <textarea rows={3} value={subject} onChange={(e) => setSubject(e.target.value)} className="input-nexora" />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Style Preset</label>
                <select value={style} onChange={(e) => setStyle(e.target.value)} className="input-nexora">
                  <option>Photorealistic 3D SaaS Render</option>
                  <option>Cinematic Editorial Photography</option>
                  <option>High-Contrast YouTube Thumbnail</option>
                  <option>Minimalist Vector Illustration</option>
                  <option>Commercial Product Studio</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Aspect Ratio</label>
                <select value={ratio} onChange={(e) => setRatio(e.target.value)} className="input-nexora">
                  <option>16:9</option><option>1:1</option><option>9:16</option><option>4:5</option>
                </select>
              </div>
            </div>

            {/* Optional Reference Image Prep */}
            <div className="flex flex-wrap items-center gap-3">
              <label className="btn-glass !text-xs cursor-pointer">
                <Upload className="w-3.5 h-3.5" /> Attach Local Reference Preview
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) setRefImgUrl(URL.createObjectURL(f));
                  }}
                />
              </label>
              {refImgUrl && (
                <img src={refImgUrl} alt="Reference" className="h-14 w-14 rounded-lg object-cover border border-slate-200" />
              )}
            </div>

            <div className="rounded-xl bg-slate-950 text-cyan-100 p-4 text-xs font-mono leading-relaxed">
              {assembledPrompt}
            </div>

            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => copyText(assembledPrompt, "img")} className="btn-nexora !text-xs">
                {copiedId === "img" ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                {copiedId === "img" ? "Copied!" : "Copy Enhanced Prompt"}
              </button>
              <button
                type="button"
                onClick={() => {
                  workspaceStorage.savePrompt({ title: subject.slice(0, 48), prompt: assembledPrompt, category: "AI Image" });
                  setSavedNotice("Saved to your local Workspace!");
                }}
                className="btn-glass !text-xs"
              >
                <BookmarkPlus className="w-4 h-4" /> Save Prompt Locally
              </button>
              <a href="https://labs.google/fx/" target="_blank" rel="noopener noreferrer" className="btn-glass !text-xs">
                Google ImageFX <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
            {savedNotice && <p className="text-xs font-semibold text-emerald-600">{savedNotice}</p>}
          </div>
        )}

        {/* TAB B: BULK PROMPT WORKSPACE */}
        {tab === "bulk" && (
          <div className="glass-panel rounded-2xl p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-white">Bulk Prompt Preparation &amp; External Launch</h2>
                <p className="text-xs text-slate-500">Prepare structured multi-scene prompts, export CSV/TXT, and open your connected Gemini workspace.</p>
              </div>
              <label className="btn-glass !text-xs cursor-pointer">
                <Upload className="w-3.5 h-3.5" /> Import CSV / TXT
                <input type="file" accept=".csv,.txt" className="hidden" onChange={(e) => e.target.files?.[0]?.text().then(setBulkInput)} />
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div><label className="block text-xs font-semibold mb-1">Project Name</label><input value={projectName} onChange={(e) => setProjectName(e.target.value)} className="input-nexora" /></div>
              <div><label className="block text-xs font-semibold mb-1">Shared Style Directive</label><input value={bulkStyle} onChange={(e) => setBulkStyle(e.target.value)} className="input-nexora" /></div>
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">Prompts (One per line)</label>
              <textarea rows={5} value={bulkInput} onChange={(e) => setBulkInput(e.target.value)} className="input-nexora" />
            </div>

            <div className="space-y-2 max-h-56 overflow-y-auto">
              {bulkLines.map((item) => (
                <div key={item.id} className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white/80 dark:bg-slate-900 px-3 py-2 text-xs">
                  <span><strong>#{item.id}</strong> {item.text}</span>
                  <button type="button" onClick={() => copyText(item.text, `b-${item.id}`)} className="text-violet-600 font-semibold shrink-0">
                    {copiedId === `b-${item.id}` ? "Copied" : "Copy"}
                  </button>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => copyText(bulkLines.map((b) => `${b.id}. ${b.text}`).join("\n"), "all-bulk")} className="btn-nexora !text-xs">
                <Copy className="w-4 h-4" /> {copiedId === "all-bulk" ? "Copied Batch!" : `Copy All (${bulkLines.length})`}
              </button>
              <button
                type="button"
                onClick={() =>
                  downloadText(
                    "Index,Project,Prompt\n" + bulkLines.map((b) => `${b.id},"${projectName}","${b.text.replace(/"/g, '""')}"`).join("\n"),
                    "nexora-bulk-prompts.csv",
                    "text/csv"
                  )
                }
                className="btn-glass !text-xs"
              >
                <Download className="w-4 h-4" /> Export CSV
              </button>
              <a href={CUSTOM_GEMINI_IMAGE} target="_blank" rel="noopener noreferrer" className="btn-glass !text-xs">
                Open Bulk Gemini Tool <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>
        )}

        {/* TAB C: VOICEOVER WORKSPACE */}
        {tab === "voiceover" && (
          <div className="glass-panel rounded-2xl p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl bg-cyan-50/80 dark:bg-cyan-950/30 border border-cyan-200 dark:border-cyan-800 p-4">
              <div>
                <span className="text-[11px] font-bold text-cyan-700 dark:text-cyan-300">
                  Native Preview + Custom External Voiceover
                </span>
                <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                  Preview narration live via browser speech synthesis, or open Saqib Khan&apos;s Custom Gemini Voiceover Tool for studio narration.
                </p>
              </div>
              <a href={CUSTOM_GEMINI_VOICE} target="_blank" rel="noopener noreferrer" className="btn-nexora !text-xs shrink-0">
                Open Custom Gemini Voiceover <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1">
                <label className="font-semibold">Narration Script</label>
                <span className="text-slate-500">{scriptWords} words · ~{estSeconds}s estimated duration</span>
              </div>
              <textarea rows={6} value={script} onChange={(e) => setScript(e.target.value)} className="input-nexora" />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1">System Voice</label>
                <select value={voiceName} onChange={(e) => setVoiceName(e.target.value)} className="input-nexora">
                  {voices.length === 0 && <option>Default System Voice</option>}
                  {voices.map((v) => <option key={v.name} value={v.name}>{v.name} ({v.lang})</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Speed ({rate}x)</label>
                <input type="range" min={0.6} max={1.6} step={0.1} value={rate} onChange={(e) => setRate(Number(e.target.value))} className="w-full accent-violet-600 mt-2" />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Pitch ({pitch})</label>
                <input type="range" min={0.6} max={1.5} step={0.1} value={pitch} onChange={(e) => setPitch(Number(e.target.value))} className="w-full accent-violet-600 mt-2" />
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={playVoice} className="btn-nexora !text-xs">
                <Volume2 className="w-4 h-4" /> {speaking ? "Speaking..." : "Play Native Speech Preview"}
              </button>
              {speaking && (
                <button type="button" onClick={() => { window.speechSynthesis.cancel(); setSpeaking(false); }} className="btn-glass !text-xs">
                  <Square className="w-4 h-4" /> Stop
                </button>
              )}
              <button type="button" onClick={() => downloadText(script, "nexora-voiceover-script.txt")} className="btn-glass !text-xs">
                <Download className="w-4 h-4" /> Export Script (.TXT)
              </button>
            </div>
            <p className="text-[11px] text-slate-500">
              Honest note: Standard browser speech synthesis provides real-time audio preview only and does not export MP3 files directly. Use the connected Gemini Voiceover Tool or ElevenLabs for downloadable studio audio.
            </p>
          </div>
        )}

        {/* TAB D: OFFICIAL AI TOOLS HUB */}
        {tab === "hub" && (
          <div className="space-y-4">
            <div className="flex flex-wrap gap-2">
              {[
                "All",
                "Custom Owner Tools",
                "General AI Assistants",
                "AI Image & Creative",
                "AI Video",
                "AI Voice & Music",
                "Research & Productivity",
              ].map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setHubCat(cat)}
                  className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                    hubCat === cat ? "bg-violet-600 text-white" : "btn-glass !py-1.5 !px-3 !text-xs"
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {curatedHub.map((item) => (
                <a
                  key={item.id}
                  href={item.customUrl || item.officialUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="glass-panel glass-card-hover rounded-2xl p-4 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                          item.integrationType === "Custom Integration"
                            ? "bg-violet-100 text-violet-700 dark:bg-violet-950 dark:text-violet-300"
                            : "bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300"
                        }`}
                      >
                        {item.integrationType === "Custom Integration" ? "Custom Owner Tool" : "External AI Tool"}
                      </span>
                      <ExternalLink className="w-3.5 h-3.5 text-slate-400" />
                    </div>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">{item.name}</h3>
                    <p className="mt-1 text-xs text-slate-600 dark:text-slate-300 line-clamp-2">{item.description}</p>
                  </div>
                  <p className="mt-3 pt-2 border-t border-slate-100 dark:border-slate-800 text-[11px] text-slate-500">
                    {item.accessInfo}
                  </p>
                </a>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
