"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { SessionProvider, signOut, useSession } from "next-auth/react";
import { LogOut, LogIn, ChevronDown, LayoutDashboard, BellRing } from "lucide-react";

function GlobalReminderHeartbeat() {
  const { data: session, status } = useSession();

  useEffect(() => {
    if (status !== "authenticated" || !session?.user?.email) return;
    const email = session.user.email.toLowerCase();
    const storageKey = `nexora_tasks_v2_${email}`;
    const tzKey = `nexora_tz_locked_${email}`;

    const pulse = async () => {
      try {
        let syncTasks: unknown[] = [];
        let timezone = "";
        try {
          const raw = localStorage.getItem(storageKey);
          if (raw) syncTasks = JSON.parse(raw);
          timezone = localStorage.getItem(tzKey) || "";
        } catch {}
        const res = await fetch("/api/notes/tick", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ timezone: timezone || undefined, syncTasks }),
        });
        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data.tasks)) {
            try {
              localStorage.setItem(storageKey, JSON.stringify(data.tasks));
            } catch {}
          }
        }
      } catch {
        // Silent background check
      }
    };

    pulse();
    const id = setInterval(pulse, 20_000);
    return () => clearInterval(id);
  }, [status, session?.user?.email]);

  return null;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  return (
    <SessionProvider>
      <GlobalReminderHeartbeat />
      {children}
    </SessionProvider>
  );
}

export function GoogleAuthButton({ compact = false }: { compact?: boolean }) {
  const { data: session, status } = useSession();
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, []);

  if (status === "loading") {
    return <span className="text-xs text-slate-400 px-2">...</span>;
  }

  if (session?.user) {
    return (
      <div className="relative" ref={menuRef}>
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:border-violet-400 transition"
        >
          {session.user.image ? (
            <img
              src={session.user.image}
              alt={session.user.name || "User"}
              className="h-6 w-6 rounded-full border border-violet-300 object-cover"
            />
          ) : (
            <span className="h-6 w-6 rounded-full bg-nexora-gradient text-white text-[11px] font-bold flex items-center justify-center">
              {(session.user.name || session.user.email || "U")[0].toUpperCase()}
            </span>
          )}
          {!compact && (
            <span className="hidden md:inline max-w-[110px] truncate">
              {session.user.name || session.user.email}
            </span>
          )}
          <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
        </button>

        {open && (
          <div className="absolute right-0 mt-2 w-60 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-xl p-2 z-50 space-y-1">
            <div className="px-3 py-2 border-b border-slate-100 dark:border-slate-800">
              <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                {session.user.name}
              </p>
              <p className="text-[11px] text-slate-500 truncate">{session.user.email}</p>
            </div>
            <Link
              href="/workspace"
              onClick={() => setOpen(false)}
              className="flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-violet-50 dark:hover:bg-slate-800"
            >
              <LayoutDashboard className="w-3.5 h-3.5 text-violet-600" />
              Profile &amp; Workspace
            </Link>
            <Link
              href="/notes"
              onClick={() => setOpen(false)}
              className="flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-violet-50 dark:hover:bg-slate-800"
            >
              <BellRing className="w-3.5 h-3.5 text-cyan-600" />
              My Deadlines &amp; Notes
            </Link>
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                signOut({ callbackUrl: "/login" });
              }}
              className="w-full flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sign Out
            </button>
          </div>
        )}
      </div>
    );
  }

  return (
    <Link
      href="/login"
      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-800 dark:text-slate-100 shadow-sm hover:border-violet-400 hover:bg-violet-50/40 transition"
    >
      <LogIn className="w-3.5 h-3.5 text-violet-600" />
      <span>Sign In</span>
    </Link>
  );
}
