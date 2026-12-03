"use client";

import React, { useMemo, useState } from "react";
import JSZip from "jszip";
import {
  Mail,
  Users,
  FileDown,
  Reply,
  Upload,
  Download,
  CheckCircle2,
  AlertTriangle,
  Copy,
  ShieldCheck,
} from "lucide-react";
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

type OutreachTab = "campaign" | "contacts" | "followups";

export function ClientOutreachWorkspace() {
  const [tab, setTab] = useState<OutreachTab>("campaign");
  const [senderName, setSenderName] = useState("Saqib Khan");
  const [senderEmail, setSenderEmail] = useState("hello@example.com");
  const [businessName, setBusinessName] = useState("Nexora AI Studio");
  const [contactsCsv, setContactsCsv] = useState(
    "email,name,company\nali@studioalpha.com,Ali,Studio Alpha\nsara@brightmedia.co,Sara,Bright Media\nhamza@pixelcraft.io,Hamza,Pixel Craft\nnadia@designhub.pk,Nadia,Design Hub\nbilal@cloudworks.co,Bilal,CloudWorks"
  );
  const [subject, setSubject] = useState("Streamlining {{company}}'s digital workflow");
  const [body, setBody] = useState(
    "Hi {{name}},\n\nI came across {{company}} and wanted to share a tailored automation workflow from {{business}} that can save your team hours each week.\n\nWould you be open to a quick 10-minute call this week?\n\nBest regards,\n{{sender}}\n\n---\nIf you prefer not to hear from us again, simply reply 'unsubscribe'."
  );
  const [consentConfirmed, setConsentConfirmed] = useState(false);
  const [previewIdx, setPreviewIdx] = useState(0);
  const [exportStatus, setExportStatus] = useState("");

  const parsed = useMemo(() => {
    const lines = contactsCsv.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    const start = lines[0]?.toLowerCase().includes("email") ? 1 : 0;
    const seen = new Set<string>();
    const valid: { email: string; name: string; company: string }[] = [];
    const warnings: { email: string; note: string }[] = [];
    const invalid: string[] = [];
    let duplicateCount = 0;

    for (let i = start; i < lines.length; i++) {
      const [rawEmail = "", name = "there", company = "your team"] = lines[i].split(",").map((c) => c.trim());
      const norm = rawEmail.toLowerCase();
      if (!EMAIL_RE.test(norm)) {
        invalid.push(rawEmail || lines[i]);
        continue;
      }
      if (seen.has(norm)) {
        duplicateCount++;
        continue;
      }
      seen.add(norm);
      const domain = norm.split("@")[1];
      if (TYPO_MAP[domain]) warnings.push({ email: norm, note: `Typo? Did you mean @${TYPO_MAP[domain]}` });
      else if (DISPOSABLE.has(domain)) warnings.push({ email: norm, note: "Disposable domain" });

      if (valid.length < 100) {
        valid.push({ email: norm, name: name || "there", company: company || "your team" });
      }
    }
    return { valid, warnings, invalid, duplicateCount };
  }, [contactsCsv]);

  const interpolate = (tpl: string, r: { email: string; name: string; company: string }) =>
    tpl
      .replace(/\{\{name\}\}/gi, r.name)
      .replace(/\{\{company\}\}/gi, r.company)
      .replace(/\{\{email\}\}/gi, r.email)
      .replace(/\{\{business\}\}/gi, businessName)
      .replace(/\{\{sender\}\}/gi, senderName);

  const buildEml = (r: { email: string; name: string; company: string }) =>
    [
      `From: "${senderName}" <${senderEmail}>`,
      `To: "${r.name}" <${r.email}>`,
      `Subject: ${interpolate(subject, r)}`,
      `MIME-Version: 1.0`,
      `Content-Type: text/plain; charset=UTF-8`,
      `X-Unsent: 1`,
      ``,
      interpolate(body, r),
    ].join("\r\n");

  const exportSingleEml = (r: { email: string; name: string; company: string }) => {
    downloadText(buildEml(r), `${sanitizeFilename(r.email)}.eml`, "message/rfc822");
  };

  const exportBatchZip = async () => {
    if (!consentConfirmed || parsed.valid.length === 0) return;
    const zip = new JSZip();
    parsed.valid.forEach((r, idx) => {
      zip.file(`${String(idx + 1).padStart(2, "0")}-${sanitizeFilename(r.email)}.eml`, buildEml(r));
    });
    const blob = await zip.generateAsync({ type: "blob" });
    downloadBlob(blob, `nexora-outreach-drafts-${parsed.valid.length}.zip`);
    setExportStatus(`Exported ${parsed.valid.length} personalized .EML draft files inside ZIP.`);
    workspaceStorage.addHistory(
      "client-outreach",
      "Client Outreach Studio",
      `Generated ${parsed.valid.length} personalized .eml drafts`
    );
  };

  const activeRecipient = parsed.valid[Math.min(previewIdx, Math.max(0, parsed.valid.length - 1))];

  const followups = [
    {
      label: "Day 3 — Gentle Bump",
      text: `Hi {{name}},\n\nJust floating my previous note about helping {{company}} automate repetitive workflows to the top of your inbox. Happy to share a quick walkthrough whenever convenient.\n\nBest,\n${senderName}`,
    },
    {
      label: "Day 7 — Value Add",
      text: `Hi {{name}},\n\nHope your week is going well! I put together a 3-point workflow outline tailored for {{company}} that requires zero extra software subscriptions. Would you like me to send it over?\n\nRegards,\n${senderName}`,
    },
    {
      label: "Day 14 — Polite Close",
      text: `Hi {{name}},\n\nI don't want to clutter your inbox, so this will be my last check-in for now. If {{company}} ever explores workflow automation later this quarter, feel free to reply anytime.\n\nBest wishes,\n${senderName}`,
    },
  ];

  const nav: { id: OutreachTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: "campaign", label: "Bulk .EML Drafts", icon: Mail },
    { id: "contacts", label: "Contact Hygiene", icon: Users },
    { id: "followups", label: "Follow-Up Templates", icon: Reply },
  ];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <aside className="lg:col-span-3 glass-panel rounded-2xl p-3 space-y-1.5">
        <p className="px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400">
          Outreach Pipeline
        </p>
        {nav.map((n) => {
          const Icon = n.icon;
          return (
            <button
              key={n.id}
              type="button"
              onClick={() => setTab(n.id)}
              className={`w-full flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition ${
                tab === n.id
                  ? "bg-nexora-gradient text-white shadow-md"
                  : "text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{n.label}</span>
            </button>
          );
        })}

        <div className="mt-4 pt-3 border-t border-slate-200/70 dark:border-slate-800 px-3 text-[11px] text-slate-500 space-y-1">
          <p className="font-semibold text-emerald-600 flex items-center gap-1">
            <ShieldCheck className="w-3.5 h-3.5" /> Zero Password Storage
          </p>
          <p>Generates real `.eml` drafts locally for Outlook, Apple Mail, Thunderbird, or optional local SMTP.</p>
        </div>
      </aside>

      <div className="lg:col-span-9 space-y-5">
        {tab === "campaign" && (
          <div className="glass-panel rounded-2xl p-6 space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div><label className="block text-xs font-semibold mb-1">Your Name</label><input value={senderName} onChange={(e) => setSenderName(e.target.value)} className="input-nexora" /></div>
              <div><label className="block text-xs font-semibold mb-1">Sender Email</label><input type="email" value={senderEmail} onChange={(e) => setSenderEmail(e.target.value)} className="input-nexora" /></div>
              <div><label className="block text-xs font-semibold mb-1">Business Name</label><input value={businessName} onChange={(e) => setBusinessName(e.target.value)} className="input-nexora" /></div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-semibold">
                  Recipients CSV (`email,name,company`) — {parsed.valid.length} valid unique (up to 100)
                </label>
                <label className="text-xs font-semibold text-violet-700 cursor-pointer hover:underline flex items-center gap-1">
                  <Upload className="w-3.5 h-3.5" /> Import CSV
                  <input type="file" accept=".csv,.txt" className="hidden" onChange={(e) => e.target.files?.[0]?.text().then(setContactsCsv)} />
                </label>
              </div>
              <textarea rows={4} value={contactsCsv} onChange={(e) => setContactsCsv(e.target.value)} className="input-nexora font-mono text-xs" />
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">
                Subject Line (Variables: `{"{{name}}"}`, `{"{{company}}"}`, `{"{{business}}"}`)
              </label>
              <input value={subject} onChange={(e) => setSubject(e.target.value)} className="input-nexora" />
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">Email Template</label>
              <textarea rows={6} value={body} onChange={(e) => setBody(e.target.value)} className="input-nexora" />
            </div>

            {activeRecipient && (
              <div className="rounded-xl border border-violet-200/80 dark:border-violet-800 bg-violet-50/40 dark:bg-slate-900 p-4 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-bold text-violet-700 dark:text-cyan-300">
                    Live Personalized Preview ({Math.min(previewIdx + 1, parsed.valid.length)} / {parsed.valid.length})
                  </span>
                  <div className="flex gap-1.5">
                    <button type="button" onClick={() => setPreviewIdx((p) => Math.max(0, p - 1))} className="btn-glass !py-1 !px-2.5 !text-[11px]">Prev</button>
                    <button type="button" onClick={() => setPreviewIdx((p) => Math.min(parsed.valid.length - 1, p + 1))} className="btn-glass !py-1 !px-2.5 !text-[11px]">Next</button>
                    <button type="button" onClick={() => exportSingleEml(activeRecipient)} className="btn-glass !py-1 !px-2.5 !text-[11px]">
                      <FileDown className="w-3.5 h-3.5" /> This .EML
                    </button>
                  </div>
                </div>
                <p className="text-xs"><strong>To:</strong> {activeRecipient.name} &lt;{activeRecipient.email}&gt;</p>
                <p className="text-xs"><strong>Subject:</strong> {interpolate(subject, activeRecipient)}</p>
                <pre className="whitespace-pre-wrap text-xs bg-white dark:bg-slate-950 p-3 rounded-lg border border-slate-200 dark:border-slate-800 font-sans">
                  {interpolate(body, activeRecipient)}
                </pre>
              </div>
            )}

            <label className="flex items-start gap-2.5 rounded-xl bg-amber-50/80 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 p-3 text-xs cursor-pointer">
              <input type="checkbox" checked={consentConfirmed} onChange={(e) => setConsentConfirmed(e.target.checked)} className="mt-0.5 accent-violet-600" />
              <span>
                I confirm this outreach batch is consent-aware, includes clear opt-out instructions, and complies with anti-spam laws.
              </span>
            </label>

            <div className="flex flex-wrap gap-2">
              <button type="button" disabled={!consentConfirmed || parsed.valid.length === 0} onClick={exportBatchZip} className="btn-nexora disabled:opacity-50">
                <Download className="w-4 h-4" /> Export {parsed.valid.length} Personalized .EML Drafts (ZIP)
              </button>
              <button
                type="button"
                onClick={() =>
                  downloadText(
                    "email,name,company\n" + parsed.valid.map((r) => `${r.email},${r.name},${r.company}`).join("\n"),
                    "nexora-clean-contacts.csv",
                    "text/csv"
                  )
                }
                className="btn-glass !text-xs"
              >
                Export Clean Contact CSV
              </button>
            </div>

            {exportStatus && (
              <p className="text-xs font-semibold text-emerald-600 flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4" /> {exportStatus}
              </p>
            )}
          </div>
        )}

        {tab === "contacts" && (
          <div className="glass-panel rounded-2xl p-6 space-y-4">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">Contact Validation &amp; Deduplication Report</h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
              <div className="rounded-xl bg-emerald-50 dark:bg-emerald-950/40 p-3"><p className="text-xl font-bold text-emerald-600">{parsed.valid.length}</p><p className="text-xs">Valid Unique</p></div>
              <div className="rounded-xl bg-blue-50 dark:bg-blue-950/40 p-3"><p className="text-xl font-bold text-blue-600">{parsed.duplicateCount}</p><p className="text-xs">Duplicates Removed</p></div>
              <div className="rounded-xl bg-amber-50 dark:bg-amber-950/40 p-3"><p className="text-xl font-bold text-amber-600">{parsed.warnings.length}</p><p className="text-xs">Domain Warnings</p></div>
              <div className="rounded-xl bg-rose-50 dark:bg-rose-950/40 p-3"><p className="text-xl font-bold text-rose-600">{parsed.invalid.length}</p><p className="text-xs">Invalid Syntax</p></div>
            </div>
            {parsed.warnings.map((w) => (
              <p key={w.email} className="text-xs text-amber-700 flex items-center gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5" /> <strong>{w.email}:</strong> {w.note}
              </p>
            ))}
            {parsed.invalid.length > 0 && (
              <p className="text-xs text-rose-600">Skipped invalid entries: {parsed.invalid.join(", ")}</p>
            )}
          </div>
        )}

        {tab === "followups" && (
          <div className="glass-panel rounded-2xl p-6 space-y-4">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">Ready-to-Use Follow-Up Templates</h2>
            {followups.map((f) => (
              <div key={f.label} className="rounded-xl border border-slate-200 dark:border-slate-700 p-4 space-y-2 bg-white/80 dark:bg-slate-900">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-violet-700 dark:text-cyan-300">{f.label}</span>
                  <button
                    type="button"
                    onClick={() => {
                      setBody(f.text);
                      setTab("campaign");
                    }}
                    className="btn-glass !py-1 !px-2.5 !text-xs"
                  >
                    Use in Campaign
                  </button>
                </div>
                <pre className="whitespace-pre-wrap text-xs font-sans text-slate-700 dark:text-slate-300">{f.text}</pre>
                <button type="button" onClick={() => navigator.clipboard.writeText(f.text)} className="text-xs font-semibold text-violet-600 flex items-center gap-1">
                  <Copy className="w-3 h-3" /> Copy Text
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
