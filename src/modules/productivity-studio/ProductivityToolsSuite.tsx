"use client";

import React, { useEffect, useMemo, useState } from "react";
import QRCode from "qrcode";
import JSZip from "jszip";
import { Copy, Check, Download, RefreshCw, Upload, Trash2 } from "lucide-react";
import { GlassCard } from "@/components/glass-cards/GlassCard";
import { downloadBlob, downloadText, sanitizeFilename } from "@/utils/cn";

// 1. WORD COUNTER
export function WordCounterTool() {
  const [text, setText] = useState("");
  const stats = useMemo(() => {
    const trimmed = text.trim();
    const words = trimmed ? trimmed.split(/\s+/).length : 0;
    const chars = text.length;
    const charsNoSpaces = text.replace(/\s/g, "").length;
    const sentences = trimmed ? (trimmed.match(/[.!?]+(\s|$)/g) || []).length || 1 : 0;
    const paragraphs = trimmed ? trimmed.split(/\n\s*\n/).filter(Boolean).length : 0;
    const readMins = Math.max(0, Math.ceil(words / 225));
    const speakMins = Math.max(0, Math.ceil(words / 140));
    return { words, chars, charsNoSpaces, sentences, paragraphs, readMins, speakMins };
  }, [text]);

  return (
    <GlassCard className="space-y-4">
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5">
        {[
          { label: "Words", val: stats.words },
          { label: "Characters", val: stats.chars },
          { label: "No Spaces", val: stats.charsNoSpaces },
          { label: "Sentences", val: stats.sentences },
          { label: "Paragraphs", val: stats.paragraphs },
          { label: "Read Time", val: `${stats.readMins} min` },
          { label: "Speak Time", val: `${stats.speakMins} min` },
        ].map((s) => (
          <div key={s.label} className="rounded-xl bg-violet-50/70 dark:bg-slate-800/80 p-3 text-center border border-violet-100 dark:border-slate-700">
            <p className="font-display text-xl font-extrabold text-violet-700 dark:text-cyan-300">{s.val}</p>
            <p className="text-[11px] font-medium text-slate-500">{s.label}</p>
          </div>
        ))}
      </div>
      <textarea
        rows={9}
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="Paste or type your essay, video script, blog post, or caption here..."
        className="input-nexora"
      />
      <div className="flex justify-end">
        <button type="button" onClick={() => setText("")} className="btn-glass !text-xs">
          <Trash2 className="w-3.5 h-3.5" /> Clear
        </button>
      </div>
    </GlassCard>
  );
}

// 2. TEXT CASE CONVERTER
export function TextCaseConverterTool() {
  const [text, setText] = useState("Welcome to Nexora AI — Create. Automate. Grow.");
  const [copied, setCopied] = useState(false);

  const transform = (fn: (s: string) => string) => setText(fn(text));
  const toTitle = (s: string) => s.toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase());
  const toSentence = (s: string) =>
    s.toLowerCase().replace(/(^\s*\w|[.!?]\s*\w)/g, (c) => c.toUpperCase());
  const toCamel = (s: string) =>
    s.toLowerCase().replace(/[^a-z0-9]+(.)/g, (_, chr) => chr.toUpperCase());
  const toSlug = (s: string) =>
    s.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");

  return (
    <GlassCard className="space-y-4">
      <textarea rows={7} value={text} onChange={(e) => setText(e.target.value)} className="input-nexora" />
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={() => transform((s) => s.toUpperCase())} className="btn-glass !text-xs">UPPERCASE</button>
        <button type="button" onClick={() => transform((s) => s.toLowerCase())} className="btn-glass !text-xs">lowercase</button>
        <button type="button" onClick={() => transform(toTitle)} className="btn-glass !text-xs">Title Case</button>
        <button type="button" onClick={() => transform(toSentence)} className="btn-glass !text-xs">Sentence case</button>
        <button type="button" onClick={() => transform(toCamel)} className="btn-glass !text-xs">camelCase</button>
        <button type="button" onClick={() => transform(toSlug)} className="btn-glass !text-xs">url-slug-case</button>
        <button
          type="button"
          onClick={() => {
            navigator.clipboard.writeText(text);
            setCopied(true);
            setTimeout(() => setCopied(false), 1500);
          }}
          className="btn-nexora !text-xs ml-auto"
        >
          {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
          {copied ? "Copied" : "Copy Result"}
        </button>
      </div>
    </GlassCard>
  );
}

