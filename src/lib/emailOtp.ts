import crypto from "node:crypto";
import { getDb } from "./db";

export const OTP_EXPIRY_MS = 5 * 60 * 1000; // 5 minutes
export const OTP_RESEND_COOLDOWN_MS = 60 * 1000; // 60 seconds
export const OTP_MAX_ATTEMPTS = 5;
export const OTP_RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000; // 15 minutes
export const OTP_RATE_LIMIT_MAX_SENDS = 5;

function getOtpKey(): string {
  return process.env.NEXTAUTH_SECRET || process.env.OTP_HMAC_SECRET || "nexora-ai-local-otp-hmac-key";
}

export function hashOtpCode(email: string, code: string): string {
  return crypto
    .createHmac("sha256", getOtpKey())
    .update(`${email.trim().toLowerCase()}:${code.trim()}`)
    .digest("hex");
}

export function generateAndStoreOtp(params: {
  email: string;
  fullName?: string;
}):
  | { ok: true; code: string; otpId: string; expiresAt: number }
  | { ok: false; error: string; retryAfterSeconds?: number; status: number } {
  const db = getDb();
  const email = params.email.trim().toLowerCase();
  const now = Date.now();

  // 1. Enforce 60-second resend cooldown
  const latest = db
    .prepare("SELECT created_at FROM otp_codes WHERE email = ? ORDER BY created_at DESC LIMIT 1")
    .get(email) as unknown as { created_at: number } | undefined;

  if (latest && now - latest.created_at < OTP_RESEND_COOLDOWN_MS) {
    const waitSec = Math.ceil((OTP_RESEND_COOLDOWN_MS - (now - latest.created_at)) / 1000);
    return {
      ok: false,
      error: `Please wait ${waitSec} seconds before requesting a new verification code.`,
      retryAfterSeconds: waitSec,
      status: 429,
    };
  }

  // 2. Enforce 15-minute spam rate limit
  const recentCountRow = db
    .prepare("SELECT COUNT(*) as cnt FROM otp_codes WHERE email = ? AND created_at > ?")
    .get(email, now - OTP_RATE_LIMIT_WINDOW_MS) as unknown as { cnt: number };

  if (recentCountRow.cnt >= OTP_RATE_LIMIT_MAX_SENDS) {
    return {
      ok: false,
      error: "Too many verification code requests. Please try again in 15 minutes.",
      status: 429,
    };
  }

  // 3. Invalidate all previous unused OTPs for this email
  db.prepare("UPDATE otp_codes SET used = 1 WHERE email = ? AND used = 0").run(email);

  // 4. Generate cryptographically secure 6-digit OTP and store keyed hash
  const code = String(crypto.randomInt(100000, 999999));
  const codeHash = hashOtpCode(email, code);
  const expiresAt = now + OTP_EXPIRY_MS;
  const otpId = crypto.randomUUID();

  db.prepare(
    `INSERT INTO otp_codes (id, email, full_name, code_hash, expires_at, attempts, used, created_at)
     VALUES (?, ?, ?, ?, ?, 0, 0, ?)`
  ).run(otpId, email, params.fullName?.trim() || null, codeHash, expiresAt, now);

  return { ok: true, code, otpId, expiresAt };
}

export function invalidateOtpById(otpId: string) {
  const db = getDb();
  db.prepare("UPDATE otp_codes SET used = 1 WHERE id = ?").run(otpId);
}

export function verifyStoredOtp(
  rawEmail: string,
  rawCode: string
):
  | { ok: true; fullName: string | null }
  | { ok: false; error: string } {
  const db = getDb();
  const email = rawEmail.trim().toLowerCase();
  const code = rawCode.replace(/\D/g, "").trim();

  if (code.length !== 6) {
    return { ok: false, error: "Please enter a valid 6-digit verification code." };
  }

  const record = db
    .prepare(
      `SELECT id, full_name, code_hash, expires_at, attempts, used
       FROM otp_codes
       WHERE email = ? AND used = 0
       ORDER BY created_at DESC
       LIMIT 1`
    )
    .get(email) as unknown as
    | {
        id: string;
        full_name: string | null;
        code_hash: string;
        expires_at: number;
        attempts: number;
        used: number;
      }
    | undefined;

  if (!record) {
    return { ok: false, error: "No active verification code found. Please request a new code." };
  }

  if (Date.now() > record.expires_at) {
    db.prepare("UPDATE otp_codes SET used = 1 WHERE id = ?").run(record.id);
    return { ok: false, error: "This verification code has expired (5-minute limit). Please request a new code." };
  }

  if (record.attempts >= OTP_MAX_ATTEMPTS) {
    db.prepare("UPDATE otp_codes SET used = 1 WHERE id = ?").run(record.id);
    return { ok: false, error: "Maximum 5 verification attempts reached. Please request a new code." };
  }

  const candidateHash = hashOtpCode(email, code);
  const a = Buffer.from(candidateHash, "hex");
  const b = Buffer.from(record.code_hash, "hex");
  const matched = a.length === b.length && crypto.timingSafeEqual(a, b);

  if (!matched) {
    const nextAttempts = record.attempts + 1;
    const exhausted = nextAttempts >= OTP_MAX_ATTEMPTS ? 1 : 0;
    db.prepare("UPDATE otp_codes SET attempts = ?, used = ? WHERE id = ?").run(
      nextAttempts,
      exhausted,
      record.id
    );
    const left = Math.max(0, OTP_MAX_ATTEMPTS - nextAttempts);
    return {
      ok: false,
      error:
        left > 0
          ? `Incorrect verification code. ${left} attempt(s) remaining.`
          : "Maximum verification attempts reached. Please request a new code.",
    };
  }

  // Mark OTP as single-use immediately
  db.prepare("UPDATE otp_codes SET used = 1 WHERE id = ?").run(record.id);
  return { ok: true, fullName: record.full_name };
}
