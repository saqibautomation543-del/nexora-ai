"use client";

import React, { useMemo, useState } from "react";
import JSZip from "jszip";
import { Download, Upload, Copy, CheckCircle2, AlertTriangle } from "lucide-react";
import { GlassCard } from "@/components/glass-cards/GlassCard";
import { downloadBlob, downloadText, sanitizeFilename } from "@/utils/cn";
import { workspaceStorage } from "@/storage/workspace";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const DISPOSABLE = new Set(["mailinator.com", "tempmail.com", "guerrillamail.com", "10minutemail.com"]);
const TYPO_MAP: Record<string, string> = {
  "gmial.com": "gmail.com",
  "gmal.com": "gmail.com",
  "hotmial.com": "hotmail.com",
  "yaho.com": "yahoo.com",
};

// 1. BULK EMAIL DRAFT GENERATOR (.EML & ZIP)
export function BulkEmailDraftsTool() {
  const [senderName, setSenderName] = useState("Saqib Khan");
  const [senderEmail, setSenderEmail] = useState("hello@example.com");
  const [subject, setSubject] = useState("Quick idea to automate {{company}}'s digital workflow");
  const [body, setBody] = useState(
    "Hi {{name}},\n\nI noticed {{company}} is growing rapidly and wanted to share a tailored automation workflow that could save your team hours each week.\n\nWould you be open to a quick 10-minute chat this week?\n\nBest regards,\nSaqib Khan\n\n---\nIf you prefer not to receive follow-ups, simply reply 'unsubscribe'."
  );
  const [contactsCsv, setContactsCsv] = useState(
    "email,name,company\nali@studioalpha.com,Ali,Studio Alpha\nsara@brightmedia.co,Sara,Bright Media\nhamza@pixelcraft.io,Hamza,Pixel Craft"
  );
  const [consentChecked, setConsentChecked] = useState(false);
  const [previewIdx, setPreviewIdx] = useState(0);
  const [exportMsg, setExportMsg] = useState("");

  const recipients = useMemo(() => {
    const lines = contactsCsv.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    const start = lines[0]?.toLowerCase().includes("email") ? 1 : 0;
    const seen = new Set<string>();
    const list: { email: string; name: string; company: string }[] = [];
    for (let i = start; i < lines.length; i++) {
      const [email = "", name = "there", company = "your team"] = lines[i].split(",").map((c) => c.trim());
      const norm = email.toLowerCase();
      if (EMAIL_RE.test(norm) && !seen.has(norm)) {
        seen.add(norm);
        list.push({ email: norm, name: name || "there", company: company || "your team" });
      }
    }
    return list.slice(0, 100);
  }, [contactsCsv]);

  const renderTemplate = (tpl: string, r: { name: string; company: string; email: string }) =>
    tpl
      .replace(/\{\{name\}\}/gi, r.name)
      .replace(/\{\{company\}\}/gi, r.company)
      .replace(/\{\{email\}\}/gi, r.email);

  const exportZip = async () => {
    if (!consentChecked || recipients.length === 0) return;
    const zip = new JSZip();
    recipients.forEach((r, idx) => {
      const subj = renderTemplate(subject, r);
      const msg = renderTemplate(body, r);
      const eml = [
        `From: "${senderName}" <${senderEmail}>`,
        `To: "${r.name}" <${r.email}>`,
        `Subject: ${subj}`,
        `MIME-Version: 1.0`,
        `Content-Type: text/plain; charset=UTF-8`,
        `X-Unsent: 1`,
        ``,
        msg,
      ].join("\r\n");
      zip.file(`${String(idx + 1).padStart(2, "0")}-${sanitizeFilename(r.email)}.eml`, eml);
    });
    const blob = await zip.generateAsync({ type: "blob" });
    downloadBlob(blob, `nexora-email-drafts-${recipients.length}.zip`);
    setExportMsg(`Exported ${recipients.length} personalized .eml draft file(s) inside ZIP.`);
    workspaceStorage.addHistory("bulk-email-drafts", "Bulk Email Drafts", `Generated ${recipients.length} personalized .eml drafts`);
  };

  const active = recipients[Math.min(previewIdx, Math.max(0, recipients.length - 1))];

  return (
    <GlassCard className="space-y-5">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div><label className="block text-xs font-semibold mb-1">Sender Name</label><input value={senderName} onChange={(e) => setSenderName(e.target.value)} className="input-nexora" /></div>
        <div><label className="block text-xs font-semibold mb-1">Sender Email</label><input type="email" value={senderEmail} onChange={(e) => setSenderEmail(e.target.value)} className="input-nexora" /></div>
      </div>

      <div>
        <div className="flex items-center justify-between mb-1">
          <label className="text-xs font-semibold">Recipients CSV (`email,name,company` — up to 100 unique valid contacts)</label>
          <label className="text-xs font-semibold text-violet-700 cursor-pointer hover:underline flex items-center gap-1">
            <Upload className="w-3.5 h-3.5" /> Import CSV
            <input type="file" accept=".csv,.txt" className="hidden" onChange={(e) => e.target.files?.[0]?.text().then(setContactsCsv)} />
          </label>
        </div>
        <textarea rows={4} value={contactsCsv} onChange={(e) => setContactsCsv(e.target.value)} className="input-nexora font-mono text-xs" />
        <p className="text-[11px] text-slate-500 mt-1">Detected <strong>{recipients.length}</strong> valid unique recipient(s).</p>
      </div>

      <div>
        <label className="block text-xs font-semibold mb-1">Subject Template (supports `{"{{name}}"}` and `{"{{company}}"}`)</label>
        <input value={subject} onChange={(e) => setSubject(e.target.value)} className="input-nexora" />
      </div>

      <div>
        <label className="block text-xs font-semibold mb-1">Message Body</label>
        <textarea rows={6} value={body} onChange={(e) => setBody(e.target.value)} className="input-nexora" />
      </div>

      {/* Live Preview */}
      {active && (
        <div className="rounded-xl border border-violet-200/70 dark:border-violet-800 bg-violet-50/40 dark:bg-slate-900 p-4 space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-violet-700 dark:text-cyan-300">
              Recipient Preview ({Math.min(previewIdx + 1, recipients.length)} of {recipients.length})
            </span>
            <div className="flex gap-1.5">
              <button type="button" onClick={() => setPreviewIdx((p) => Math.max(0, p - 1))} className="btn-glass !py-1 !px-2 !text-[11px]">Prev</button>
              <button type="button" onClick={() => setPreviewIdx((p) => Math.min(recipients.length - 1, p + 1))} className="btn-glass !py-1 !px-2 !text-[11px]">Next</button>
            </div>
          </div>
          <p className="text-xs"><strong>To:</strong> {active.name} &lt;{active.email}&gt;</p>
          <p className="text-xs"><strong>Subject:</strong> {renderTemplate(subject, active)}</p>
          <pre className="whitespace-pre-wrap text-xs text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-950 p-3 rounded-lg border border-slate-200 dark:border-slate-800">
            {renderTemplate(body, active)}
          </pre>
        </div>
      )}

      <label className="flex items-start gap-2.5 rounded-xl bg-amber-50/80 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 p-3 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
        <input type="checkbox" checked={consentChecked} onChange={(e) => setConsentChecked(e.target.checked)} className="mt-0.5 accent-violet-600" />
        <span>
          I confirm these outreach drafts are for legitimate, consent-aware communication with clear opt-out instructions and are not unsolicited spam.
        </span>
      </label>

      <button type="button" disabled={!consentChecked || recipients.length === 0} onClick={exportZip} className="btn-nexora disabled:opacity-50">
        <Download className="w-4 h-4" /> Export {recipients.length} Personalized .EML Drafts (ZIP)
      </button>

      {exportMsg && <p className="text-xs font-semibold text-emerald-600 flex items-center gap-1.5"><CheckCircle2 className="w-4 h-4" /> {exportMsg}</p>}
    </GlassCard>
  );
}