// 3. DUPLICATE TEXT REMOVER
export function DuplicateTextRemoverTool() {
  const [input, setInput] = useState("Nexora AI\nProductivity\nnexora ai\nAutomation\nProductivity");
  const [ignoreCase, setIgnoreCase] = useState(true);
  const [sortAlpha, setSortAlpha] = useState(false);

  const { output, removedCount } = useMemo(() => {
    const lines = input.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    const seen = new Set<string>();
    const unique: string[] = [];
    for (const l of lines) {
      const key = ignoreCase ? l.toLowerCase() : l;
      if (!seen.has(key)) {
        seen.add(key);
        unique.push(l);
      }
    }
    if (sortAlpha) unique.sort((a, b) => a.localeCompare(b));
    return { output: unique.join("\n"), removedCount: lines.length - unique.length };
  }, [input, ignoreCase, sortAlpha]);

  return (
    <GlassCard className="space-y-4">
      <div className="flex flex-wrap gap-4 text-xs font-medium">
        <label className="flex items-center gap-2 cursor-pointer">
          <input type="checkbox" checked={ignoreCase} onChange={(e) => setIgnoreCase(e.target.checked)} className="accent-violet-600" />
          Case-insensitive matching
        </label>
        <label className="flex items-center gap-2 cursor-pointer">
          <input type="checkbox" checked={sortAlpha} onChange={(e) => setSortAlpha(e.target.checked)} className="accent-violet-600" />
          Sort alphabetically
        </label>
        <span className="ml-auto font-bold text-violet-700 dark:text-cyan-300">
          Removed {removedCount} duplicate(s)
        </span>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <textarea rows={8} value={input} onChange={(e) => setInput(e.target.value)} placeholder="Paste lines..." className="input-nexora" />
        <textarea rows={8} value={output} readOnly className="input-nexora bg-slate-50 dark:bg-slate-900" />
      </div>
      <div className="flex gap-2">
        <button type="button" onClick={() => navigator.clipboard.writeText(output)} className="btn-nexora !text-xs">
          <Copy className="w-3.5 h-3.5" /> Copy Clean List
        </button>
        <button type="button" onClick={() => downloadText(output, "unique-lines.txt")} className="btn-glass !text-xs">
          <Download className="w-3.5 h-3.5" /> Download .TXT
        </button>
      </div>
    </GlassCard>
  );
}

