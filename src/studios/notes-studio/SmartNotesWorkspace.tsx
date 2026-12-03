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
  deadline_alert_sent_at?: string | null;
  deadline_alert_status?: "scheduled" | "sent" | "skipped" | "failed";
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

export function SmartNotesWorkspace() {
  const { data: session } = useSession();
  const userEmail = session?.user?.email?.toLowerCase() || "";

  const [role, setRole] = useState<RoleTab>("student");
  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [banner, setBanner] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  // Live clock & one-time saved user timezone
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [emailNotifications, setEmailNotifications] = useState(true);
  const [timezone, setTimezone] = useState("Asia/Karachi");
  const [tzLocked, setTzLocked] = useState(false);
  const [editingTz, setEditingTz] = useState(false);

  // Simple clean form: Work Title + Details + Remind Time + Final Deadline
  const [title, setTitle] = useState("");
  const [subtitle, setSubtitle] = useState("");
  const [reminderLocal, setReminderLocal] = useState(() =>
    toDateTimeLocalInTz(Date.now() + 30 * 60 * 1000, "Asia/Karachi")
  );
  const [deadlineLocal, setDeadlineLocal] = useState(() =>
    toDateTimeLocalInTz(Date.now() + 24 * 60 * 60 * 1000, "Asia/Karachi")
  );
  const [details, setDetails] = useState("");
  const [currency, setCurrency] = useState("PKR");
  const [revenue, setRevenue] = useState("");
  const [serviceCharges, setServiceCharges] = useState("");

  // Inline edit state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editReminderLocal, setEditReminderLocal] = useState("");
  const [editDeadlineLocal, setEditDeadlineLocal] = useState("");

  const tasksRef = useRef<TaskItem[]>([]);
  tasksRef.current = tasks;
  const tickingRef = useRef(false);

  const storageKey = userEmail ? `nexora_tasks_v2_${userEmail}` : "";
  const tzStorageKey = userEmail ? `nexora_tz_locked_${userEmail}` : "nexora_tz_locked_default";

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

  // 1-second live clock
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
              text: `Automatic NEXORA AI priority email delivered to ${userEmail || "your inbox"}!`,
            });
          }
        }
      } catch {
        // Ignore transient network errors
      } finally {
        tickingRef.current = false;
      }
    },
    [persistLocalTasks, timezone, userEmail]
  );

  // Initial load: auto-save user timezone once + sync tasks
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
          setReminderLocal(toDateTimeLocalInTz(now + 30 * 60 * 1000, activeTz));
          setDeadlineLocal(toDateTimeLocalInTz(now + 24 * 60 * 60 * 1000, activeTz));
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

  // Background 15s check + instant trigger at exact Remind Time OR exact Deadline Time
  useEffect(() => {
    const interval = setInterval(() => {
      runServerTick();
    }, 15_000);
    return () => clearInterval(interval);
  }, [runServerTick]);

  useEffect(() => {
    const hasDueRightNow = tasks.some((t) => {
      if (t.status !== "pending") return false;
      const remindDue =
        t.reminder_status === "scheduled" &&
        !t.reminder_sent_at &&
        new Date(t.reminder_scheduled_for).getTime() <= nowMs &&
        new Date(t.deadline_at).getTime() > nowMs;
      const deadlineDue =
        (t.deadline_alert_status || "scheduled") === "scheduled" &&
        !t.deadline_alert_sent_at &&
        new Date(t.deadline_at).getTime() <= nowMs;
      return remindDue || deadlineDue;
    });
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
    setReminderLocal(toDateTimeLocalInTz(now + 30 * 60 * 1000, nextTz));
    setDeadlineLocal(toDateTimeLocalInTz(now + 24 * 60 * 60 * 1000, nextTz));
    setBanner({
      type: "ok",
      text: `Your timezone (${nextTz}) is saved. All automatic reminders follow this live time.`,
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
        ? "Automatic NEXORA AI email alerts enabled."
        : "Automatic email alerts paused.",
    });
  };

  const addTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !reminderLocal || !deadlineLocal) return;
    setSaving(true);
    setBanner(null);
    try {
      const reminderDate = parseDateTimeLocalInTz(reminderLocal, timezone);
      const deadlineDate = parseDateTimeLocalInTz(deadlineLocal, timezone);

      if (Number.isNaN(reminderDate.getTime()) || Number.isNaN(deadlineDate.getTime())) {
        throw new Error("Please select valid Remind Time and Deadline Time.");
      }

      const res = await fetch("/api/tasks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          role,
          title: title.trim(),
          subtitle: subtitle.trim(),
          reminderAt: reminderDate.toISOString(),
          deadlineAt: deadlineDate.toISOString(),
          timezone,
          notes: details.trim(),
          currency,
          revenue: role === "freelancer" ? Number(revenue) || 0 : 0,
          serviceCharges: role === "freelancer" ? Number(serviceCharges) || 0 : 0,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not save task.");

      const nextList = [...tasks, data.task].sort((a, b) =>
        a.deadline_at.localeCompare(b.deadline_at)
      );
      persistLocalTasks(nextList);

      setTitle("");
      setSubtitle("");
      setDetails("");
      setRevenue("");
      setServiceCharges("");
      setBanner({
        type: "ok",
        text: data.immediateReminderSent
          ? `Saved! Priority email from NEXORA AI sent to ${userEmail}.`
          : `Saved! NEXORA AI will automatically email ${userEmail} at your Remind Time (${formatInTz(
              data.task.reminder_scheduled_for,
              timezone
            )}) and again when your Deadline meets (${formatInTz(data.task.deadline_at, timezone)}).`,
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
    } else if (!res.ok) {
      setBanner({
        type: "err",
        text: data.error || "Could not update task.",
      });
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
      {/* Clean Header: Automatic 2-Stage Email Status + One-Time Live Time Bar */}
      <div className="glass-panel rounded-2xl p-4 sm:p-5 space-y-3.5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-violet-100 dark:bg-violet-950/60 text-violet-700 dark:text-cyan-300">
              <BellRing className="w-5 h-5" />
            </div>
            <div className="text-xs space-y-1">
              <p className="font-bold text-slate-900 dark:text-white">
                Automatic NEXORA AI Priority Email Alerts Active
              </p>
              <p className="text-slate-500">
                Auto-sends to{" "}
                <strong className="text-slate-800 dark:text-slate-200">
                  {session?.user?.email || "your inbox"}
                </strong>{" "}
                at your saved <strong>Remind Time</strong> &amp; automatically <strong>when Deadline meets</strong>.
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
              Auto Email Enabled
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

        <div className="rounded-xl bg-slate-50/90 dark:bg-slate-900/60 border border-slate-200/70 dark:border-slate-800 px-3.5 py-2 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 font-bold text-violet-700 dark:text-cyan-300">
              <Clock className="w-3.5 h-3.5" />
              Live Time:
            </span>
            <span className="font-mono font-bold text-slate-900 dark:text-white">
              {liveTimeDisplay}
            </span>
            <span className="text-slate-500 inline-flex items-center gap-1">
              <Globe className="w-3.5 h-3.5" />
              {timezone}
              {tzLocked && (
                <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-emerald-600 dark:text-emerald-400">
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
                Set Timezone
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

      {/* Simple & Clean Add Form */}
      <form onSubmit={addTask} className="glass-panel rounded-2xl p-5 space-y-4">
        <h2 className="text-sm font-bold text-slate-900 dark:text-white">
          {role === "student" && "Add Assignment — Auto Remind & Deadline Email"}
          {role === "teacher" && "Add Class / Activity — Auto Remind & Deadline Email"}
          {role === "freelancer" && "Add Client Project — Profit & Auto Deadline Email"}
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
              Remind Time (Auto Email #1)
            </label>
            <input
              required
              type="datetime-local"
              value={reminderLocal}
              onChange={(e) => setReminderLocal(e.target.value)}
              className="input-nexora"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1">
              Deadline Time (Auto Email #2 When Deadline Meets)
            </label>
            <input
              required
              type="datetime-local"
              value={deadlineLocal}
              onChange={(e) => setDeadlineLocal(e.target.value)}
              className="input-nexora"
            />
          </div>
        </div>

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
          {saving ? "Saving..." : "Save & Enable Auto Email Reminders"}
        </button>
      </form>

      {/* Tasks List */}
      {loading ? (
        <div className="glass-panel rounded-2xl p-8 text-center text-xs text-slate-500">
          Loading your saved tasks...
        </div>
      ) : filteredTasks.length === 0 ? (
        <div className="glass-panel rounded-2xl p-8 text-center text-xs text-slate-500">
          No {role} tasks yet. Add your Remind Time and Deadline above — NEXORA AI will email you automatically!
        </div>
      ) : (
        <div className="space-y-3">
          {filteredTasks.map((t) => {
            const netProfit = (t.revenue || 0) - (t.service_charges || 0);
            const isDeadlineMet = new Date(t.deadline_at).getTime() <= nowMs;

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
                          : isDeadlineMet
                          ? "bg-rose-100 text-rose-700"
                          : "bg-blue-50 text-blue-700"
                      }`}
                    >
                      <Clock className="w-3 h-3 inline mr-1" />
                      {t.status === "completed" ? "Completed" : isDeadlineMet ? "Deadline Met" : "Active"}
                    </span>

                    <span className="rounded-full bg-violet-50 dark:bg-violet-950/60 px-2.5 py-0.5 text-[10px] font-semibold text-violet-700 dark:text-cyan-300">
                      Remind Email:{" "}
                      {t.reminder_status === "sent"
                        ? "Sent ✓"
                        : formatInTz(t.reminder_scheduled_for, timezone)}
                    </span>

                    <span className="rounded-full bg-cyan-50 dark:bg-cyan-950/60 px-2.5 py-0.5 text-[10px] font-semibold text-cyan-800 dark:text-cyan-200 flex items-center gap-1">
                      <Calendar className="w-3 h-3" />
                      Deadline Email:{" "}
                      {t.deadline_alert_status === "sent"
                        ? "Sent ✓"
                        : formatInTz(t.deadline_at, timezone)}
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
                        <label className="block text-[10px] font-semibold mb-0.5">Remind Time</label>
                        <input
                          type="datetime-local"
                          value={editReminderLocal}
                          onChange={(e) => setEditReminderLocal(e.target.value)}
                          className="input-nexora !py-1.5 !text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-semibold mb-0.5">Deadline Time</label>
                        <input
                          type="datetime-local"
                          value={editDeadlineLocal}
                          onChange={(e) => setEditDeadlineLocal(e.target.value)}
                          className="input-nexora !py-1.5 !text-xs"
                        />
                      </div>
                      <div className="sm:col-span-2 flex flex-wrap gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() =>
                            updateTask(t.id, {
                              reminderAt: parseDateTimeLocalInTz(editReminderLocal, timezone).toISOString(),
                              deadlineAt: parseDateTimeLocalInTz(editDeadlineLocal, timezone).toISOString(),
                            })
                          }
                          className="btn-nexora !py-1.5 !px-3 !text-xs"
                        >
                          Save Time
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
                  <button
                    type="button"
                    onClick={() => {
                      setEditingId(t.id);
                      setEditReminderLocal(
                        toDateTimeLocalInTz(new Date(t.reminder_scheduled_for).getTime(), timezone)
                      );
                      setEditDeadlineLocal(
                        toDateTimeLocalInTz(new Date(t.deadline_at).getTime(), timezone)
                      );
                    }}
                    className="btn-glass !py-1.5 !px-3 !text-xs"
                    title="Edit Remind & Deadline Time"
                  >
                    <Edit3 className="w-3.5 h-3.5" /> Edit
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
                    title="Delete task"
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
