import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import crypto from "node:crypto";
import { DatabaseSync } from "node:sqlite";

export interface DbUser {
  id: string;
  full_name: string;
  email: string;
  email_verified: number;
  password_hash: string | null;
  google_id: string | null;
  avatar_url: string | null;
  created_at: string;
  last_login_at: string;
  timezone: string;
  email_notifications_enabled: number;
}

export interface DbTask {
  id: string;
  user_id: string;
  role: "student" | "teacher" | "freelancer";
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
  reminder_attempts: number;
  reminder_last_error: string | null;
  deadline_alert_sent_at: string | null;
  deadline_alert_status: "scheduled" | "sent" | "skipped" | "failed";
  created_at: string;
  updated_at: string;
}

const globalForDb = globalThis as unknown as { __nexoraDb?: DatabaseSync };

function ensureColumn(db: DatabaseSync, table: string, column: string, definition: string) {
  const cols = db.prepare(`PRAGMA table_info(${table})`).all() as unknown as { name: string }[];
  if (!cols.some((c) => c.name === column)) {
    db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`);
  }
}

export function getDb(): DatabaseSync {
  if (globalForDb.__nexoraDb) return globalForDb.__nexoraDb;

  const preferredDir =
    process.env.NEXORA_DB_DIR ||
    (process.env.VERCEL ? path.join(os.tmpdir(), "nexora-data") : path.join(process.cwd(), "data"));

  let dataDir = preferredDir;
  try {
    if (!fs.existsSync(dataDir)) {
      fs.mkdirSync(dataDir, { recursive: true });
    }
  } catch {
    dataDir = path.join(os.tmpdir(), "nexora-data");
    if (!fs.existsSync(dataDir)) {
      fs.mkdirSync(dataDir, { recursive: true });
    }
  }
  const dbPath = process.env.NEXORA_DB_PATH || path.join(dataDir, "nexora.db");
  const db = new DatabaseSync(dbPath);

  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      full_name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      email_verified INTEGER NOT NULL DEFAULT 0,
      password_hash TEXT,
      google_id TEXT,
      avatar_url TEXT,
      created_at TEXT NOT NULL,
      last_login_at TEXT NOT NULL,
      timezone TEXT NOT NULL DEFAULT 'Asia/Karachi',
      email_notifications_enabled INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS otp_codes (
      id TEXT PRIMARY KEY,
      email TEXT NOT NULL,
      full_name TEXT,
      code_hash TEXT NOT NULL,
      expires_at INTEGER NOT NULL,
      attempts INTEGER NOT NULL DEFAULT 0,
      used INTEGER NOT NULL DEFAULT 0,
      created_at INTEGER NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_otp_email_created ON otp_codes (email, created_at DESC);

    CREATE TABLE IF NOT EXISTS user_tasks (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'student',
      title TEXT NOT NULL,
      subtitle TEXT NOT NULL DEFAULT '',
      deadline_at TEXT NOT NULL,
      notes TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'pending',
      currency TEXT NOT NULL DEFAULT 'PKR',
      revenue REAL NOT NULL DEFAULT 0,
      service_charges REAL NOT NULL DEFAULT 0,
      reminder_scheduled_for TEXT NOT NULL,
      reminder_sent_at TEXT,
      reminder_status TEXT NOT NULL DEFAULT 'scheduled',
      reminder_attempts INTEGER NOT NULL DEFAULT 0,
      reminder_last_error TEXT,
      deadline_alert_sent_at TEXT,
      deadline_alert_status TEXT NOT NULL DEFAULT 'scheduled',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_tasks_user ON user_tasks (user_id, deadline_at ASC);
    CREATE INDEX IF NOT EXISTS idx_tasks_reminder ON user_tasks (status, reminder_status, reminder_scheduled_for);
  `);

  // Safe non-destructive migrations for existing databases
  ensureColumn(db, "users", "password_hash", "TEXT");
  ensureColumn(db, "users", "google_id", "TEXT");
  ensureColumn(db, "users", "avatar_url", "TEXT");
  ensureColumn(db, "user_tasks", "deadline_alert_sent_at", "TEXT");
  ensureColumn(db, "user_tasks", "deadline_alert_status", "TEXT NOT NULL DEFAULT 'scheduled'");

  globalForDb.__nexoraDb = db;
  return db;
}

export function findUserByEmail(rawEmail: string): DbUser | null {
  const db = getDb();
  const row = db
    .prepare("SELECT * FROM users WHERE email = ? LIMIT 1")
    .get(rawEmail.trim().toLowerCase()) as unknown as DbUser | undefined;
  return row ?? null;
}

export function findUserByGoogleId(googleId: string): DbUser | null {
  const db = getDb();
  const row = db
    .prepare("SELECT * FROM users WHERE google_id = ? LIMIT 1")
    .get(googleId) as unknown as DbUser | undefined;
  return row ?? null;
}