// 4. CRYPTOGRAPHIC PASSWORD GENERATOR & STRENGTH CHECKER
export function PasswordGeneratorTool() {
  const [length, setLength] = useState(16);
  const [upper, setUpper] = useState(true);
  const [lower, setLower] = useState(true);
  const [numbers, setNumbers] = useState(true);
  const [symbols, setSymbols] = useState(true);
  const [password, setPassword] = useState("");
  const [copied, setCopied] = useState(false);

  const generate = () => {
    let charset = "";
    if (upper) charset += "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
    if (lower) charset += "abcdefghijklmnopqrstuvwxyz";
    if (numbers) charset += "0123456789";
    if (symbols) charset += "!@#$%^&*()-_=+[]{}|;:,.<>?";
    if (!charset) charset = "abcdefghijklmnopqrstuvwxyz0123456789";
    const arr = new Uint32Array(length);
    crypto.getRandomValues(arr);
    let out = "";
    for (let i = 0; i < length; i++) out += charset[arr[i] % charset.length];
    setPassword(out);
  };

  useEffect(() => {
    generate();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const entropy = useMemo(() => {
    let pool = 0;
    if (/[a-z]/.test(password)) pool += 26;
    if (/[A-Z]/.test(password)) pool += 26;
    if (/[0-9]/.test(password)) pool += 10;
    if (/[^a-zA-Z0-9]/.test(password)) pool += 30;
    return pool > 0 ? Math.round(password.length * Math.log2(pool)) : 0;
  }, [password]);

  const strengthLabel =
    entropy >= 80 ? "Very Strong" : entropy >= 60 ? "Strong" : entropy >= 40 ? "Moderate" : "Weak";

  return (
    <GlassCard className="space-y-5">
      <div className="flex flex-col sm:flex-row gap-2">
        <input
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="input-nexora font-mono text-base font-bold tracking-wider"
        />
        <button type="button" onClick={generate} className="btn-glass shrink-0">
          <RefreshCw className="w-4 h-4" /> Regenerate
        </button>
        <button
          type="button"
          onClick={() => {
            navigator.clipboard.writeText(password);
            setCopied(true);
            setTimeout(() => setCopied(false), 1500);
          }}
          className="btn-nexora shrink-0"
        >
          {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
          {copied ? "Copied" : "Copy"}
        </button>
      </div>

      <div className="flex items-center justify-between text-xs">
        <span>Estimated Entropy: <strong>{entropy} bits</strong></span>
        <span className={`font-bold ${entropy >= 60 ? "text-emerald-600" : entropy >= 40 ? "text-amber-600" : "text-rose-600"}`}>
          Strength: {strengthLabel}
        </span>
      </div>

      <div className="space-y-3">
        <label className="block text-xs font-semibold">Length: {length} characters</label>
        <input type="range" min={8} max={64} value={length} onChange={(e) => setLength(Number(e.target.value))} className="w-full accent-violet-600" />
        <div className="flex flex-wrap gap-4 text-xs font-medium">
          <label className="flex items-center gap-1.5"><input type="checkbox" checked={upper} onChange={(e) => setUpper(e.target.checked)} className="accent-violet-600" /> Uppercase (A-Z)</label>
          <label className="flex items-center gap-1.5"><input type="checkbox" checked={lower} onChange={(e) => setLower(e.target.checked)} className="accent-violet-600" /> Lowercase (a-z)</label>
          <label className="flex items-center gap-1.5"><input type="checkbox" checked={numbers} onChange={(e) => setNumbers(e.target.checked)} className="accent-violet-600" /> Numbers (0-9)</label>
          <label className="flex items-center gap-1.5"><input type="checkbox" checked={symbols} onChange={(e) => setSymbols(e.target.checked)} className="accent-violet-600" /> Symbols (!@#$)</label>
        </div>
      </div>
    </GlassCard>
  );
}

// 5. QR CODE GENERATOR
export function QrCodeGeneratorTool() {
  const [value, setValue] = useState("https://nexora-ai.vercel.app");
  const [darkColor, setDarkColor] = useState("#0F172A");
  const [lightColor, setLightColor] = useState("#FFFFFF");
  const [size, setSize] = useState(320);
  const [pngUrl, setPngUrl] = useState("");
  const [svgStr, setSvgStr] = useState("");

  useEffect(() => {
    if (!value.trim()) return;
    QRCode.toDataURL(value, { width: size, margin: 2, color: { dark: darkColor, light: lightColor } })
      .then(setPngUrl)
      .catch(() => {});
    QRCode.toString(value, { type: "svg", margin: 2, color: { dark: darkColor, light: lightColor } })
      .then(setSvgStr)
      .catch(() => {});
  }, [value, darkColor, lightColor, size]);

  return (
    <GlassCard className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
      <div className="md:col-span-7 space-y-4">
        <div>
          <label className="block text-xs font-semibold mb-1">URL, Text, Email, or Phone</label>
          <textarea rows={3} value={value} onChange={(e) => setValue(e.target.value)} className="input-nexora" />
        </div>
        <div className="grid grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-semibold mb-1">Foreground</label>
            <input type="color" value={darkColor} onChange={(e) => setDarkColor(e.target.value)} className="h-9 w-full rounded cursor-pointer" />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Background</label>
            <input type="color" value={lightColor} onChange={(e) => setLightColor(e.target.value)} className="h-9 w-full rounded cursor-pointer" />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Size ({size}px)</label>
            <input type="range" min={160} max={800} step={40} value={size} onChange={(e) => setSize(Number(e.target.value))} className="w-full accent-violet-600 mt-2" />
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {pngUrl && (
            <a href={pngUrl} download="nexora-qrcode.png" className="btn-nexora !text-xs">
              <Download className="w-4 h-4" /> Download PNG
            </a>
          )}
          {svgStr && (
            <button type="button" onClick={() => downloadText(svgStr, "nexora-qrcode.svg", "image/svg+xml")} className="btn-glass !text-xs">
              <Download className="w-4 h-4" /> Download SVG
            </button>
          )}
        </div>
      </div>

      <div className="md:col-span-5 flex justify-center">
        {pngUrl && (
          <img src={pngUrl} alt="Generated QR Code" className="w-56 h-56 rounded-2xl border border-slate-200 shadow-lg bg-white p-2" />
        )}
      </div>
    </GlassCard>
  );
}

// 6. CSV CLEANER
export function CsvCleanerTool() {
  const [raw, setRaw] = useState("Name,Email,Company\nAli Khan , ali@example.com , Studio A\n\nAli Khan,ali@example.com,Studio A\nSara Ahmed,sara@example.com,Agency B");
  const [dedupe, setDedupe] = useState(true);

  const cleaned = useMemo(() => {
    const lines = raw.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    const normalized = lines.map((line) =>
      line
        .split(",")
        .map((cell) => cell.trim())
        .join(",")
    );
    if (!dedupe) return normalized.join("\n");
    const seen = new Set<string>();
    return normalized
      .filter((row) => {
        const k = row.toLowerCase();
        if (seen.has(k)) return false;
        seen.add(k);
        return true;
      })
      .join("\n");
  }, [raw, dedupe]);

  return (
    <GlassCard className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <label className="btn-glass !text-xs cursor-pointer">
          <Upload className="w-3.5 h-3.5" /> Import .CSV File
          <input
            type="file"
            accept=".csv,text/csv"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) f.text().then(setRaw);
            }}
          />
        </label>
        <label className="flex items-center gap-2 text-xs font-medium cursor-pointer">
          <input type="checkbox" checked={dedupe} onChange={(e) => setDedupe(e.target.checked)} className="accent-violet-600" />
          Remove duplicate rows
        </label>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <p className="text-xs font-semibold mb-1">Input CSV</p>
          <textarea rows={8} value={raw} onChange={(e) => setRaw(e.target.value)} className="input-nexora font-mono text-xs" />
        </div>
        <div>
          <p className="text-xs font-semibold mb-1">Cleaned CSV</p>
          <textarea rows={8} value={cleaned} readOnly className="input-nexora font-mono text-xs bg-slate-50 dark:bg-slate-900" />
        </div>
      </div>

      <button type="button" onClick={() => downloadText(cleaned, "nexora-cleaned.csv", "text/csv;charset=utf-8")} className="btn-nexora !text-xs">
        <Download className="w-4 h-4" /> Download Cleaned CSV
      </button>
    </GlassCard>
  );
}

// 7. BULK FILE RENAMER (ZIP EXPORT)
export function BulkFileRenamerTool() {
  const [files, setFiles] = useState<File[]>([]);
  const [prefix, setPrefix] = useState("nexora-");
  const [suffix, setSuffix] = useState("");
  const [findStr, setFindStr] = useState(" ");
  const [replaceStr, setReplaceStr] = useState("-");
  const [addNumber, setAddNumber] = useState(true);

  const previewList = useMemo(() => {
    return files.map((f, idx) => {
      const dot = f.name.lastIndexOf(".");
      const base = dot > 0 ? f.name.slice(0, dot) : f.name;
      const ext = dot > 0 ? f.name.slice(dot) : "";
      let nextBase = findStr ? base.split(findStr).join(replaceStr) : base;
      const num = addNumber ? `${String(idx + 1).padStart(2, "0")}-` : "";
      nextBase = sanitizeFilename(`${prefix}${num}${nextBase}${suffix}`);
      return { orig: f.name, next: `${nextBase}${ext}`, file: f };
    });
  }, [files, prefix, suffix, findStr, replaceStr, addNumber]);

  const exportZip = async () => {
    const zip = new JSZip();
    for (const item of previewList) {
      zip.file(item.next, await item.file.arrayBuffer());
    }
    const blob = await zip.generateAsync({ type: "blob" });
    downloadBlob(blob, `nexora-renamed-${Date.now()}.zip`);
  };

  return (
    <GlassCard className="space-y-4">
      <label className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-violet-300/70 p-6 cursor-pointer hover:border-violet-500">
        <Upload className="w-7 h-7 text-violet-600 mb-1" />
        <span className="text-sm font-semibold">
          {files.length > 0 ? `${files.length} file(s) selected` : "Select multiple files to batch rename"}
        </span>
        <input type="file" multiple onChange={(e) => setFiles(Array.from(e.target.files || []))} className="hidden" />
      </label>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div><label className="block text-xs font-semibold mb-1">Prefix</label><input value={prefix} onChange={(e) => setPrefix(e.target.value)} className="input-nexora" /></div>
        <div><label className="block text-xs font-semibold mb-1">Suffix</label><input value={suffix} onChange={(e) => setSuffix(e.target.value)} className="input-nexora" /></div>
        <div><label className="block text-xs font-semibold mb-1">Find</label><input value={findStr} onChange={(e) => setFindStr(e.target.value)} className="input-nexora" /></div>
        <div><label className="block text-xs font-semibold mb-1">Replace With</label><input value={replaceStr} onChange={(e) => setReplaceStr(e.target.value)} className="input-nexora" /></div>
      </div>

      <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer">
        <input type="checkbox" checked={addNumber} onChange={(e) => setAddNumber(e.target.checked)} className="accent-violet-600" />
        Add sequential numbering (01, 02, 03...)
      </label>

      {previewList.length > 0 && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden text-xs">
          {previewList.slice(0, 12).map((p) => (
            <div key={p.orig} className="grid grid-cols-2 px-3 py-2 border-b border-slate-100 dark:border-slate-800">
              <span className="text-slate-500 truncate">{p.orig}</span>
              <span className="font-semibold text-violet-700 dark:text-cyan-300 truncate">→ {p.next}</span>
            </div>
          ))}
        </div>
      )}

      <button type="button" disabled={files.length === 0} onClick={exportZip} className="btn-nexora disabled:opacity-50">
        <Download className="w-4 h-4" /> Download Renamed Files ZIP
      </button>
    </GlassCard>
  );
}

