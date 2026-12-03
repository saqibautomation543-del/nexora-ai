import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { computeReminderScheduleIso, DbTask, getDb, updateUserSettings } from "@/lib/db";
import { dispatchReminderForTask } from "@/lib/reminderScheduler";
import { resolveVerifiedSessionUser } from "@/lib/sessionUser";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const user = await resolveVerifiedSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const db = getDb();
  const tasks = db
    .prepare("SELECT * FROM user_tasks WHERE user_id = ? ORDER BY deadline_at ASC")
    .all(user.id) as unknown as DbTask[];

  return NextResponse.json({ tasks });
}

export async function POST(req: NextRequest) {
  let user = await resolveVerifiedSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const title = typeof body?.title === "string" ? body.title.trim().slice(0, 160) : "";
    const subtitle = typeof body?.subtitle === "string" ? body.subtitle.trim().slice(0, 160) : "";
    const notes = typeof body?.notes === "string" ? body.notes.trim().slice(0, 1500) : "";
    const role = body?.role === "teacher" || body?.role === "freelancer" ? body.role : "student";
    const deadlineRaw = typeof body?.deadlineAt === "string" ? body.deadlineAt : "";
    const reminderRaw = typeof body?.reminderAt === "string" ? body.reminderAt : "";
    const timezone = typeof body?.timezone === "string" ? body.timezone.trim().slice(0, 64) : "";

    const parsedDeadline = new Date(deadlineRaw);
    const parsedReminder = reminderRaw ? new Date(reminderRaw) : null;

    if (!title) {
      return NextResponse.json({ error: "Task title is required." }, { status: 400 });
    }
    if (!deadlineRaw || Number.isNaN(parsedDeadline.getTime())) {
      return NextResponse.json({ error: "A valid deadline date and time is required." }, { status: 400 });
    }
    if (parsedReminder && Number.isNaN(parsedReminder.getTime())) {
      return NextResponse.json({ error: "Please select a valid reminder date and time." }, { status: 400 });
    }

    if (timezone && timezone !== user.timezone) {
      user = updateUserSettings(user.id, { timezone }) || user;
    }

    const deadlineIso = parsedDeadline.toISOString();
    const reminderScheduledFor = parsedReminder
      ? parsedReminder.toISOString()
      : computeReminderScheduleIso(deadlineIso);

    const currency = typeof body?.currency === "string" ? body.currency.slice(0, 8) : "PKR";
    const revenue = Math.max(0, Number(body?.revenue) || 0);
    const serviceCharges = Math.max(0, Number(body?.serviceCharges) || 0);
    const now = new Date().toISOString();
    const id = crypto.randomUUID();

    const db = getDb();
    db.prepare(
      `INSERT INTO user_tasks (
         id, user_id, role, title, subtitle, deadline_at, notes, status,
         currency, revenue, service_charges, reminder_scheduled_for,
         reminder_sent_at, reminder_status, reminder_attempts, reminder_last_error,
         deadline_alert_sent_at, deadline_alert_status,
         created_at, updated_at
       ) VALUES (?, ?, ?, ?, ?, ?, ?, 'pending', ?, ?, ?, ?, NULL, 'scheduled', 0, NULL, NULL, 'scheduled', ?, ?)`
    ).run(
      id,
      user.id,
      role,
      title,
      subtitle,
      deadlineIso,
      notes,
      currency,
      revenue,
      serviceCharges,
      reminderScheduledFor,
      now,
      now
    );

    let task = db
      .prepare("SELECT * FROM user_tasks WHERE id = ? AND user_id = ?")
      .get(id, user.id) as unknown as DbTask;

    const nowMs = Date.now();
    const reminderMs = new Date(reminderScheduledFor).getTime();
    const deadlineMs = parsedDeadline.getTime();

    let immediateReminderSent = false;
    if (deadlineMs <= nowMs + 10_000) {
      const res = await dispatchReminderForTask(task, user, { alertType: "deadline_reached" });
      immediateReminderSent = res.sent;
      task = db
        .prepare("SELECT * FROM user_tasks WHERE id = ? AND user_id = ?")
        .get(id, user.id) as unknown as DbTask;
    } else if (reminderMs <= nowMs + 10_000) {
      const res = await dispatchReminderForTask(task, user, { alertType: "reminder" });
      immediateReminderSent = res.sent;
      task = db
        .prepare("SELECT * FROM user_tasks WHERE id = ? AND user_id = ?")
        .get(id, user.id) as unknown as DbTask;
    }

    return NextResponse.json({ task, immediateReminderSent }, { status: 201 });
  } catch (err) {
    console.error("[NEXORA Tasks] Create task error:", err);
    return NextResponse.json({ error: "Could not save your task. Please try again." }, { status: 400 });
  }
}
