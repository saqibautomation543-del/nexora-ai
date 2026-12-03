import { DbTask, DbUser, getDb } from "./db";
import { isSmtpConfigured, sendDeadlineReminderEmail } from "./mailer";

const MAX_RETRY_ATTEMPTS = 3;

export function formatDeadlineForUser(deadlineIso: string, timezone: string): string {
  try {
    return new Intl.DateTimeFormat("en-US", {
      timeZone: timezone || "Asia/Karachi",
      day: "numeric",
      month: "long",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    }).format(new Date(deadlineIso));
  } catch {
    return new Date(deadlineIso).toUTCString();
  }
}

export function formatRemainingTime(deadlineIso: string): string {
  const diffMs = new Date(deadlineIso).getTime() - Date.now();
  if (diffMs <= 0) return "Deadline Reached Now";
  const totalMinutes = Math.max(1, Math.round(diffMs / (60 * 1000)));
  const hours = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;
  if (hours >= 24) {
    const days = Math.floor(hours / 24);
    const remHours = hours % 24;
    return remHours > 0 ? `${days} day(s) ${remHours} hour(s)` : `${days} day(s)`;
  }
  if (hours > 0) {
    return mins > 0 ? `${hours} hour(s) ${mins} minute(s)` : `${hours} hour(s)`;
  }
  return `${mins} minute(s)`;
}

export async function dispatchReminderForTask(
  task: DbTask,
  user: DbUser,
  options?: { alertType?: "reminder" | "deadline_reached"; forceManual?: boolean }
): Promise<{
  sent: boolean;
  error?: string;
}> {
  const db = getDb();
  const alertType = options?.alertType || "reminder";

  const fresh = db
    .prepare(
      "SELECT status, reminder_sent_at, reminder_attempts, deadline_alert_sent_at, deadline_alert_status FROM user_tasks WHERE id = ?"
    )
    .get(task.id) as unknown as
    | {
        status: string;
        reminder_sent_at: string | null;
        reminder_attempts: number;
        deadline_alert_sent_at: string | null;
        deadline_alert_status: string;
      }
    | undefined;

  if (!fresh || fresh.status !== "pending") {
    return { sent: false };
  }

  if (!options?.forceManual) {
    if (alertType === "reminder" && fresh.reminder_sent_at) {
      return { sent: false };
    }
    if (alertType === "deadline_reached" && fresh.deadline_alert_sent_at) {
      return { sent: false };
    }
  }

  if (user.email_verified !== 1 || user.email_notifications_enabled !== 1) {
    const now = new Date().toISOString();
    if (alertType === "deadline_reached") {
      db.prepare("UPDATE user_tasks SET deadline_alert_status = 'skipped', updated_at = ? WHERE id = ?").run(
        now,
        task.id
      );
    } else {
      db.prepare("UPDATE user_tasks SET reminder_status = 'skipped', updated_at = ? WHERE id = ?").run(
        now,
        task.id
      );
    }
    return { sent: false };
  }

  if (!isSmtpConfigured()) {
    return { sent: false, error: "SMTP not configured" };
  }

  const baseUrl = (
    process.env.NEXTAUTH_URL ||
    process.env.AUTH_URL ||
    "https://nexora-ai-vercel-ten.vercel.app"
  ).replace(/\/$/, "");
  const dashboardUrl = `${baseUrl}/notes`;
  const remindFormatted = formatDeadlineForUser(task.reminder_scheduled_for, user.timezone);
  const deadlineFormatted = formatDeadlineForUser(task.deadline_at, user.timezone);
  const remainingTime = formatRemainingTime(task.deadline_at);

  try {
    await sendDeadlineReminderEmail({
      toEmail: user.email,
      userName: user.full_name,
      taskTitle: task.title,
      subtitle: task.subtitle,
      notes: task.notes,
      remindFormatted,
      deadlineFormatted,
      remainingTime,
      dashboardUrl,
      alertType,
    });

    const now = new Date().toISOString();
    if (alertType === "deadline_reached") {
      // Also mark reminder_sent_at if reminder was set at/after deadline so user doesn't get two emails at once
      db.prepare(
        `UPDATE user_tasks
         SET deadline_alert_sent_at = ?,
             deadline_alert_status = 'sent',
             reminder_sent_at = COALESCE(reminder_sent_at, ?),
             reminder_status = CASE WHEN reminder_status = 'scheduled' THEN 'sent' ELSE reminder_status END,
             reminder_last_error = NULL,
             updated_at = ?
         WHERE id = ?`
      ).run(now, now, now, task.id);
    } else {
      // If Remind Time & Deadline Time are within 60 seconds of each other, satisfy both cleanly
      const sameMinuteAsDeadline =
        Math.abs(new Date(task.deadline_at).getTime() - new Date(task.reminder_scheduled_for).getTime()) <=
        60_000;
      if (sameMinuteAsDeadline) {
        db.prepare(
          `UPDATE user_tasks
           SET reminder_sent_at = ?, reminder_status = 'sent',
               deadline_alert_sent_at = COALESCE(deadline_alert_sent_at, ?),
               deadline_alert_status = 'sent',
               reminder_attempts = reminder_attempts + 1, reminder_last_error = NULL, updated_at = ?
           WHERE id = ?`
        ).run(now, now, now, task.id);
      } else {
        db.prepare(
          `UPDATE user_tasks
           SET reminder_sent_at = ?, reminder_status = 'sent',
               reminder_attempts = reminder_attempts + 1, reminder_last_error = NULL, updated_at = ?
           WHERE id = ?`
        ).run(now, now, task.id);
      }
    }

    return { sent: true };
  } catch (err) {
    const errMsg = err instanceof Error ? err.message : "Temporary SMTP delivery error";
    const nextAttempts = (fresh.reminder_attempts || 0) + 1;
    const nextStatus = nextAttempts >= MAX_RETRY_ATTEMPTS ? "failed" : "scheduled";
    db.prepare(
      `UPDATE user_tasks
       SET reminder_attempts = ?, reminder_status = ?, reminder_last_error = ?, updated_at = ?
       WHERE id = ?`
    ).run(nextAttempts, nextStatus, errMsg.slice(0, 240), new Date().toISOString(), task.id);
    return { sent: false, error: errMsg };
  }
}