// 8. SMART UNIT CONVERTER
const UNIT_GROUPS: Record<string, Record<string, number>> = {
  Length: { Meter: 1, Kilometer: 1000, Centimeter: 0.01, Millimeter: 0.001, Mile: 1609.344, Foot: 0.3048, Inch: 0.0254 },
  Weight: { Kilogram: 1, Gram: 0.001, Pound: 0.45359237, Ounce: 0.0283495, Ton: 1000 },
  Data: { Byte: 1, KB: 1024, MB: 1024 ** 2, GB: 1024 ** 3, TB: 1024 ** 4 },
  Speed: { "km/h": 1, "m/s": 3.6, mph: 1.60934 },
};

export function UnitConverterTool() {
  const [group, setGroup] = useState<string>("Length");
  const units = Object.keys(UNIT_GROUPS[group]);
  const [from, setFrom] = useState(units[0]);
  const [to, setTo] = useState(units[1]);
  const [val, setVal] = useState("1");

  const changeGroup = (g: string) => {
    setGroup(g);
    const u = Object.keys(UNIT_GROUPS[g]);
    setFrom(u[0]);
    setTo(u[1] || u[0]);
  };

  const num = parseFloat(val);
  const result = isNaN(num)
    ? "—"
    : ((num * UNIT_GROUPS[group][from]) / UNIT_GROUPS[group][to]).toLocaleString(undefined, {
        maximumFractionDigits: 6,
      });

  return (
    <GlassCard className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {Object.keys(UNIT_GROUPS).map((g) => (
          <button
            key={g}
            type="button"
            onClick={() => changeGroup(g)}
            className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold ${
              group === g ? "bg-violet-600 text-white" : "btn-glass !py-1.5 !px-3.5 !text-xs"
            }`}
          >
            {g}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
        <div>
          <label className="block text-xs font-semibold mb-1">Value</label>
          <input type="number" value={val} onChange={(e) => setVal(e.target.value)} className="input-nexora" />
        </div>
        <div>
          <label className="block text-xs font-semibold mb-1">From</label>
          <select value={from} onChange={(e) => setFrom(e.target.value)} className="input-nexora">
            {units.map((u) => <option key={u}>{u}</option>)}
          </select>
        </div>
        <div>
          <label className="block text-xs font-semibold mb-1">To</label>
          <select value={to} onChange={(e) => setTo(e.target.value)} className="input-nexora">
            {units.map((u) => <option key={u}>{u}</option>)}
          </select>
        </div>
      </div>

      <div className="rounded-2xl bg-violet-50/80 dark:bg-slate-800/80 p-5 text-center border border-violet-200/60 dark:border-slate-700">
        <p className="text-xs text-slate-500">Converted Result</p>
        <p className="font-display text-3xl font-extrabold text-violet-700 dark:text-cyan-300 mt-1">
          {result} <span className="text-base font-semibold">{to}</span>
        </p>
      </div>
    </GlassCard>
  );
}
