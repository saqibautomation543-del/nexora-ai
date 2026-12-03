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
  if (diffMs <= 0) return "Less than 1 minute";
  const totalMinutes = Math.round(diffMs / (60 * 1000));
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

export async function dispatchReminderForTask(task: DbTask, user: DbUser): Promise<{
  sent: boolean;
  error?: string;
}> {
  const db = getDb();

  // Atomically check no duplicate reminder has been sent
  const fresh = db
    .prepare("SELECT status, reminder_sent_at, reminder_attempts FROM user_tasks WHERE id = ?")
    .get(task.id) as unknown as
    | { status: string; reminder_sent_at: string | null; reminder_attempts: number }
    | undefined;

  if (!fresh || fresh.status !== "pending" || fresh.reminder_sent_at) {
    return { sent: false };
  }
  if (user.email_verified !== 1 || user.email_notifications_enabled !== 1) {
    db.prepare("UPDATE user_tasks SET reminder_status = 'skipped', updated_at = ? WHERE id = ?").run(
      new Date().toISOString(),
      task.id
    );
    return { sent: false };
  }
  if (!isSmtpConfigured()) {
    return { sent: false, error: "SMTP not configured" };
  }

  const baseUrl = (process.env.NEXTAUTH_URL || "http://localhost:3000").replace(/\/$/, "");
  const dashboardUrl = `${baseUrl}/notes`;
  const deadlineFormatted = formatDeadlineForUser(task.deadline_at, user.timezone);
  const remainingTime = formatRemainingTime(task.deadline_at);

  try {
    await sendDeadlineReminderEmail({
      toEmail: user.email,
      userName: user.full_name,
      taskTitle: task.title,
      deadlineFormatted,
      remainingTime,
      dashboardUrl,
    });

    const now = new Date().toISOString();
    db.prepare(
      `UPDATE user_tasks
       SET reminder_sent_at = ?, reminder_status = 'sent', reminder_attempts = reminder_attempts + 1, reminder_last_error = NULL, updated_at = ?
       WHERE id = ?`
    ).run(now, now, task.id);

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
  const nowIso = new Date().toISOString();

  const dueRows = db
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
       ORDER BY t.deadline_at ASC
       LIMIT 50`
    )
    .all(MAX_RETRY_ATTEMPTS, nowIso, nowIso) as unknown as Array<
    DbTask & {
      u_id: string;
      u_full_name: string;
      u_email: string;
      u_email_verified: number;
      u_created_at: string;
      u_last_login_at: string;
      u_timezone: string;
      u_email_notifications_enabled: number;
    }
  >;

  let sent = 0;
  let failed = 0;

  for (const row of dueRows) {
    const user: DbUser = {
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
    };
    const res = await dispatchReminderForTask(row, user);
    if (res.sent) sent++;
    else if (res.error) failed++;
  }

  return { checked: dueRows.length, sent, failed };
}

const globalForScheduler = globalThis as unknown as {
  __nexoraReminderTimer?: ReturnType<typeof setInterval>;
};

export function startBackgroundReminderScheduler() {
  if (globalForScheduler.__nexoraReminderTimer) return;
  globalForScheduler.__nexoraReminderTimer = setInterval(() => {
    processDueReminders().catch(() => {});
  }, 20 * 1000);
}
