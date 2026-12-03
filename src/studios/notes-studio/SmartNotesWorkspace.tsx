"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSession } from "next-auth/react";
import {
  GraduationCap,
  BookOpen,
  Briefcase,
  Plus,
  Trash2,
  CheckCircle2,
  BellRing,
  Calendar,
  Download,
  Loader2,
  Clock,
  AlertCircle,
  Edit3,
  Send,
  Globe,
  Check,
} from "lucide-react";
import { downloadText } from "@/utils/cn";

type RoleTab = "student" | "teacher" | "freelancer";

interface TaskItem {
  id: string;
  user_id: string;
  role: RoleTab;
  title: string;
  subtitle: string;
  deadline_at: string;
  notes: string;
  status: "pending" | "completed" | "cancelled";
  currency: string;
  revenue: number;
  service_charges: number;
  reminder_scheduled_for: string;
  reminder_sent_at: string | null;
  reminder_status: "scheduled" | "sent" | "skipped" | "failed";
  reminder_last_error: string | null;
  created_at: string;
}

const COMMON_TIMEZONES = [
  "Asia/Karachi",
  "Asia/Dubai",
  "Asia/Riyadh",
  "Asia/Kolkata",
  "Europe/London",
  "Europe/Berlin",
  "America/New_York",
  "America/Chicago",
  "America/Los_Angeles",
  "Asia/Tokyo",
  "Australia/Sydney",
  "UTC",
];

function toDateTimeLocalInTz(ms: number, tz: string): string {
  try {
    const parts = new Intl.DateTimeFormat("en-CA", {
      timeZone: tz,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    }).formatToParts(new Date(ms));
    const get = (type: string) => parts.find((p) => p.type === type)?.value || "00";
    const hh = get("hour") === "24" ? "00" : get("hour");
    return `${get("year")}-${get("month")}-${get("day")}T${hh}:${get("minute")}`;
  } catch {
    const d = new Date(ms);
    const pad = (n: number) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }
}

function parseDateTimeLocalInTz(localValue: string, tz: string): Date {
  if (!localValue) return new Date(NaN);
  try {
    const [datePart, timePart = "00:00"] = localValue.split("T");
    const [y, m, d] = datePart.split("-").map(Number);
    const [hh, mm] = timePart.split(":").map(Number);
    // Estimate UTC instant then refine by checking offset in target timezone
    const guessUtc = Date.UTC(y, (m || 1) - 1, d || 1, hh || 0, mm || 0, 0);
    const formatted = toDateTimeLocalInTz(guessUtc, tz);
    const [fDate, fTime = "00:00"] = formatted.split("T");
    const [fy, fm, fd] = fDate.split("-").map(Number);
    const [fhh, fmm] = fTime.split(":").map(Number);
    const asIfUtc = Date.UTC(fy, (fm || 1) - 1, fd || 1, fhh || 0, fmm || 0, 0);
    const offsetMs = asIfUtc - guessUtc;
    return new Date(guessUtc - offsetMs);
  } catch {
    return new Date(localValue);
  }
}

function formatInTz(iso: string, tz: string): string {
  try {
    return new Intl.DateTimeFormat("en-US", {
      timeZone: tz,
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    }).format(new Date(iso));
  } catch {
    return new Date(iso).toLocaleString();
  }
}

