"use client";

import React, { useMemo, useState } from "react";
import { Copy, Check, Download } from "lucide-react";
import { GlassCard } from "@/components/glass-cards/GlassCard";
import { downloadText } from "@/utils/cn";

const STOPWORDS = new Set([
  "the","and","for","that","this","with","from","your","have","are","was","were","will","can","not","but","you","all","any","our","out","has","had","its","into","more","also","than","then","them","they","their","about","which","when","what","where","who","how","why","been","being","would","could","should","make","like","just","very","some","such","only","over","most","each","other","does","did","done","use","using","used","here","there","these","those",
]);

// 1. TF-IDF KEYWORD EXTRACTOR
export function KeywordExtractorTool() {
  const [text, setText] = useState(
    "Nexora AI is a browser-native productivity platform for content creators, freelancers, and university students. Compress images locally, merge PDF files privately, generate freelance invoices, and optimize YouTube SEO titles without paid APIs."
  );

  const keywords = useMemo(() => {
    const words = text
      .toLowerCase()
      .replace(/[^a-z0-9\s-]/g, " ")
      .split(/\s+/)
      .filter((w) => w.length > 2 && !STOPWORDS.has(w));
    const counts = new Map<string, number>();
    words.forEach((w) => counts.set(w, (counts.get(w) || 0) + 1));
    // Also bigrams
    for (let i = 0; i < words.length - 1; i++) {
      const bg = `${words[i]} ${words[i + 1]}`;
      counts.set(bg, (counts.get(bg) || 0) + 1);
    }
    return Array.from(counts.entries())
      .filter(([, c]) => c >= 1)
      .sort((a, b) => b[1] - a[1] || b[0].length - a[0].length)
      .slice(0, 20)
      .map(([term, count]) => ({
        term,
        count,
        density: words.length ? ((count / words.length) * 100).toFixed(2) : "0.00",
      }));
  }, [text]);

  return (
    <GlassCard className="space-y-4">
      <textarea
        rows={6}
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="Paste article, video script, or webpage copy..."
        className="input-nexora"
      />
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => navigator.clipboard.writeText(keywords.map((k) => k.term).join(", "))}
          className="btn-nexora !text-xs"
        >
          <Copy className="w-3.5 h-3.5" /> Copy Comma-Separated Keywords
        </button>
        <button
          type="button"
          onClick={() =>
            downloadText(
              "Keyword,Occurrences,Share(%)\n" + keywords.map((k) => `"${k.term}",${k.count},${k.density}`).join("\n"),
              "nexora-keywords.csv",
              "text/csv"
            )
          }
          className="btn-glass !text-xs"
        >
          <Download className="w-3.5 h-3.5" /> Export CSV
        </button>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
        {keywords.map((k) => (
          <div key={k.term} className="flex items-center justify-between rounded-xl border border-slate-200 dark:border-slate-700 bg-white/70 dark:bg-slate-900 px-3 py-2 text-xs">
            <span className="font-semibold truncate">{k.term}</span>
            <span className="text-violet-700 dark:text-cyan-300 font-bold shrink-0 ml-2">
              {k.count}× ({k.density}%)
            </span>
          </div>
        ))}
      </div>
    </GlassCard>
  );
}

// 2. KEYWORD DENSITY CHECKER
export function KeywordDensityCheckerTool() {
  const [content, setContent] = useState(
    "Digital productivity tools help freelancers save hours every week. When freelancers combine PDF tools, invoice generators, and browser-native image compressors, productivity rises without subscription costs."
  );
  const [targets, setTargets] = useState("freelancers, productivity, PDF tools");

  const results = useMemo(() => {
    const totalWords = content.trim() ? content.trim().split(/\s+/).length : 0;
    const lower = content.toLowerCase();
    return targets
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean)
      .map((kw) => {
        const escaped = kw.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        const matches = lower.match(new RegExp(`\\b${escaped}\\b`, "g")) || [];
        const kwWords = kw.split(/\s+/).length;
        const pct = totalWords ? ((matches.length * kwWords) / totalWords) * 100 : 0;
        const band = pct === 0 ? "Missing" : pct < 0.8 ? "Low" : pct <= 2.8 ? "Ideal" : "High (Watch Stuffing)";
        return { kw, count: matches.length, pct: pct.toFixed(2), band };
      });
  }, [content, targets]);

  return (
    <GlassCard className="space-y-4">
      <div>
        <label className="block text-xs font-semibold mb-1">Target Keywords (comma-separated)</label>
        <input value={targets} onChange={(e) => setTargets(e.target.value)} className="input-nexora" />
      </div>
      <div>
        <label className="block text-xs font-semibold mb-1">Content Copy</label>
        <textarea rows={7} value={content} onChange={(e) => setContent(e.target.value)} className="input-nexora" />
      </div>
      <div className="space-y-2">
        {results.map((r) => (
          <div key={r.kw} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2.5 text-xs">
            <span className="font-bold text-slate-900 dark:text-white">{r.kw}</span>
            <div className="flex items-center gap-3">
              <span>{r.count} match(es)</span>
              <span className="font-bold text-violet-700 dark:text-cyan-300">{r.pct}%</span>
              <span className="rounded-full bg-slate-100 dark:bg-slate-800 px-2.5 py-0.5 font-semibold">{r.band}</span>
            </div>
          </div>
        ))}
      </div>
    </GlassCard>
  );
}

