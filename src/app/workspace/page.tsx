"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useSession, signOut } from "next-auth/react";
import {
  Bookmark,
  Clock,
  Download,
  Trash2,
  Sun,
  Moon,
  Monitor,
  ArrowRight,
  ShieldCheck,
  BellRing,
  LogOut,
  CheckCircle2,
} from "lucide-react";
import { workspaceStorage } from "@/storage/workspace";
import { useTheme } from "@/components/ui/ThemeProvider";
import { HistoryEntry, SavedPrompt } from "@/types";
import { downloadText } from "@/utils/cn";

interface UserProfile {
  id: string;
  fullName: string;
  email: string;
  emailVerified: boolean;
  createdAt: string;
  lastLoginAt: string;
  timezone: string;
  emailNotificationsEnabled: boolean;
}

export default function PersonalWorkspacePage() {
  const { data: session } = useSession();
  const { theme, setTheme, reducedMotion, setReducedMotion } = useTheme();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [prompts, setPrompts] = useState<SavedPrompt[]>([]);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [tzInput, setTzInput] = useState("Asia/Karachi");
  const [savedNotice, setSavedNotice] = useState("");

  useEffect(() => {
    setPrompts(workspaceStorage.getPrompts());
    setHistory(workspaceStorage.getHistory());
    fetch("/api/user/me")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d) {
          setProfile(d);
          setTzInput(d.timezone || "Asia/Karachi");
        }
      })
      .catch(() => {});
  }, []);

  const saveProfilePrefs = async (updates: { timezone?: string; emailNotificationsEnabled?: boolean }) => {
    const res = await fetch("/api/user/me", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(updates),
    });
    if (res.ok) {
      const updated = await res.json();
      setProfile((prev) => (prev ? { ...prev, ...updated } : updated));
      setSavedNotice("Account preferences saved.");
      setTimeout(() => setSavedNotice(""), 2500);
    }
  };

  return (
    <div className="min-h-screen bg-nexora-soft py-10 sm:py-14">
      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-3xl font-extrabold text-slate-900 dark:text-white">
              Personal Workspace
            </h1>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
              Authenticated private workspace · Individual user identity &amp; automatic 24-hour deadline alerts.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() =>
                downloadText(
                  JSON.stringify({ user: profile || session?.user, ...workspaceStorage.exportAll() }, null, 2),
                  "nexora-workspace-backup.json",
                  "application/json"
                )
              }
              className="btn-glass !text-xs shrink-0"
            >
              <Download className="w-4 h-4" /> Export Backup
            </button>
            <button
              type="button"
              onClick={() => signOut({ callbackUrl: "/login" })}
              className="btn-glass !text-xs !text-rose-600"
            >
              <LogOut className="w-4 h-4" /> Sign Out
            </button>
          </div>
        </div>

        {/* Verified User Identity Card */}
        {profile && (
          <div className="glass-panel rounded-2xl p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <div className="h-12 w-12 rounded-2xl bg-nexora-gradient text-white font-display text-lg font-extrabold flex items-center justify-center shadow">
                  {profile.fullName.charAt(0).toUpperCase()}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-base font-bold text-slate-900 dark:text-white">{profile.fullName}</h2>
                    {profile.emailVerified && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 dark:bg-emerald-950/60 px-2 py-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                        <ShieldCheck className="w-3 h-3" /> Email Verified
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-500">{profile.email}</p>
                  <p className="text-[11px] text-slate-400">
                    User ID: <span className="font-mono">{profile.id.slice(0, 8)}…</span> · Last Login:{" "}
                    {new Date(profile.lastLoginAt).toLocaleString()}
                  </p>
                </div>
              </div>

              <Link href="/notes" className="btn-nexora !text-xs shrink-0">
                <BellRing className="w-4 h-4" /> Open My Deadlines &amp; Notes
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-slate-200/70 dark:border-slate-800 items-end">
              <div>
                <label className="block text-xs font-semibold mb-1">Your Timezone (for 24h reminders)</label>
                <div className="flex gap-2">
                  <input value={tzInput} onChange={(e) => setTzInput(e.target.value)} className="input-nexora !py-2 !text-xs" />
                  <button
                    type="button"
                    onClick={() => saveProfilePrefs({ timezone: tzInput })}
                    className="btn-glass !py-2 !px-3 !text-xs shrink-0"
                  >
                    Save
                  </button>
                </div>
              </div>
              <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer pb-2">
                <input
                  type="checkbox"
                  checked={profile.emailNotificationsEnabled}
                  onChange={(e) => saveProfilePrefs({ emailNotificationsEnabled: e.target.checked })}
                  className="accent-violet-600 h-4 w-4"
                />
                Receive automatic 24-hour deadline reminder emails
              </label>
            </div>

            {savedNotice && (
              <p className="text-xs font-semibold text-emerald-600 flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4" /> {savedNotice}
              </p>
            )}
          </div>
        )}

        {/* Quick Studio Launch */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
          {[
            { label: "Smart Notes & Deadlines", href: "/notes" },
            { label: "Nexora Voice Studio", href: "/voiceover" },
            { label: "AI Creative Studio", href: "/ai-creative" },
            { label: "Image Studio", href: "/image-studio" },
            { label: "Creator Studio", href: "/creator-studio" },
            { label: "Client Outreach", href: "/client-outreach" },
            { label: "Document Studio", href: "/document-studio" },
            { label: "Media Studio", href: "/media-studio" },
          ].map((s) => (
            <Link
              key={s.href}
              href={s.href}
              className="glass-panel glass-card-hover rounded-xl px-4 py-3 flex items-center justify-between text-xs font-bold text-slate-900 dark:text-white"
            >
              <span>{s.label}</span>
              <ArrowRight className="w-3.5 h-3.5 text-violet-600" />
            </Link>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="glass-panel rounded-2xl p-5 space-y-3">
            <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
              <Bookmark className="w-4 h-4 text-violet-600" /> Saved AI Prompts ({prompts.length})
            </h2>
            {prompts.length === 0 ? (
              <p className="text-xs text-slate-500">
                Save prompts from{" "}
                <Link href="/ai-creative" className="text-violet-600 font-semibold hover:underline">
                  AI Creative Studio
                </Link>
                .
              </p>
            ) : (
              <div className="space-y-2 max-h-64 overflow-y-auto">
                {prompts.map((p) => (
                  <div key={p.id} className="rounded-xl border border-slate-200 dark:border-slate-700 p-3 text-xs space-y-1">
                    <div className="flex justify-between">
                      <span className="font-bold">{p.title}</span>
                      <button type="button" onClick={() => setPrompts(workspaceStorage.deletePrompt(p.id))} className="text-rose-500 hover:underline">
                        Delete
                      </button>
                    </div>
                    <p className="text-slate-600 dark:text-slate-300">{p.prompt}</p>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="glass-panel rounded-2xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
                <Clock className="w-4 h-4 text-cyan-600" /> Local Activity ({history.length})
              </h2>
              {history.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    workspaceStorage.clearHistory();
                    setHistory([]);
                  }}
                  className="text-xs text-rose-600 hover:underline flex items-center gap-1"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Clear
                </button>
              )}
            </div>
            {history.length === 0 ? (
              <p className="text-xs text-slate-500">Your recent image, PDF, and outreach exports appear here.</p>
            ) : (
              <div className="space-y-2 max-h-64 overflow-y-auto">
                {history.map((h) => (
                  <div key={h.id} className="rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs">
                    <p className="font-semibold text-slate-900 dark:text-white">{h.toolName}</p>
                    <p className="text-slate-500">{h.summary}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Display Preferences */}
        <div className="glass-panel rounded-2xl p-5 space-y-4">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white">Appearance</h2>
          <div className="grid grid-cols-3 gap-3 max-w-md">
            {[
              { id: "light", label: "Light", icon: Sun },
              { id: "dark", label: "Dark", icon: Moon },
              { id: "system", label: "System", icon: Monitor },
            ].map((o) => {
              const Icon = o.icon;
              return (
                <button
                  key={o.id}
                  type="button"
                  onClick={() => setTheme(o.id as "light" | "dark" | "system")}
                  className={`flex items-center justify-center gap-1.5 rounded-xl border py-2 text-xs font-semibold ${
                    theme === o.id ? "border-violet-600 bg-violet-50 text-violet-700" : "border-slate-200 dark:border-slate-700"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" /> {o.label}
                </button>
              );
            })}
          </div>
          <label className="flex items-center gap-2 text-xs font-medium cursor-pointer">
            <input type="checkbox" checked={reducedMotion} onChange={(e) => setReducedMotion(e.target.checked)} className="accent-violet-600" />
            Enable Reduced Motion
          </label>
        </div>
      </div>
    </div>
  );
}