export async function processDueReminders(): Promise<{
  checked: number;
  sent: number;
  failed: number;
}> {
  if (!isSmtpConfigured()) {
    return { checked: 0, sent: 0, failed: 0 };
  }

  const db = getDb();
  const nowMs = Date.now();
  const nowIso = new Date(nowMs).toISOString();
  // Avoid spamming tasks that expired more than 48 hours ago
  const staleCutoffIso = new Date(nowMs - 48 * 60 * 60 * 1000).toISOString();

  type JoinedRow = DbTask & {
    u_id: string;
    u_full_name: string;
    u_email: string;
    u_email_verified: number;
    u_created_at: string;
    u_last_login_at: string;
    u_timezone: string;
    u_email_notifications_enabled: number;
  };

  // 1) Type 1: Saved Remind Time reached (before deadline)
  const dueRemindRows = db
    .prepare(
      `SELECT t.*,
              u.id as u_id, u.full_name as u_full_name, u.email as u_email,
              u.email_verified as u_email_verified, u.created_at as u_created_at,
              u.last_login_at as u_last_login_at, u.timezone as u_timezone,
              u.email_notifications_enabled as u_email_notifications_enabled
       FROM user_tasks t
       INNER JOIN users u ON u.id = t.user_id
       WHERE t.status = 'pending'
         AND t.reminder_sent_at IS NULL
         AND t.reminder_status = 'scheduled'
         AND t.reminder_attempts < ?
         AND t.reminder_scheduled_for <= ?
         AND t.deadline_at > ?
         AND u.email_verified = 1
         AND u.email_notifications_enabled = 1
       ORDER BY t.reminder_scheduled_for ASC
       LIMIT 50`
    )
    .all(MAX_RETRY_ATTEMPTS, nowIso, nowIso) as unknown as JoinedRow[];

  let sent = 0;
  let failed = 0;

  const toUser = (row: JoinedRow): DbUser => ({
    id: row.u_id,
    full_name: row.u_full_name,
    email: row.u_email,
    password_hash: null,
    google_id: null,
    avatar_url: null,
    email_verified: row.u_email_verified,
    created_at: row.u_created_at,
    last_login_at: row.u_last_login_at,
    timezone: row.u_timezone,
    email_notifications_enabled: row.u_email_notifications_enabled,
  });

  for (const row of dueRemindRows) {
    const res = await dispatchReminderForTask(row, toUser(row), { alertType: "reminder" });
    if (res.sent) sent++;
    else if (res.error) failed++;
  }

  // 2) Type 2: Final Deadline Met (deadline_at <= now)
  const dueDeadlineRows = db
    .prepare(
      `SELECT t.*,
              u.id as u_id, u.full_name as u_full_name, u.email as u_email,
              u.email_verified as u_email_verified, u.created_at as u_created_at,
              u.last_login_at as u_last_login_at, u.timezone as u_timezone,
              u.email_notifications_enabled as u_email_notifications_enabled
       FROM user_tasks t
       INNER JOIN users u ON u.id = t.user_id
       WHERE t.status = 'pending'
         AND t.deadline_alert_sent_at IS NULL
         AND t.deadline_alert_status = 'scheduled'
         AND t.reminder_attempts < ?
         AND t.deadline_at <= ?
         AND t.deadline_at >= ?
         AND u.email_verified = 1
         AND u.email_notifications_enabled = 1
       ORDER BY t.deadline_at ASC
       LIMIT 50`
    )
    .all(MAX_RETRY_ATTEMPTS, nowIso, staleCutoffIso) as unknown as JoinedRow[];

  for (const row of dueDeadlineRows) {
    const res = await dispatchReminderForTask(row, toUser(row), { alertType: "deadline_reached" });
    if (res.sent) sent++;
    else if (res.error) failed++;
  }

  return { checked: dueRemindRows.length + dueDeadlineRows.length, sent, failed };
}

const globalForScheduler = globalThis as unknown as {
  __nexoraReminderTimer?: ReturnType<typeof setInterval>;
};

export function startBackgroundReminderScheduler() {
  if (globalForScheduler.__nexoraReminderTimer) return;
  globalForScheduler.__nexoraReminderTimer = setInterval(() => {
    processDueReminders().catch(() => {});
  }, 15 * 1000);
}
