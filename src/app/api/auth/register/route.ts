import { NextRequest, NextResponse } from "next/server";
import { createEmailPasswordUser, findUserByEmail } from "@/lib/db";
import { hashPassword, validatePasswordStrength } from "@/lib/password";
import { generateAndStoreOtp, invalidateOtpById } from "@/lib/emailOtp";
import { isSmtpConfigured, sendOtpVerificationEmail } from "@/lib/mailer";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const fullName = typeof body?.fullName === "string" ? body.fullName.trim().slice(0, 100) : "";
    const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
    const password = typeof body?.password === "string" ? body.password : "";
    const timezone = typeof body?.timezone === "string" ? body.timezone.trim().slice(0, 64) : "Asia/Karachi";

    if (!fullName || fullName.length < 2) {
      return NextResponse.json({ error: "Please enter your full name." }, { status: 400 });
    }
    if (!EMAIL_RE.test(email)) {
      return NextResponse.json({ error: "Please enter a valid email address." }, { status: 400 });
    }
    const pwErr = validatePasswordStrength(password);
    if (pwErr) {
      return NextResponse.json({ error: pwErr }, { status: 400 });
    }

    const existing = findUserByEmail(email);
    if (existing && existing.email_verified === 1) {
      return NextResponse.json(
        { error: "An account with this email already exists. Please sign in instead." },
        { status: 409 }
      );
    }

    if (!isSmtpConfigured()) {
      console.error("[NEXORA Auth] Registration blocked: SMTP credentials missing on server.");
      return NextResponse.json(
        {
          error:
            "Email verification is temporarily unavailable. Please use Continue with Google or try again shortly.",
        },
        { status: 503 }
      );
    }

    const otpRes = generateAndStoreOtp({ email, fullName });
    if (!otpRes.ok) {
      return NextResponse.json(
        { error: otpRes.error, retryAfterSeconds: otpRes.retryAfterSeconds },
        { status: otpRes.status }
      );
    }

    const passwordHash = hashPassword(password);
    if (!existing) {
      createEmailPasswordUser({
        email,
        fullName,
        passwordHash,
        emailVerified: false,
        timezone,
      });
    }

    try {
      await sendOtpVerificationEmail({
        toEmail: email,
        userName: fullName,
        otpCode: otpRes.code,
      });
    } catch (err) {
      invalidateOtpById(otpRes.otpId);
      console.error("[NEXORA Mailer] Registration OTP delivery failed:", err);
      return NextResponse.json(
        { error: "We could not send your verification email right now. Please try again shortly." },
        { status: 502 }
      );
    }

    return NextResponse.json({
      ok: true,
      requiresVerification: true,
      resendCooldownSeconds: 60,
      message: `We sent a 6-digit verification code to ${email}. Enter it below to activate your account.`,
    });
  } catch (err) {
    console.error("[NEXORA Auth] Registration error:", err);
    return NextResponse.json({ error: "Unable to create account right now. Please try again." }, { status: 400 });
  }
}