// 2. EMAIL FORMAT VALIDATOR
export function EmailValidatorTool() {
  const [input, setInput] = useState("ali@example.com\ninvalid-email\nsara@gmial.com\ntest@mailinator.com\ninfo@company.org");

  const report = useMemo(() => {
    const raw = input.split(/[\r\n,;]+/).map((e) => e.trim()).filter(Boolean);
    const valid: string[] = [];
    const warnings: { email: string; reason: string }[] = [];
    const invalid: string[] = [];
    raw.forEach((e) => {
      const lower = e.toLowerCase();
      if (!EMAIL_RE.test(lower)) {
        invalid.push(e);
        return;
      }
      const domain = lower.split("@")[1];
      if (TYPO_MAP[domain]) warnings.push({ email: lower, reason: `Possible typo — did you mean @${TYPO_MAP[domain]}?` });
      else if (DISPOSABLE.has(domain)) warnings.push({ email: lower, reason: "Disposable domain detected" });
      else valid.push(lower);
    });
    return { valid, warnings, invalid };
  }, [input]);

  return (
    <GlassCard className="space-y-4">
      <textarea rows={6} value={input} onChange={(e) => setInput(e.target.value)} placeholder="Paste emails (one per line or comma-separated)..." className="input-nexora font-mono text-xs" />
      <div className="grid grid-cols-3 gap-3 text-center">
        <div className="rounded-xl bg-emerald-50 dark:bg-emerald-950/40 p-3"><p className="text-xl font-bold text-emerald-600">{report.valid.length}</p><p className="text-xs">Valid</p></div>
        <div className="rounded-xl bg-amber-50 dark:bg-amber-950/40 p-3"><p className="text-xl font-bold text-amber-600">{report.warnings.length}</p><p className="text-xs">Warnings</p></div>
        <div className="rounded-xl bg-rose-50 dark:bg-rose-950/40 p-3"><p className="text-xl font-bold text-rose-600">{report.invalid.length}</p><p className="text-xs">Invalid</p></div>
      </div>

      {report.warnings.length > 0 && (
        <div className="space-y-1 text-xs text-amber-700 dark:text-amber-300">
          {report.warnings.map((w) => (
            <p key={w.email} className="flex items-center gap-1.5"><AlertTriangle className="w-3.5 h-3.5" /> <strong>{w.email}:</strong> {w.reason}</p>
          ))}
        </div>
      )}

      <div className="flex gap-2">
        <button type="button" onClick={() => navigator.clipboard.writeText(report.valid.join("\n"))} className="btn-nexora !text-xs">
          <Copy className="w-3.5 h-3.5" /> Copy Valid Emails
        </button>
        <button type="button" onClick={() => downloadText(report.valid.join("\n"), "valid-emails.txt")} className="btn-glass !text-xs">
          <Download className="w-3.5 h-3.5" /> Download Valid List
        </button>
      </div>
    </GlassCard>
  );
}