// 3. SEO META TAG GENERATOR
export function MetaTagGeneratorTool() {
  const [title, setTitle] = useState("Nexora AI — Free Browser-Native Productivity & AI Tools");
  const [desc, setDesc] = useState(
    "Compress images, merge PDFs, build freelance invoices, and launch custom AI workflows directly in your browser at zero cost."
  );
  const [url, setUrl] = useState("https://nexora-ai.vercel.app/");
  const [author, setAuthor] = useState("Saqib Khan — Nexora AI");
  const [copied, setCopied] = useState(false);

  const html = `<!-- Primary Meta Tags -->
<title>${title}</title>
<meta name="title" content="${title}" />
<meta name="description" content="${desc}" />
<meta name="author" content="${author}" />
<link rel="canonical" href="${url}" />

<!-- Open Graph / Facebook -->
<meta property="og:type" content="website" />
<meta property="og:url" content="${url}" />
<meta property="og:title" content="${title}" />
<meta property="og:description" content="${desc}" />

<!-- Twitter -->
<meta name="twitter:card" content="summary_large_image" />
<meta name="twitter:title" content="${title}" />
<meta name="twitter:description" content="${desc}" />`;

  return (
    <GlassCard className="space-y-5">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-semibold mb-1">
            Page Title ({title.length}/60 recommended)
          </label>
          <input value={title} onChange={(e) => setTitle(e.target.value)} className="input-nexora" />
        </div>
        <div>
          <label className="block text-xs font-semibold mb-1">Canonical URL</label>
          <input value={url} onChange={(e) => setUrl(e.target.value)} className="input-nexora" />
        </div>
        <div className="md:col-span-2">
          <label className="block text-xs font-semibold mb-1">
            Meta Description ({desc.length}/160 recommended)
          </label>
          <textarea rows={2} value={desc} onChange={(e) => setDesc(e.target.value)} className="input-nexora" />
        </div>
        <div>
          <label className="block text-xs font-semibold mb-1">Author</label>
          <input value={author} onChange={(e) => setAuthor(e.target.value)} className="input-nexora" />
        </div>
      </div>

      {/* Live SERP Preview */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-4 space-y-1">
        <p className="text-[11px] font-semibold uppercase text-slate-400">Live Search Snippet Preview</p>
        <p className="text-xs text-emerald-700 dark:text-emerald-400 truncate">{url}</p>
        <p className="text-base font-semibold text-blue-700 dark:text-blue-400 leading-snug">{title || "Page Title"}</p>
        <p className="text-xs text-slate-600 dark:text-slate-300">{desc || "Meta description preview..."}</p>
      </div>

      <pre className="rounded-xl bg-slate-950 text-cyan-200 p-4 text-xs overflow-x-auto">{html}</pre>

      <button
        type="button"
        onClick={() => {
          navigator.clipboard.writeText(html);
          setCopied(true);
          setTimeout(() => setCopied(false), 1500);
        }}
        className="btn-nexora !text-xs"
      >
        {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
        {copied ? "Copied HTML Tags" : "Copy Meta Tags HTML"}
      </button>
    </GlassCard>
  );
}

// 4. YOUTUBE TITLE GENERATOR
export function YoutubeTitleGeneratorTool() {
  const [topic, setTopic] = useState("AI Workflow Automation");
  const [audience, setAudience] = useState("Freelancers");
  const [benefit, setBenefit] = useState("Save 10 Hours Every Week");

  const titles = useMemo(() => {
    const t = topic.trim() || "Your Topic";
    const a = audience.trim() || "Beginners";
    const b = benefit.trim() || "Get Better Results";
    return [
      `${t} for ${a}: How to ${b}`,
      `7 Practical ${t} Tools to ${b} (Free Guide)`,
      `Stop Doing ${t} the Hard Way — Try This Workflow`,
      `Complete ${t} Blueprint for ${a} (Step-by-Step)`,
      `How I Built a Zero-Cost ${t} System to ${b}`,
      `5 Mistakes ${a} Make With ${t} (And How to Fix Them)`,
      `${t} Explained in 10 Minutes — Practical Demo`,
      `Why Smart ${a} Are Switching to ${t} This Year`,
    ];
  }, [topic, audience, benefit]);

  return (
    <GlassCard className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div><label className="block text-xs font-semibold mb-1">Video Topic</label><input value={topic} onChange={(e) => setTopic(e.target.value)} className="input-nexora" /></div>
        <div><label className="block text-xs font-semibold mb-1">Target Audience</label><input value={audience} onChange={(e) => setAudience(e.target.value)} className="input-nexora" /></div>
        <div><label className="block text-xs font-semibold mb-1">Key Benefit / Outcome</label><input value={benefit} onChange={(e) => setBenefit(e.target.value)} className="input-nexora" /></div>
      </div>

      <div className="space-y-2">
        {titles.map((title) => (
          <div key={title} className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white/70 dark:bg-slate-900 px-4 py-2.5">
            <div>
              <p className="text-sm font-semibold text-slate-900 dark:text-white">{title}</p>
              <p className={`text-[11px] ${title.length <= 65 ? "text-emerald-600" : "text-amber-600"}`}>
                {title.length} characters {title.length <= 65 ? "(Mobile-friendly)" : "(May truncate on mobile)"}
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigator.clipboard.writeText(title)}
              className="btn-glass !py-1.5 !px-3 !text-xs shrink-0"
            >
              Copy
            </button>
          </div>
        ))}
      </div>
    </GlassCard>
  );
}

// 5. HASHTAG GENERATOR
export function HashtagGeneratorTool() {
  const [topic, setTopic] = useState("AI Productivity");
  const [platform, setPlatform] = useState<"YouTube" | "Instagram" | "TikTok" | "LinkedIn">("YouTube");

  const tags = useMemo(() => {
    const clean = topic.trim().replace(/[^a-zA-Z0-9\s]/g, "").split(/\s+/).filter(Boolean);
    const camel = clean.map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join("");
    const base = [
      `#${camel || "Productivity"}`,
      ...clean.map((w) => `#${w.toLowerCase()}`),
      `#${camel}Tips`,
      `#${camel}Tools`,
      `#${camel}Workflow`,
      "#DigitalProductivity",
      "#AutomationTools",
      "#CreatorWorkflow",
      "#SmartWork",
    ];
    const plat: Record<string, string[]> = {
      YouTube: ["#YouTubeTips", "#YouTubeShorts", "#TechTutorial"],
      Instagram: ["#ReelsTips", "#ContentCreator", "#DigitalCreator"],
      TikTok: ["#LearnOnTikTok", "#TechTok", "#ProductivityHacks"],
      LinkedIn: ["#FutureOfWork", "#FreelanceTips", "#WorkflowAutomation"],
    };
    return Array.from(new Set([...base, ...plat[platform]]));
  }, [topic, platform]);

  return (
    <GlassCard className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div><label className="block text-xs font-semibold mb-1">Topic / Niche</label><input value={topic} onChange={(e) => setTopic(e.target.value)} className="input-nexora" /></div>
        <div>
          <label className="block text-xs font-semibold mb-1">Platform</label>
          <select value={platform} onChange={(e) => setPlatform(e.target.value as "YouTube" | "Instagram" | "TikTok" | "LinkedIn")} className="input-nexora">
            <option>YouTube</option><option>Instagram</option><option>TikTok</option><option>LinkedIn</option>
          </select>
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        {tags.map((t) => (
          <span key={t} className="rounded-lg bg-violet-50 dark:bg-violet-950/60 border border-violet-200 dark:border-violet-800 px-2.5 py-1 text-xs font-semibold text-violet-700 dark:text-cyan-300">
            {t}
          </span>
        ))}
      </div>
      <button type="button" onClick={() => navigator.clipboard.writeText(tags.join(" "))} className="btn-nexora !text-xs">
        <Copy className="w-3.5 h-3.5" /> Copy All Hashtags
      </button>
    </GlassCard>
  );
}

// 6. VIRAL HOOK GENERATOR
export function ViralHookGeneratorTool() {
  const [topic, setTopic] = useState("free browser PDF and image tools");
  const [viewer, setViewer] = useState("students and freelancers");

  const hooks = [
    { type: "Curiosity", text: `Most ${viewer} still pay for ${topic} — here is how to do it in 30 seconds for free.` },
    { type: "Mistake Avoidance", text: `Stop uploading private files to random websites when you need ${topic}.` },
    { type: "Quick Win", text: `In the next 45 seconds, I'll show you the fastest workflow for ${topic}.` },
    { type: "Contrarian", text: `You don't need 10 expensive subscriptions for ${topic} — you just need one clean workspace.` },
    { type: "Story Opener", text: `We built Nexora AI because ${viewer} kept wasting hours searching for reliable ${topic}.` },
  ];

  return (
    <GlassCard className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div><label className="block text-xs font-semibold mb-1">Topic</label><input value={topic} onChange={(e) => setTopic(e.target.value)} className="input-nexora" /></div>
        <div><label className="block text-xs font-semibold mb-1">Target Viewer</label><input value={viewer} onChange={(e) => setViewer(e.target.value)} className="input-nexora" /></div>
      </div>
      <div className="space-y-2.5">
        {hooks.map((h) => (
          <div key={h.type} className="flex items-start justify-between gap-3 rounded-xl border border-slate-200 dark:border-slate-700 p-3.5 bg-white/70 dark:bg-slate-900">
            <div>
              <span className="text-[10px] font-bold uppercase text-violet-600 dark:text-cyan-400">{h.type} Hook</span>
              <p className="text-sm font-medium text-slate-900 dark:text-white mt-0.5">{h.text}</p>
            </div>
            <button type="button" onClick={() => navigator.clipboard.writeText(h.text)} className="btn-glass !py-1.5 !px-3 !text-xs shrink-0">Copy</button>
          </div>
        ))}
      </div>
    </GlassCard>
  );
}
