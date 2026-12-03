import { NextRequest, NextResponse } from "next/server";
import { DbTask, getDb, updateUserSettings } from "@/lib/db";
import { processDueReminders } from "@/lib/reminderScheduler";
import { resolveVerifiedSessionUser } from "@/lib/sessionUser";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  let user = await resolveVerifiedSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json().catch(() => ({}));
    if (typeof body?.timezone === "string" && body.timezone.trim() && body.timezone.trim() !== user.timezone) {
      user = updateUserSettings(user.id, { timezone: body.timezone.trim().slice(0, 64) }) || user;
    }

    const db = getDb();

    // Seamlessly restore any client-persisted tasks if a serverless instance cold-started its /tmp DB
    if (Array.isArray(body?.syncTasks) && body.syncTasks.length > 0) {
      const insertStmt = db.prepare(
        `INSERT OR IGNORE INTO user_tasks (
           id, user_id, role, title, subtitle, deadline_at, notes, status,
           currency, revenue, service_charges, reminder_scheduled_for,
           reminder_sent_at, reminder_status, reminder_attempts, reminder_last_error,
           deadline_alert_sent_at, deadline_alert_status,
           created_at, updated_at
         ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, NULL, ?, ?, ?, ?)`
      );
      const nowIso = new Date().toISOString();
      for (const item of body.syncTasks.slice(0, 100)) {
        if (!item || typeof item.id !== "string" || typeof item.title !== "string" || typeof item.deadline_at !== "string") {
          continue;
        }
        const role = item.role === "teacher" || item.role === "freelancer" ? item.role : "student";
        const status =
          item.status === "completed" || item.status === "cancelled" ? item.status : "pending";
        const remStatus =
          item.reminder_status === "sent" ||
          item.reminder_status === "skipped" ||
          item.reminder_status === "failed"
            ? item.reminder_status
            : "scheduled";
        const dlStatus =
          item.deadline_alert_status === "sent" ||
          item.deadline_alert_status === "skipped" ||
          item.deadline_alert_status === "failed"
            ? item.deadline_alert_status
            : "scheduled";
        insertStmt.run(
          item.id.slice(0, 64),
          user.id,
          role,
          item.title.slice(0, 160),
          typeof item.subtitle === "string" ? item.subtitle.slice(0, 160) : "",
          item.deadline_at,
          typeof item.notes === "string" ? item.notes.slice(0, 1500) : "",
          status,
          typeof item.currency === "string" ? item.currency.slice(0, 8) : "PKR",
          Math.max(0, Number(item.revenue) || 0),
          Math.max(0, Number(item.service_charges) || 0),
          typeof item.reminder_scheduled_for === "string" ? item.reminder_scheduled_for : item.deadline_at,
          typeof item.reminder_sent_at === "string" ? item.reminder_sent_at : null,
          remStatus,
          typeof item.deadline_alert_sent_at === "string" ? item.deadline_alert_sent_at : null,
          dlStatus,
          typeof item.created_at === "string" ? item.created_at : nowIso,
          nowIso
        );
      }
    }

    const summary = await processDueReminders();
    const tasks = db
      .prepare("SELECT * FROM user_tasks WHERE user_id = ? ORDER BY deadline_at ASC")
      .all(user.id) as unknown as DbTask[];

    return NextResponse.json({
      ok: true,
      ...summary,
      tasks,
      serverNow: new Date().toISOString(),
    });
  } catch (err) {
    console.error("[NEXORA Notes Tick] Error:", err);
    return NextResponse.json({ error: "Sync error" }, { status: 500 });
  }
}
