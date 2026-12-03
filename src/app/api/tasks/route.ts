import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { computeReminderScheduleIso, DbTask, findUserById, getDb } from "@/lib/db";
import { dispatchReminderForTask } from "@/lib/reminderScheduler";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const session = await getServerSession(authOptions);
  const userId = (session?.user as { id?: string } | undefined)?.id;
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const db = getDb();
  const tasks = db
    .prepare("SELECT * FROM user_tasks WHERE user_id = ? ORDER BY deadline_at ASC")
    .all(userId) as unknown as DbTask[];

  return NextResponse.json({ tasks });
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  const userId = (session?.user as { id?: string } | undefined)?.id;
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const user = findUserById(userId);
  if (!user || user.email_verified !== 1) {
    return NextResponse.json({ error: "Verified account required." }, { status: 403 });
  }

  try {
    const body = await req.json();
    const title = typeof body?.title === "string" ? body.title.trim().slice(0, 160) : "";
    const subtitle = typeof body?.subtitle === "string" ? body.subtitle.trim().slice(0, 160) : "";
    const notes = typeof body?.notes === "string" ? body.notes.trim().slice(0, 1500) : "";
    const role = body?.role === "teacher" || body?.role === "freelancer" ? body.role : "student";
    const deadlineRaw = typeof body?.deadlineAt === "string" ? body.deadlineAt : "";
    const parsedDeadline = new Date(deadlineRaw);

    if (!title) {
      return NextResponse.json({ error: "Task title is required." }, { status: 400 });
    }
    if (!deadlineRaw || Number.isNaN(parsedDeadline.getTime())) {
      return NextResponse.json({ error: "A valid deadline date and time is required." }, { status: 400 });
    }

    const deadlineIso = parsedDeadline.toISOString();
    const reminderScheduledFor = computeReminderScheduleIso(deadlineIso);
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
         created_at, updated_at
       ) VALUES (?, ?, ?, ?, ?, ?, ?, 'pending', ?, ?, ?, ?, NULL, 'scheduled', 0, NULL, ?, ?)`
    ).run(
      id,
      userId,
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

    let task = db.prepare("SELECT * FROM user_tasks WHERE id = ? AND user_id = ?").get(id, userId) as unknown as DbTask;

    // Handle deadlines created less than 24 hours in advance: send ONE immediate reminder
    const msUntilDeadline = parsedDeadline.getTime() - Date.now();
    let immediateReminderSent = false;
    if (msUntilDeadline > 0 && msUntilDeadline <= 24 * 60 * 60 * 1000) {
      const res = await dispatchReminderForTask(task, user);
      immediateReminderSent = res.sent;
      task = db.prepare("SELECT * FROM user_tasks WHERE id = ? AND user_id = ?").get(id, userId) as unknown as DbTask;
    }

    return NextResponse.json({ task, immediateReminderSent }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Invalid task payload." }, { status: 400 });
  }
}