// 3. DUPLICATE EMAIL REMOVER
export function DuplicateEmailRemoverTool() {
  const [input, setInput] = useState("Ali@Example.com\nsara@agency.co\nali@example.com\ninfo@brand.pk\nsara@agency.co");
  const { unique, removed } = useMemo(() => {
    const raw = input.split(/[\r\n,;]+/).map((e) => e.trim().toLowerCase()).filter(Boolean);
    const set = Array.from(new Set(raw));
    return { unique: set, removed: raw.length - set.length };
  }, [input]);

  return (
    <GlassCard className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <textarea rows={7} value={input} onChange={(e) => setInput(e.target.value)} className="input-nexora font-mono text-xs" />
        <textarea rows={7} value={unique.join("\n")} readOnly className="input-nexora font-mono text-xs bg-slate-50 dark:bg-slate-900" />
      </div>
      <div className="flex items-center justify-between text-xs">
        <span className="font-semibold text-violet-700 dark:text-cyan-300">
          Kept {unique.length} unique · Removed {removed} duplicate(s)
        </span>
        <div className="flex gap-2">
          <button type="button" onClick={() => navigator.clipboard.writeText(unique.join("\n"))} className="btn-nexora !text-xs">Copy</button>
          <button type="button" onClick={() => downloadText(unique.join("\n"), "unique-emails.csv", "text/csv")} className="btn-glass !text-xs">Download CSV</button>
        </div>
      </div>
    </GlassCard>
  );
}

// 4. FOLLOW-UP GENERATOR
export function FollowUpGeneratorTool() {
  const [client, setClient] = useState("Alex");
  const [service, setService] = useState("AI Workflow Automation & Web Development");
  const [sender, setSender] = useState("Saqib Khan");

  const sequence = [
    {
      day: "Day 3 — Gentle Check-In",
      text: `Hi ${client},\n\nJust floating my previous note about ${service} to the top of your inbox in case it got buried during a busy week. Happy to share a quick 2-minute breakdown whenever convenient.\n\nBest,\n${sender}`,
    },
    {
      day: "Day 7 — Value Add",
      text: `Hi ${client},\n\nHope your week is going well! I put together a short outline of how ${service} can streamline your team's workflow without expensive software subscriptions. Would you like me to send it over?\n\nRegards,\n${sender}`,
    },
    {
      day: "Day 14 — Polite Closing",
      text: `Hi ${client},\n\nI don't want to clutter your inbox, so this will be my last check-in for now. If ${service} becomes a priority later this quarter, feel free to reply anytime.\n\nWishing you continued success,\n${sender}`,
    },
  ];

  return (
    <GlassCard className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div><label className="block text-xs font-semibold mb-1">Client Name</label><input value={client} onChange={(e) => setClient(e.target.value)} className="input-nexora" /></div>
        <div><label className="block text-xs font-semibold mb-1">Your Service</label><input value={service} onChange={(e) => setService(e.target.value)} className="input-nexora" /></div>
        <div><label className="block text-xs font-semibold mb-1">Your Name</label><input value={sender} onChange={(e) => setSender(e.target.value)} className="input-nexora" /></div>
      </div>
      <div className="space-y-3">
        {sequence.map((s) => (
          <div key={s.day} className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white/70 dark:bg-slate-900 p-4 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-violet-700 dark:text-cyan-300">{s.day}</span>
              <button type="button" onClick={() => navigator.clipboard.writeText(s.text)} className="btn-glass !py-1 !px-2.5 !text-xs">Copy</button>
            </div>
            <pre className="whitespace-pre-wrap text-xs text-slate-700 dark:text-slate-300 font-sans">{s.text}</pre>
          </div>
        ))}
      </div>
    </GlassCard>
  );
}