export function findUserById(id: string): DbUser | null {
  const db = getDb();
  const row = db
    .prepare("SELECT * FROM users WHERE id = ? LIMIT 1")
    .get(id) as unknown as DbUser | undefined;
  return row ?? null;
}

export function deterministicUserId(rawEmail: string): string {
  const hex = crypto
    .createHash("sha256")
    .update("nexora-user:" + rawEmail.trim().toLowerCase())
    .digest("hex")
    .slice(0, 28);
  return `usr_${hex}`;
}

export function upsertVerifiedUser(params: {
  email: string;
  fullName?: string;
  timezone?: string;
  googleId?: string;
  avatarUrl?: string;
  preferredId?: string;
}): DbUser {
  const db = getDb();
  const email = params.email.trim().toLowerCase();
  const now = new Date().toISOString();

  // Match by stable Google provider ID first, then by verified email
  const existing =
    (params.googleId ? findUserByGoogleId(params.googleId) : null) || findUserByEmail(email);

  if (existing) {
    const nextName = params.fullName?.trim() ? params.fullName.trim() : existing.full_name;
    const nextTz = params.timezone?.trim() ? params.timezone.trim() : existing.timezone;
    const nextGoogleId = params.googleId || existing.google_id;
    const nextAvatar = params.avatarUrl || existing.avatar_url;
    db.prepare(
      `UPDATE users
       SET full_name = ?, email_verified = 1, google_id = ?, avatar_url = ?, last_login_at = ?, timezone = ?
       WHERE id = ?`
    ).run(nextName, nextGoogleId, nextAvatar, now, nextTz, existing.id);
    return findUserById(existing.id)!;
  }

  const fallbackName = email
    .split("@")[0]
    .replace(/[._-]+/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());

  const id = params.preferredId?.trim() || deterministicUserId(email);
  const fullName = params.fullName?.trim() || fallbackName;
  const tz = params.timezone?.trim() || "Asia/Karachi";

  db.prepare(
    `INSERT INTO users (id, full_name, email, email_verified, password_hash, google_id, avatar_url, created_at, last_login_at, timezone, email_notifications_enabled)
     VALUES (?, ?, ?, 1, NULL, ?, ?, ?, ?, ?, 1)`
  ).run(id, fullName, email, params.googleId || null, params.avatarUrl || null, now, now, tz);

  return findUserById(id)!;
}

export function createEmailPasswordUser(params: {
  email: string;
  fullName: string;
  passwordHash: string;
  emailVerified: boolean;
  timezone?: string;
}): DbUser {
  const db = getDb();
  const email = params.email.trim().toLowerCase();
  const now = new Date().toISOString();
  const id = crypto.randomUUID();

  db.prepare(
    `INSERT INTO users (id, full_name, email, email_verified, password_hash, google_id, avatar_url, created_at, last_login_at, timezone, email_notifications_enabled)
     VALUES (?, ?, ?, ?, ?, NULL, NULL, ?, ?, ?, 1)`
  ).run(
    id,
    params.fullName.trim(),
    email,
    params.emailVerified ? 1 : 0,
    params.passwordHash,
    now,
    now,
    params.timezone?.trim() || "Asia/Karachi"
  );

  return findUserById(id)!;
}

export function updateUserPassword(email: string, passwordHash: string): boolean {
  const db = getDb();
  const res = db
    .prepare("UPDATE users SET password_hash = ?, email_verified = 1 WHERE email = ?")
    .run(passwordHash, email.trim().toLowerCase());
  return res.changes > 0;
}

export function touchLastLogin(userId: string) {
  const db = getDb();
  db.prepare("UPDATE users SET last_login_at = ? WHERE id = ?").run(new Date().toISOString(), userId);
}

export function updateUserSettings(
  userId: string,
  updates: { fullName?: string; timezone?: string; emailNotificationsEnabled?: boolean }
): DbUser | null {
  const db = getDb();
  const existing = findUserById(userId);
  if (!existing) return null;

  const fullName = updates.fullName?.trim() || existing.full_name;
  const timezone = updates.timezone?.trim() || existing.timezone;
  const notif =
    typeof updates.emailNotificationsEnabled === "boolean"
      ? updates.emailNotificationsEnabled
        ? 1
        : 0
      : existing.email_notifications_enabled;

  db.prepare(
    `UPDATE users SET full_name = ?, timezone = ?, email_notifications_enabled = ? WHERE id = ?`
  ).run(fullName, timezone, notif, userId);

  return findUserById(userId);
}

export function computeReminderScheduleIso(deadlineIso: string): string {
  const deadlineMs = new Date(deadlineIso).getTime();
  const reminderMs = deadlineMs - 24 * 60 * 60 * 1000;
  return new Date(reminderMs).toISOString();
}
