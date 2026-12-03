"use client";

import React, { useEffect, useMemo, useState } from "react";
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

function defaultTomorrowDateTimeLocal(): string {
  const d = new Date(Date.now() + 26 * 60 * 60 * 1000);
  d.setMinutes(0, 0, 0);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:00`;
}

function toDateTimeLocalValue(iso: string): string {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function SmartNotesWorkspace() {
  const { data: session } = useSession();
  const [role, setRole] = useState<RoleTab>("student");
  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [banner, setBanner] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  // User notification preferences (persisted in SQLite users table)
  const [emailNotifications, setEmailNotifications] = useState(true);
  const [timezone, setTimezone] = useState("Asia/Karachi");

  // New task form
  const [title, setTitle] = useState("");
  const [subtitle, setSubtitle] = useState("");
  const [deadlineLocal, setDeadlineLocal] = useState(defaultTomorrowDateTimeLocal());
  const [details, setDetails] = useState("");
  const [currency, setCurrency] = useState("PKR");
  const [revenue, setRevenue] = useState("");
  const [serviceCharges, setServiceCharges] = useState("");

  // Inline deadline edit state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDeadlineLocal, setEditDeadlineLocal] = useState("");

  const fetchAll = async () => {
    setLoading(true);
    try {
      const [tasksRes, meRes] = await Promise.all([fetch("/api/tasks"), fetch("/api/user/me")]);
      if (tasksRes.ok) {
        const d = await tasksRes.json();
        setTasks(d.tasks || []);
      }
      if (meRes.ok) {
        const u = await meRes.json();
        setEmailNotifications(Boolean(u.emailNotificationsEnabled));
        if (u.timezone) setTimezone(u.timezone);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAll();
  }, []);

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
        ? "Automatic 24-hour email reminders enabled for your verified email."
        : "Automatic email reminders paused for your account.",
    });
  };

  const addTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !deadlineLocal) return;
    setSaving(true);
    setBanner(null);
    try {
      const res = await fetch("/api/tasks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          role,
          title: title.trim(),
          subtitle: subtitle.trim(),
          deadlineAt: new Date(deadlineLocal).toISOString(),
          notes: details.trim(),
          currency,
          revenue: role === "freelancer" ? Number(revenue) || 0 : 0,
          serviceCharges: role === "freelancer" ? Number(serviceCharges) || 0 : 0,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not create task.");
      setTasks((prev) =>
        [...prev, data.task].sort((a, b) => a.deadline_at.localeCompare(b.deadline_at))
      );
      setTitle("");
      setSubtitle("");
      setDetails("");
      setRevenue("");
      setServiceCharges("");
      setBanner({
        type: "ok",
        text: data.immediateReminderSent
          ? "Task saved! Because the deadline is less than 24 hours away, an immediate reminder email was sent."
          : "Task saved! An automatic email reminder is scheduled 24 hours before the deadline.",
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
    if (res.ok) {
      const data = await res.json();
      setTasks((prev) =>
        prev
          .map((t) => (t.id === id ? data.task : t))
          .sort((a, b) => a.deadline_at.localeCompare(b.deadline_at))
      );
      setEditingId(null);
    }
  };

  const deleteTask = async (id: string) => {
    const res = await fetch(`/api/tasks/${id}`, { method: "DELETE" });
    if (res.ok) {
      setTasks((prev) => prev.filter((t) => t.id !== id));
    }
  };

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
      {/* Authenticated User Reminder Status Bar */}
      <div className="glass-panel rounded-2xl p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-violet-100 dark:bg-violet-950/60 text-violet-700 dark:text-cyan-300">
            <BellRing className="w-5 h-5" />
          </div>
          <div className="text-xs space-y-0.5">
            <p className="font-bold text-slate-900 dark:text-white">
              Persistent 24-Hour Automatic Email Scheduler Active
            </p>
            <p className="text-slate-500">
              Reminders deliver automatically to your verified email (
              <strong className="text-slate-800 dark:text-slate-200">{session?.user?.email}</strong> · {timezone}) even when your browser is closed.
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
            onClick={() => downloadText(JSON.stringify(tasks, null, 2), "nexora-my-tasks.json", "application/json")}
            className="btn-glass !py-2 !px-3 !text-xs"
          >
            <Download className="w-3.5 h-3.5" /> Export JSON
          </button>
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
          {banner.type === "ok" ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <AlertCircle className="w-4 h-4 shrink-0" />}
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
            { label: "Today's Net Profit", val: `${currency} ${freelancerStats.todayProfit.toLocaleString()}`, color: "text-emerald-600" },
            { label: "Weekly Profit (7 Days)", val: `${currency} ${freelancerStats.weeklyProfit.toLocaleString()}`, color: "text-blue-600" },
            { label: "Monthly Net Profit", val: `${currency} ${freelancerStats.monthlyProfit.toLocaleString()}`, color: "text-violet-700 dark:text-cyan-300" },
            { label: "Total Revenue / Charges", val: `${freelancerStats.totalRevenue.toLocaleString()} / -${freelancerStats.totalCharges.toLocaleString()}`, color: "text-slate-900 dark:text-white" },
          ].map((stat) => (
            <div key={stat.label} className="glass-panel rounded-2xl p-4 text-center">
              <p className="text-[11px] font-medium text-slate-500">{stat.label}</p>
              <p className={`font-display text-xl sm:text-2xl font-extrabold mt-1 ${stat.color}`}>{stat.val}</p>
            </div>
          ))}
        </div>
      )}

      {/* Add Task Form */}
      <form onSubmit={addTask} className="glass-panel rounded-2xl p-5 space-y-4">
        <h2 className="text-sm font-bold text-slate-900 dark:text-white">
          {role === "student" && "Add Student Assignment & Exact Deadline"}
          {role === "teacher" && "Add Teacher Class Topic, Activity & Student Reminder"}
          {role === "freelancer" && "Add Freelance Client Project, Cost, Service Charges & Profit"}
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-semibold mb-1">
              {role === "student" ? "Assignment Name" : role === "teacher" ? "Class Topic / Paper / Activity" : "Project Title"}
            </label>
            <input required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Enter title..." className="input-nexora" />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">
              {role === "student" ? "Course / Subject" : role === "teacher" ? "Class / Student to Remember" : "Client Name"}
            </label>
            <input value={subtitle} onChange={(e) => setSubtitle(e.target.value)} placeholder="Enter details..." className="input-nexora" />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Deadline Date &amp; Time</label>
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
              <select value={currency} onChange={(e) => setCurrency(e.target.value)} className="input-nexora">
                <option>PKR</option><option>USD</option><option>EUR</option><option>GBP</option>
              </select>
            </div>
            <div><label className="block text-xs font-semibold mb-1">Project Cost / Price</label><input type="number" min={0} value={revenue} onChange={(e) => setRevenue(e.target.value)} className="input-nexora" /></div>
            <div><label className="block text-xs font-semibold mb-1">Service Charges</label><input type="number" min={0} value={serviceCharges} onChange={(e) => setServiceCharges(e.target.value)} className="input-nexora" /></div>
            <div className="rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 px-3 py-2 text-xs font-bold text-emerald-700 dark:text-emerald-300">
              Net Profit: {currency} {((Number(revenue) || 0) - (Number(serviceCharges) || 0)).toLocaleString()}
            </div>
          </div>
        )}

        <div>
          <label className="block text-xs font-semibold mb-1">Notes</label>
          <textarea rows={2} value={details} onChange={(e) => setDetails(e.target.value)} placeholder="Optional notes..." className="input-nexora" />
        </div>

        <button type="submit" disabled={saving} className="btn-nexora !text-xs disabled:opacity-50">
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
          {saving ? "Saving & Scheduling Reminder..." : "Save Task & Schedule 24h Email Reminder"}
        </button>
      </form>

      {/* Tasks List */}
      {loading ? (
        <div className="glass-panel rounded-2xl p-8 text-center text-xs text-slate-500">
          Loading your private tasks...
        </div>
      ) : filteredTasks.length === 0 ? (
        <div className="glass-panel rounded-2xl p-8 text-center text-xs text-slate-500">
          No {role} tasks saved yet. Every task you add is privately owned by your account and gets an automatic 24-hour email reminder.
        </div>
      ) : (
        <div className="space-y-3">
          {filteredTasks.map((t) => {
            const netProfit = (t.revenue || 0) - (t.service_charges || 0);
            const isPast = new Date(t.deadline_at).getTime() < Date.now();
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
                      {new Date(t.deadline_at).toLocaleString()}
                    </span>
                    <span className="rounded-full bg-violet-50 dark:bg-violet-950/60 px-2 py-0.5 text-[10px] font-semibold text-violet-700 dark:text-cyan-300">
                      Reminder:{" "}
                      {t.reminder_status === "sent"
                        ? "Sent ✓"
                        : t.reminder_status === "skipped"
                        ? "Skipped"
                        : t.reminder_status === "failed"
                        ? "Delivery Failed"
                        : `Scheduled (${new Date(t.reminder_scheduled_for).toLocaleString()})`}
                    </span>
                  </div>

                  <h3 className={`text-sm font-bold text-slate-900 dark:text-white ${t.status === "completed" ? "line-through" : ""}`}>
                    {t.title}
                  </h3>
                  {t.subtitle && <p className="text-xs font-medium text-violet-700 dark:text-cyan-300">{t.subtitle}</p>}
                  {t.notes && <p className="text-xs text-slate-600 dark:text-slate-300">{t.notes}</p>}
                  {t.role === "freelancer" && (
                    <div className="flex flex-wrap gap-3 text-xs pt-1">
                      <span>Price: <strong>{t.currency} {t.revenue.toLocaleString()}</strong></span>
                      <span>Charges: <strong>{t.currency} {t.service_charges.toLocaleString()}</strong></span>
                      <span className="text-emerald-600 font-bold">Profit: {t.currency} {netProfit.toLocaleString()}</span>
                    </div>
                  )}

                  {editingId === t.id && (
                    <div className="flex flex-wrap items-center gap-2 pt-2">
                      <input
                        type="datetime-local"
                        value={editDeadlineLocal}
                        onChange={(e) => setEditDeadlineLocal(e.target.value)}
                        className="input-nexora !py-1.5 !text-xs w-56"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          updateTask(t.id, { deadlineAt: new Date(editDeadlineLocal).toISOString() })
                        }
                        className="btn-nexora !py-1.5 !px-3 !text-xs"
                      >
                        Update Deadline
                      </button>
                      <button type="button" onClick={() => setEditingId(null)} className="btn-glass !py-1.5 !px-3 !text-xs">
                        Cancel
                      </button>
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingId(t.id);
                      setEditDeadlineLocal(toDateTimeLocalValue(t.deadline_at));
                    }}
                    className="btn-glass !py-1.5 !px-3 !text-xs"
                    title="Edit Deadline"
                  >
                    <Edit3 className="w-3.5 h-3.5" /> Edit Date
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