function formatDuration(diffMs: number): string {
  if (diffMs <= 0) return "Now";
  const totalSec = Math.floor(diffMs / 1000);
  const days = Math.floor(totalSec / 86400);
  const hours = Math.floor((totalSec % 86400) / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  if (days > 0) return `${days}d ${hours}h ${mins}m`;
  if (hours > 0) return `${hours}h ${mins}m ${secs}s`;
  return `${mins}m ${String(secs).padStart(2, "0")}s`;
}

export function SmartNotesWorkspace() {
  const { data: session } = useSession();
  const userEmail = session?.user?.email?.toLowerCase() || "";

  const [role, setRole] = useState<RoleTab>("student");
  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [sendingId, setSendingId] = useState<string | null>(null);
  const [banner, setBanner] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  // Live clock & one-time persistent user timezone lock
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [emailNotifications, setEmailNotifications] = useState(true);
  const [timezone, setTimezone] = useState("Asia/Karachi");
  const [tzLocked, setTzLocked] = useState(false);
  const [editingTz, setEditingTz] = useState(false);

  // New task & custom reminder form
  const [title, setTitle] = useState("");
  const [subtitle, setSubtitle] = useState("");
  const [deadlineLocal, setDeadlineLocal] = useState(() =>
    toDateTimeLocalInTz(Date.now() + 26 * 60 * 60 * 1000, "Asia/Karachi")
  );
  const [reminderLocal, setReminderLocal] = useState(() =>
    toDateTimeLocalInTz(Date.now() + 2 * 60 * 60 * 1000, "Asia/Karachi")
  );
  const [customReminderTouched, setCustomReminderTouched] = useState(false);
  const [details, setDetails] = useState("");
  const [currency, setCurrency] = useState("PKR");
  const [revenue, setRevenue] = useState("");
  const [serviceCharges, setServiceCharges] = useState("");

  // Inline edit state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDeadlineLocal, setEditDeadlineLocal] = useState("");
  const [editReminderLocal, setEditReminderLocal] = useState("");

  const tasksRef = useRef<TaskItem[]>([]);
  tasksRef.current = tasks;
  const tickingRef = useRef(false);

  const storageKey = userEmail ? `nexora_tasks_v2_${userEmail}` : "";
  const tzStorageKey = userEmail ? `nexora_tz_locked_${userEmail}` : "nexora_tz_locked_default";

  // Persist local mirror so serverless cold-starts never lose scheduled tasks
  const persistLocalTasks = useCallback(
    (next: TaskItem[]) => {
      setTasks(next);
      if (storageKey && typeof window !== "undefined") {
        try {
          localStorage.setItem(storageKey, JSON.stringify(next));
        } catch {}
      }
    },
    [storageKey]
  );

  // 1-second live clock ticker
  useEffect(() => {
    const id = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const runServerTick = useCallback(
    async (cachedForSync?: TaskItem[], tzOverride?: string) => {
      if (tickingRef.current) return;
      tickingRef.current = true;
      try {
        const res = await fetch("/api/notes/tick", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            timezone: tzOverride || timezone,
            syncTasks: cachedForSync ?? tasksRef.current,
          }),
        });
        if (res.ok) {
          const d = await res.json();
          if (Array.isArray(d.tasks)) {
            persistLocalTasks(d.tasks);
          }
          if (d.sent > 0) {
            setBanner({
              type: "ok",
              text: `Scheduled reminder email delivered to ${userEmail || "your inbox"} right on time!`,
            });
          }
        }
      } catch {
        // Ignore transient network hiccups
      } finally {
        tickingRef.current = false;
      }
    },
    [persistLocalTasks, timezone, userEmail]
  );

  // Initial load: restore one-time locked timezone (or detect once from device) + sync tasks
  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      try {
        const detectedTz =
          typeof Intl !== "undefined"
            ? Intl.DateTimeFormat().resolvedOptions().timeZone || "Asia/Karachi"
            : "Asia/Karachi";

        let savedLocalTz = "";
        if (typeof window !== "undefined") {
          try {
            savedLocalTz = localStorage.getItem(tzStorageKey) || "";
          } catch {}
        }

        let cachedTasks: TaskItem[] = [];
        if (storageKey && typeof window !== "undefined") {
          try {
            const raw = localStorage.getItem(storageKey);
            if (raw) cachedTasks = JSON.parse(raw);
          } catch {}
        }

        const meRes = await fetch("/api/user/me");
        let activeTz = savedLocalTz || detectedTz;
        if (meRes.ok) {
          const u = await meRes.json();
          setEmailNotifications(Boolean(u.emailNotificationsEnabled));
          if (savedLocalTz) {
            activeTz = savedLocalTz;
            setTzLocked(true);
          } else if (u.timezone) {
            // Auto-lock once to user's live browser timezone on first setup
            activeTz = detectedTz || u.timezone;
            setTzLocked(true);
            try {
              localStorage.setItem(tzStorageKey, activeTz);
            } catch {}
            if (activeTz !== u.timezone) {
              fetch("/api/user/me", {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ timezone: activeTz }),
              }).catch(() => {});
            }
          }
        }

        if (!cancelled) {
          setTimezone(activeTz);
          const now = Date.now();
          setDeadlineLocal(toDateTimeLocalInTz(now + 26 * 60 * 60 * 1000, activeTz));
          setReminderLocal(toDateTimeLocalInTz(now + 2 * 60 * 60 * 1000, activeTz));
        }

        await runServerTick(cachedTasks, activeTz);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [storageKey, tzStorageKey, runServerTick]);

  // Background 15-second tick + exact-second trigger when any pending reminder hits live time!
  useEffect(() => {
    const interval = setInterval(() => {
      runServerTick();
    }, 15_000);
    return () => clearInterval(interval);
  }, [runServerTick]);

  useEffect(() => {
    const hasDueRightNow = tasks.some(
      (t) =>
        t.status === "pending" &&
        t.reminder_status === "scheduled" &&
        new Date(t.reminder_scheduled_for).getTime() <= nowMs
    );
    if (hasDueRightNow) {
      runServerTick();
    }
  }, [nowMs, tasks, runServerTick]);

  const lockTimezoneOnce = async (nextTz: string) => {
    setTimezone(nextTz);
    setTzLocked(true);
    setEditingTz(false);
    try {
      localStorage.setItem(tzStorageKey, nextTz);
    } catch {}
    await fetch("/api/user/me", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ timezone: nextTz }),
    });
    const now = Date.now();
    setDeadlineLocal(toDateTimeLocalInTz(now + 26 * 60 * 60 * 1000, nextTz));
    if (!customReminderTouched) {
      setReminderLocal(toDateTimeLocalInTz(now + 2 * 60 * 60 * 1000, nextTz));
    }
    setBanner({
      type: "ok",
      text: `Your live time (${nextTz}) is now locked! All schedules & reminders match this live clock.`,
    });
  };

  const toggleNotifications = async (enabled: boolean) => {
    setEmailNotifications(enabled);
    await fetch("/api/user/me", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ emailNotificationsEnabled: enabled }),
    });
    setBanner({
      type: "ok",
      text: enabled
        ? "Automatic email reminders enabled for your verified email."
        : "Automatic email reminders paused for your account.",
    });
  };

  const handleDeadlineChange = (val: string) => {
    setDeadlineLocal(val);
    if (!customReminderTouched && val) {
      const d = parseDateTimeLocalInTz(val, timezone);
      if (!Number.isNaN(d.getTime())) {
        const defaultRem = Math.max(Date.now() + 2 * 60 * 1000, d.getTime() - 24 * 60 * 60 * 1000);
        setReminderLocal(toDateTimeLocalInTz(defaultRem, timezone));
      }
    }
  };

  const applyReminderPreset = (mode: "2min" | "10min" | "1hrBefore" | "24hrBefore") => {
    setCustomReminderTouched(true);
    const now = Date.now();
    const dl = parseDateTimeLocalInTz(deadlineLocal, timezone).getTime();
    let targetMs = now + 2 * 60 * 1000;
    if (mode === "2min") {
      targetMs = now + 2 * 60 * 1000;
      if (Number.isNaN(dl) || dl <= targetMs) {
        setDeadlineLocal(toDateTimeLocalInTz(now + 60 * 60 * 1000, timezone));
      }
    } else if (mode === "10min") {
      targetMs = now + 10 * 60 * 1000;
      if (Number.isNaN(dl) || dl <= targetMs) {
        setDeadlineLocal(toDateTimeLocalInTz(now + 60 * 60 * 1000, timezone));
      }
    } else if (mode === "1hrBefore" && !Number.isNaN(dl)) {
      targetMs = Math.max(now + 60 * 1000, dl - 60 * 60 * 1000);
    } else if (mode === "24hrBefore" && !Number.isNaN(dl)) {
      targetMs = Math.max(now + 60 * 1000, dl - 24 * 60 * 60 * 1000);
    }
    setReminderLocal(toDateTimeLocalInTz(targetMs, timezone));
  };

  const addTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !deadlineLocal || !reminderLocal) return;
    setSaving(true);
    setBanner(null);
    try {
      const deadlineDate = parseDateTimeLocalInTz(deadlineLocal, timezone);
      const reminderDate = parseDateTimeLocalInTz(reminderLocal, timezone);

      if (Number.isNaN(deadlineDate.getTime()) || Number.isNaN(reminderDate.getTime())) {
        throw new Error("Please select valid date & time values.");
      }

      const res = await fetch("/api/tasks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          role,
          title: title.trim(),
          subtitle: subtitle.trim(),
          deadlineAt: deadlineDate.toISOString(),
          reminderAt: reminderDate.toISOString(),
          timezone,
          notes: details.trim(),
          currency,
          revenue: role === "freelancer" ? Number(revenue) || 0 : 0,
          serviceCharges: role === "freelancer" ? Number(serviceCharges) || 0 : 0,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not create task.");

      const nextList = [...tasks, data.task].sort((a, b) =>
        a.deadline_at.localeCompare(b.deadline_at)
      );
      persistLocalTasks(nextList);

      setTitle("");
      setSubtitle("");
      setDetails("");
      setRevenue("");
      setServiceCharges("");
      setCustomReminderTouched(false);
      setBanner({
        type: "ok",
        text: data.immediateReminderSent
          ? `Task saved & reminder email sent immediately to ${userEmail}!`
          : `Task saved! Reminder email will send automatically at ${formatInTz(
              data.task.reminder_scheduled_for,
              timezone
            )} (${timezone}).`,
      });
    } catch (err) {
      setBanner({
        type: "err",
        text: err instanceof Error ? err.message : "Failed to save task.",
      });
    } finally {
      setSaving(false);
    }
  };

  const updateTask = async (id: string, payload: Record<string, unknown>) => {
    const res = await fetch(`/api/tasks/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok && data.task) {
      const nextList = tasks
        .map((t) => (t.id === id ? data.task : t))
        .sort((a, b) => a.deadline_at.localeCompare(b.deadline_at));
      persistLocalTasks(nextList);
      setEditingId(null);
      if (data.sentNow) {
        setBanner({
          type: "ok",
          text: `Reminder email sent right now to ${userEmail}!`,
        });
      }
    } else if (!res.ok) {
      setBanner({
        type: "err",
        text: data.error || "Could not update task.",
      });
    }
  };

  const sendReminderNow = async (task: TaskItem) => {
    setSendingId(task.id);
    setBanner(null);
    try {
      // Ensure task exists on serverless container before sending
      await runServerTick([task]);
      await updateTask(task.id, { sendNow: true });
    } finally {
      setSendingId(null);
    }
  };

  const deleteTask = async (id: string) => {
    const res = await fetch(`/api/tasks/${id}`, { method: "DELETE" });
    if (res.ok) {
      persistLocalTasks(tasks.filter((t) => t.id !== id));
    }
  };

  const liveTimeDisplay = useMemo(() => {
    try {
      return new Intl.DateTimeFormat("en-US", {
        timeZone: timezone,
        weekday: "short",
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hour12: true,
      }).format(new Date(nowMs));
    } catch {
      return new Date(nowMs).toLocaleTimeString();
    }
  }, [nowMs, timezone]);

  const formReminderPreview = useMemo(() => {
    const remDate = parseDateTimeLocalInTz(reminderLocal, timezone);
    if (Number.isNaN(remDate.getTime())) return null;
    const diff = remDate.getTime() - nowMs;
    return {
      diff,
      formatted: formatInTz(remDate.toISOString(), timezone),
      countdown: diff > 0 ? formatDuration(diff) : "Immediately on save",
    };
  }, [reminderLocal, timezone, nowMs]);

  const timezoneOptions = useMemo(() => {
    return COMMON_TIMEZONES.includes(timezone)
      ? COMMON_TIMEZONES
      : [timezone, ...COMMON_TIMEZONES];
  }, [timezone]);

  const filteredTasks = useMemo(() => tasks.filter((t) => t.role === role), [tasks, role]);

  const freelancerStats = useMemo(() => {
    const fl = tasks.filter((t) => t.role === "freelancer");
    const now = new Date();
    const todayStr = now.toISOString().slice(0, 10);
    const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    const monthPrefix = now.toISOString().slice(0, 7);

    let todayProfit = 0;
    let weeklyProfit = 0;
    let monthlyProfit = 0;
    let totalRevenue = 0;
    let totalCharges = 0;

    fl.forEach((n) => {
      const profit = (n.revenue || 0) - (n.service_charges || 0);
      totalRevenue += n.revenue || 0;
      totalCharges += n.service_charges || 0;
      const day = n.created_at.slice(0, 10);
      if (day === todayStr) todayProfit += profit;
      if (new Date(n.created_at) >= weekAgo) weeklyProfit += profit;
      if (day.startsWith(monthPrefix)) monthlyProfit += profit;
    });

    return { todayProfit, weeklyProfit, monthlyProfit, totalRevenue, totalCharges };
  }, [tasks]);

  const tabs: { id: RoleTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: "student", label: "Students (Assignments)", icon: GraduationCap },
    { id: "teacher", label: "Teachers (Classes & Activities)", icon: BookOpen },
    { id: "freelancer", label: "Freelancers (Projects & Profit)", icon: Briefcase },
  ];

  return (
    <div className="space-y-6">
      {/* Live Clock + One-Time Timezone Lock + Email Status Bar */}
      <div className="glass-panel rounded-2xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-violet-100 dark:bg-violet-950/60 text-violet-700 dark:text-cyan-300">
              <BellRing className="w-5 h-5" />
            </div>
            <div className="text-xs space-y-1">
              <p className="font-bold text-slate-900 dark:text-white">
                Live Time-Matched Email Reminder Scheduler Active
              </p>
              <p className="text-slate-500">
                Verified Inbox:{" "}
                <strong className="text-slate-800 dark:text-slate-200">
                  {session?.user?.email || "Signed In"}
                </strong>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
              <input
                type="checkbox"
                checked={emailNotifications}
                onChange={(e) => toggleNotifications(e.target.checked)}
                className="accent-violet-600 h-4 w-4"
              />
              Email Reminders Enabled
            </label>
            <button
              type="button"
              onClick={() =>
                downloadText(JSON.stringify(tasks, null, 2), "nexora-my-tasks.json", "application/json")
              }
              className="btn-glass !py-2 !px-3 !text-xs"
            >
              <Download className="w-3.5 h-3.5" /> Export JSON
            </button>
          </div>
        </div>

        {/* One-Time Persistent User Live Clock & Timezone Bar */}
        <div className="rounded-xl bg-slate-50/90 dark:bg-slate-900/60 border border-slate-200/70 dark:border-slate-800 px-3.5 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 font-bold text-violet-700 dark:text-cyan-300">
              <Clock className="w-3.5 h-3.5" />
              Your Live Time:
            </span>
            <span className="font-mono font-bold text-slate-900 dark:text-white bg-white dark:bg-slate-800 px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700">
              {liveTimeDisplay}
            </span>
            <span className="text-slate-500 inline-flex items-center gap-1">
              <Globe className="w-3.5 h-3.5" />
              {timezone}
              {tzLocked && (
                <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-emerald-600 dark:text-emerald-400 ml-1">
                  <Check className="w-3 h-3" /> Saved
                </span>
              )}
            </span>
          </div>

          <div>
            {!editingTz ? (
              <button
                type="button"
                onClick={() => setEditingTz(true)}
                className="text-[11px] font-semibold text-violet-700 dark:text-cyan-300 hover:underline"
              >
                Change Timezone
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <select
                  value={timezone}
                  onChange={(e) => lockTimezoneOnce(e.target.value)}
                  className="input-nexora !py-1 !px-2 !text-xs w-44"
                >
                  {timezoneOptions.map((tz) => (
                    <option key={tz} value={tz}>
                      {tz}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => setEditingTz(false)}
                  className="text-[11px] text-slate-500 hover:underline"
                >
                  Done
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {banner && (
        <div
          className={`rounded-xl border px-4 py-3 text-xs font-semibold flex items-center gap-2 ${
            banner.type === "ok"
              ? "bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300"
              : "bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-200"
          }`}
        >
          {banner.type === "ok" ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0" />
          )}
          <span>{banner.text}</span>
        </div>
      )}

      {/* Role Mode Tabs */}
      <div className="flex flex-wrap gap-2">
        {tabs.map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setRole(t.id)}
              className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs sm:text-sm font-bold transition ${
                role === t.id ? "bg-nexora-gradient text-white shadow-md" : "btn-glass !py-2.5"
              }`}
            >
              <Icon className="w-4 h-4" />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* Freelancer Profit Dashboard */}
      {role === "freelancer" && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {[
            {
              label: "Today's Net Profit",
              val: `${currency} ${freelancerStats.todayProfit.toLocaleString()}`,
              color: "text-emerald-600",
            },
            {
              label: "Weekly Profit (7 Days)",
              val: `${currency} ${freelancerStats.weeklyProfit.toLocaleString()}`,
              color: "text-blue-600",
            },
            {
              label: "Monthly Net Profit",
              val: `${currency} ${freelancerStats.monthlyProfit.toLocaleString()}`,
              color: "text-violet-700 dark:text-cyan-300",
            },
            {
              label: "Total Revenue / Charges",
              val: `${freelancerStats.totalRevenue.toLocaleString()} / -${freelancerStats.totalCharges.toLocaleString()}`,
              color: "text-slate-900 dark:text-white",
            },
          ].map((stat) => (
            <div key={stat.label} className="glass-panel rounded-2xl p-4 text-center">
              <p className="text-[11px] font-medium text-slate-500">{stat.label}</p>
              <p className={`font-display text-xl sm:text-2xl font-extrabold mt-1 ${stat.color}`}>
                {stat.val}
              </p>
            </div>
          ))}
        </div>
      )}

      {/* Add Task & Custom Reminder Time Form */}
      <form onSubmit={addTask} className="glass-panel rounded-2xl p-5 space-y-4">
        <h2 className="text-sm font-bold text-slate-900 dark:text-white">
          {role === "student" && "Add Student Assignment & Custom Reminder Schedule"}
          {role === "teacher" && "Add Teacher Class Topic, Activity & Student Reminder"}
          {role === "freelancer" && "Add Freelance Client Project, Cost, Service Charges & Profit"}
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold mb-1">
              {role === "student"
                ? "Assignment Name"
                : role === "teacher"
                ? "Class Topic / Paper / Activity"
                : "Project Title"}
            </label>
            <input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Enter title..."
              className="input-nexora"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">
              {role === "student"
                ? "Course / Subject"
                : role === "teacher"
                ? "Class / Student to Remember"
                : "Client Name"}
            </label>
            <input
              value={subtitle}
              onChange={(e) => setSubtitle(e.target.value)}
              placeholder="Enter details..."
              className="input-nexora"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold mb-1">
              Work / Project Deadline ({timezone})
            </label>
            <input
              required
              type="datetime-local"
              value={deadlineLocal}
              onChange={(e) => handleDeadlineChange(e.target.value)}
              className="input-nexora"
            />
          </div>

          <div>
            <div className="flex flex-wrap items-center justify-between gap-1 mb-1">
              <label className="block text-xs font-semibold">
                Exact Email Reminder Time ({timezone})
              </label>
              <div className="flex flex-wrap gap-1">
                <button
                  type="button"
                  onClick={() => applyReminderPreset("2min")}
                  className="rounded-md bg-violet-100 dark:bg-violet-950/70 px-2 py-0.5 text-[10px] font-bold text-violet-700 dark:text-cyan-300 hover:opacity-80"
                >
                  +2 Min
                </button>
                <button
                  type="button"
                  onClick={() => applyReminderPreset("10min")}
                  className="rounded-md bg-violet-100 dark:bg-violet-950/70 px-2 py-0.5 text-[10px] font-bold text-violet-700 dark:text-cyan-300 hover:opacity-80"
                >
                  +10 Min
                </button>
                <button
                  type="button"
                  onClick={() => applyReminderPreset("1hrBefore")}
                  className="rounded-md bg-slate-100 dark:bg-slate-800 px-2 py-0.5 text-[10px] font-semibold text-slate-700 dark:text-slate-300 hover:opacity-80"
                >
                  1h Before
                </button>
                <button
                  type="button"
                  onClick={() => applyReminderPreset("24hrBefore")}
                  className="rounded-md bg-slate-100 dark:bg-slate-800 px-2 py-0.5 text-[10px] font-semibold text-slate-700 dark:text-slate-300 hover:opacity-80"
                >
                  24h Before
                </button>
              </div>
            </div>
            <input
              required
              type="datetime-local"
              value={reminderLocal}
              onChange={(e) => {
                setCustomReminderTouched(true);
                setReminderLocal(e.target.value);
              }}
              className="input-nexora"
            />
          </div>
        </div>

        {formReminderPreview && (
          <div className="rounded-xl bg-violet-50/80 dark:bg-violet-950/30 border border-violet-200/70 dark:border-violet-800/60 px-3.5 py-2 text-[11px] font-medium text-violet-800 dark:text-cyan-200 flex flex-wrap items-center justify-between gap-2">
            <span>
              <strong>Live Time Match:</strong> Email scheduled for{" "}
              <strong>{formReminderPreview.formatted}</strong> ({timezone})
            </span>
            <span className="font-mono font-bold">
              {formReminderPreview.diff > 0
                ? `Sends in ${formReminderPreview.countdown}`
                : "Sends immediately on save"}
            </span>
          </div>
        )}

        {role === "freelancer" && (
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
            <div>
              <label className="block text-xs font-semibold mb-1">Currency</label>
              <select
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
                className="input-nexora"
              >
                <option>PKR</option>
                <option>USD</option>
                <option>EUR</option>
                <option>GBP</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Project Cost / Price</label>
              <input
                type="number"
                min={0}
                value={revenue}
                onChange={(e) => setRevenue(e.target.value)}
                className="input-nexora"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Service Charges</label>
              <input
                type="number"
                min={0}
                value={serviceCharges}
                onChange={(e) => setServiceCharges(e.target.value)}
                className="input-nexora"
              />
            </div>
            <div className="rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 px-3 py-2 text-xs font-bold text-emerald-700 dark:text-emerald-300">
              Net Profit: {currency}{" "}
              {((Number(revenue) || 0) - (Number(serviceCharges) || 0)).toLocaleString()}
            </div>
          </div>
        )}

        <div>
          <label className="block text-xs font-semibold mb-1">Notes</label>
          <textarea
            rows={2}
            value={details}
            onChange={(e) => setDetails(e.target.value)}
            placeholder="Optional notes..."
            className="input-nexora"
          />
        </div>

        <button type="submit" disabled={saving} className="btn-nexora !text-xs disabled:opacity-50">
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
          {saving ? "Saving & Locking Schedule..." : "Save Work & Schedule Exact Email Reminder"}
        </button>
      </form>

      {/* Tasks List */}
      {loading ? (
        <div className="glass-panel rounded-2xl p-8 text-center text-xs text-slate-500">
          Loading your private tasks...
        </div>
      ) : filteredTasks.length === 0 ? (
        <div className="glass-panel rounded-2xl p-8 text-center text-xs text-slate-500">
          No {role} tasks saved yet. Set your deadline and exact reminder time above — reminders match your live clock ({timezone}).
        </div>
      ) : (
        <div className="space-y-3">
          {filteredTasks.map((t) => {
            const netProfit = (t.revenue || 0) - (t.service_charges || 0);
            const isPast = new Date(t.deadline_at).getTime() < nowMs;
            const remDiff = new Date(t.reminder_scheduled_for).getTime() - nowMs;

            return (
              <div
                key={t.id}
                className={`glass-panel rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                  t.status === "completed" ? "opacity-70" : ""
                }`}
              >
                <div className="space-y-1.5 min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2 text-[11px]">
                    <span
                      className={`rounded-full px-2.5 py-0.5 font-bold ${
                        t.status === "completed"
                          ? "bg-emerald-100 text-emerald-700"
                          : isPast
                          ? "bg-rose-100 text-rose-700"
                          : "bg-blue-50 text-blue-700"
                      }`}
                    >
                      <Clock className="w-3 h-3 inline mr-1" />
                      {t.status === "completed" ? "Completed" : isPast ? "Overdue" : "Pending"}
                    </span>
                    <span className="text-slate-600 dark:text-slate-300 flex items-center gap-1">
                      <Calendar className="w-3 h-3" />
                      Due: {formatInTz(t.deadline_at, timezone)}
                    </span>
                    <span className="rounded-full bg-violet-50 dark:bg-violet-950/60 px-2.5 py-0.5 text-[10px] font-semibold text-violet-700 dark:text-cyan-300">
                      Reminder:{" "}
                      {t.reminder_status === "sent"
                        ? `Sent ✓ (${t.reminder_sent_at ? formatInTz(t.reminder_sent_at, timezone) : "Delivered"})`
                        : t.reminder_status === "skipped"
                        ? "Skipped"
                        : t.reminder_status === "failed"
                        ? "Delivery Failed — Tap Send Now"
                        : remDiff > 0
                        ? `In ${formatDuration(remDiff)} (${formatInTz(t.reminder_scheduled_for, timezone)})`
                        : "Sending now..."}
                    </span>
                  </div>

                  <h3
                    className={`text-sm font-bold text-slate-900 dark:text-white ${
                      t.status === "completed" ? "line-through" : ""
                    }`}
                  >
                    {t.title}
                  </h3>
                  {t.subtitle && (
                    <p className="text-xs font-medium text-violet-700 dark:text-cyan-300">
                      {t.subtitle}
                    </p>
                  )}
                  {t.notes && <p className="text-xs text-slate-600 dark:text-slate-300">{t.notes}</p>}
                  {t.role === "freelancer" && (
                    <div className="flex flex-wrap gap-3 text-xs pt-1">
                      <span>
                        Price: <strong>{t.currency} {t.revenue.toLocaleString()}</strong>
                      </span>
                      <span>
                        Charges: <strong>{t.currency} {t.service_charges.toLocaleString()}</strong>
                      </span>
                      <span className="text-emerald-600 font-bold">
                        Profit: {t.currency} {netProfit.toLocaleString()}
                      </span>
                    </div>
                  )}

                  {editingId === t.id && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2">
                      <div>
                        <label className="block text-[10px] font-semibold mb-0.5">Deadline ({timezone})</label>
                        <input
                          type="datetime-local"
                          value={editDeadlineLocal}
                          onChange={(e) => setEditDeadlineLocal(e.target.value)}
                          className="input-nexora !py-1.5 !text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-semibold mb-0.5">Reminder Time ({timezone})</label>
                        <input
                          type="datetime-local"
                          value={editReminderLocal}
                          onChange={(e) => setEditReminderLocal(e.target.value)}
                          className="input-nexora !py-1.5 !text-xs"
                        />
                      </div>
                      <div className="sm:col-span-2 flex flex-wrap gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() =>
                            updateTask(t.id, {
                              deadlineAt: parseDateTimeLocalInTz(editDeadlineLocal, timezone).toISOString(),
                              reminderAt: parseDateTimeLocalInTz(editReminderLocal, timezone).toISOString(),
                            })
                          }
                          className="btn-nexora !py-1.5 !px-3 !text-xs"
                        >
                          Save Schedule
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          className="btn-glass !py-1.5 !px-3 !text-xs"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {t.status === "pending" && (
                    <button
                      type="button"
                      disabled={sendingId === t.id}
                      onClick={() => sendReminderNow(t)}
                      className="btn-glass !py-1.5 !px-3 !text-xs"
                      title="Send reminder email immediately"
                    >
                      {sendingId === t.id ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Send className="w-3.5 h-3.5 text-violet-600" />
                      )}
                      Send Now
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setEditingId(t.id);
                      setEditDeadlineLocal(toDateTimeLocalInTz(new Date(t.deadline_at).getTime(), timezone));
                      setEditReminderLocal(
                        toDateTimeLocalInTz(new Date(t.reminder_scheduled_for).getTime(), timezone)
                      );
                    }}
                    className="btn-glass !py-1.5 !px-3 !text-xs"
                    title="Edit Deadline & Reminder Time"
                  >
                    <Edit3 className="w-3.5 h-3.5" /> Edit Time
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      updateTask(t.id, { status: t.status === "completed" ? "pending" : "completed" })
                    }
                    className="btn-glass !py-1.5 !px-3 !text-xs"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                    {t.status === "completed" ? "Reopen" : "Done"}
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteTask(t.id)}
                    className="p-2 text-rose-500 hover:bg-rose-50 rounded-xl"
                    title="Delete task and cancel reminder"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
