import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { computeReminderScheduleIso, DbTask, findUserById, getDb } from "@/lib/db";
import { dispatchReminderForTask } from "@/lib/reminderScheduler";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession(authOptions);
  const userId = (session?.user as { id?: string } | undefined)?.id;
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const db = getDb();
  const existing = db
    .prepare("SELECT * FROM user_tasks WHERE id = ? AND user_id = ?")
    .get(id, userId) as unknown as DbTask | undefined;

  if (!existing) {
    return NextResponse.json({ error: "Task not found or access denied." }, { status: 404 });
  }

  const body = await req.json();
  const now = new Date().toISOString();

  const nextTitle =
    typeof body?.title === "string" && body.title.trim() ? body.title.trim().slice(0, 160) : existing.title;
  const nextSubtitle =
    typeof body?.subtitle === "string" ? body.subtitle.trim().slice(0, 160) : existing.subtitle;
  const nextNotes =
    typeof body?.notes === "string" ? body.notes.trim().slice(0, 1500) : existing.notes;
  const nextStatus: DbTask["status"] =
    body?.status === "completed" || body?.status === "cancelled" || body?.status === "pending"
      ? body.status
      : existing.status;

  let nextDeadline = existing.deadline_at;
  let nextReminderScheduled = existing.reminder_scheduled_for;
  let nextReminderSent = existing.reminder_sent_at;
  let nextReminderStatus = existing.reminder_status;
  let nextAttempts = existing.reminder_attempts;

  const deadlineChanged =
    typeof body?.deadlineAt === "string" &&
    !Number.isNaN(new Date(body.deadlineAt).getTime()) &&
    new Date(body.deadlineAt).toISOString() !== existing.deadline_at;

  if (deadlineChanged) {
    nextDeadline = new Date(body.deadlineAt).toISOString();
    nextReminderScheduled = computeReminderScheduleIso(nextDeadline);
    nextReminderSent = null;
    nextReminderStatus = nextStatus === "pending" ? "scheduled" : "skipped";
    nextAttempts = 0;
  }

  if (nextStatus === "completed" || nextStatus === "cancelled") {
    if (!nextReminderSent) nextReminderStatus = "skipped";
  } else if (nextStatus === "pending" && !nextReminderSent) {
    nextReminderStatus = "scheduled";
  }

  db.prepare(
    `UPDATE user_tasks
     SET title = ?, subtitle = ?, notes = ?, status = ?, deadline_at = ?,
         reminder_scheduled_for = ?, reminder_sent_at = ?, reminder_status = ?,
         reminder_attempts = ?, updated_at = ?
     WHERE id = ? AND user_id = ?`
  ).run(
    nextTitle,
    nextSubtitle,
    nextNotes,
    nextStatus,
    nextDeadline,
    nextReminderScheduled,
    nextReminderSent,
    nextReminderStatus,
    nextAttempts,
    now,
    id,
    userId
  );

  let updated = db
    .prepare("SELECT * FROM user_tasks WHERE id = ? AND user_id = ?")
    .get(id, userId) as unknown as DbTask;

  // If deadline changed to <24h away on a pending task, send one immediate reminder
  if (deadlineChanged && nextStatus === "pending") {
    const msLeft = new Date(nextDeadline).getTime() - Date.now();
    if (msLeft > 0 && msLeft <= 24 * 60 * 60 * 1000) {
      const user = findUserById(userId);
      if (user) {
        await dispatchReminderForTask(updated, user);
        updated = db
          .prepare("SELECT * FROM user_tasks WHERE id = ? AND user_id = ?")
          .get(id, userId) as unknown as DbTask;
      }
    }
  }

  return NextResponse.json({ task: updated });
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession(authOptions);
  const userId = (session?.user as { id?: string } | undefined)?.id;
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const db = getDb();
  const result = db
    .prepare("DELETE FROM user_tasks WHERE id = ? AND user_id = ?")
    .run(id, userId);

  if (result.changes === 0) {
    return NextResponse.json({ error: "Task not found or access denied." }, { status: 404 });
  }

  return NextResponse.json({ deleted: true, id });
}
