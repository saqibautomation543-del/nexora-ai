import { NextRequest, NextResponse } from "next/server";
import { computeReminderScheduleIso, DbTask, getDb } from "@/lib/db";
import { dispatchReminderForTask } from "@/lib/reminderScheduler";
import { resolveVerifiedSessionUser } from "@/lib/sessionUser";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await resolveVerifiedSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const db = getDb();
  const existing = db
    .prepare("SELECT * FROM user_tasks WHERE id = ? AND user_id = ?")
    .get(id, user.id) as unknown as DbTask | undefined;

  if (!existing) {
    return NextResponse.json({ error: "Task not found or access denied." }, { status: 404 });
  }

  const body = await req.json();
  const now = new Date().toISOString();

  if (body?.sendNow === true) {
    const res = await dispatchReminderForTask(existing, user, {
      alertType: "reminder",
      forceManual: true,
    });
    const refreshed = db
      .prepare("SELECT * FROM user_tasks WHERE id = ? AND user_id = ?")
      .get(id, user.id) as unknown as DbTask;
    if (!res.sent) {
      return NextResponse.json(
        { error: res.error || "Could not send reminder email right now.", task: refreshed },
        { status: 502 }
      );
    }
    return NextResponse.json({ task: refreshed, sentNow: true });
  }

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
  let nextDeadlineSent = existing.deadline_alert_sent_at;
  let nextDeadlineStatus = existing.deadline_alert_status || "scheduled";
  let nextAttempts = existing.reminder_attempts;

  const deadlineChanged =
    typeof body?.deadlineAt === "string" &&
    !Number.isNaN(new Date(body.deadlineAt).getTime()) &&
    new Date(body.deadlineAt).toISOString() !== existing.deadline_at;

  const reminderChanged =
    typeof body?.reminderAt === "string" &&
    !Number.isNaN(new Date(body.reminderAt).getTime()) &&
    new Date(body.reminderAt).toISOString() !== existing.reminder_scheduled_for;

  if (deadlineChanged) {
    nextDeadline = new Date(body.deadlineAt).toISOString();
    nextDeadlineSent = null;
    nextDeadlineStatus = nextStatus === "pending" ? "scheduled" : "skipped";
    nextAttempts = 0;
  }

  if (reminderChanged || (deadlineChanged && typeof body?.reminderAt !== "string")) {
    nextReminderScheduled = reminderChanged
      ? new Date(body.reminderAt).toISOString()
      : computeReminderScheduleIso(nextDeadline);
    nextReminderSent = null;
    nextReminderStatus = nextStatus === "pending" ? "scheduled" : "skipped";
    nextAttempts = 0;
  }

  if (nextStatus === "completed" || nextStatus === "cancelled") {
    if (!nextReminderSent) nextReminderStatus = "skipped";
    if (!nextDeadlineSent) nextDeadlineStatus = "skipped";
  } else if (nextStatus === "pending") {
    if (!nextReminderSent) nextReminderStatus = "scheduled";
    if (!nextDeadlineSent) nextDeadlineStatus = "scheduled";
  }

  db.prepare(
    `UPDATE user_tasks
     SET title = ?, subtitle = ?, notes = ?, status = ?, deadline_at = ?,
         reminder_scheduled_for = ?, reminder_sent_at = ?, reminder_status = ?,
         deadline_alert_sent_at = ?, deadline_alert_status = ?,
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
    nextDeadlineSent,
    nextDeadlineStatus,
    nextAttempts,
    now,
    id,
    user.id
  );

  let updated = db
    .prepare("SELECT * FROM user_tasks WHERE id = ? AND user_id = ?")
    .get(id, user.id) as unknown as DbTask;

  if ((deadlineChanged || reminderChanged) && nextStatus === "pending") {
    const nowMs = Date.now();
    if (new Date(nextDeadline).getTime() <= nowMs + 10_000) {
      await dispatchReminderForTask(updated, user, { alertType: "deadline_reached" });
      updated = db
        .prepare("SELECT * FROM user_tasks WHERE id = ? AND user_id = ?")
        .get(id, user.id) as unknown as DbTask;
    } else if (new Date(nextReminderScheduled).getTime() <= nowMs + 10_000) {
      await dispatchReminderForTask(updated, user, { alertType: "reminder" });
      updated = db
        .prepare("SELECT * FROM user_tasks WHERE id = ? AND user_id = ?")
        .get(id, user.id) as unknown as DbTask;
    }
  }

  return NextResponse.json({ task: updated });
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await resolveVerifiedSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const db = getDb();
  db.prepare("DELETE FROM user_tasks WHERE id = ? AND user_id = ?").run(id, user.id);

  return NextResponse.json({ deleted: true, id });
}
