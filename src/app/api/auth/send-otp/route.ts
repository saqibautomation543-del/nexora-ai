import { NextRequest, NextResponse } from "next/server";
import { generateAndStoreOtp, invalidateOtpById } from "@/lib/emailOtp";
import { findUserByEmail } from "@/lib/db";
import { isSmtpConfigured, sendOtpVerificationEmail } from "@/lib/mailer";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
    const fullName = typeof body?.fullName === "string" ? body.fullName.trim().slice(0, 100) : "";

    if (!EMAIL_RE.test(email)) {
      return NextResponse.json({ error: "Please enter a valid email address." }, { status: 400 });
    }

    if (!isSmtpConfigured()) {
      console.error("[NEXORA Mailer] OTP requested but SMTP environment variables are not configured.");
      return NextResponse.json(
        {
          error:
            "Email verification is temporarily unavailable. Please use Continue with Google or try again shortly.",
        },
        { status: 503 }
      );
    }

    const existingUser = findUserByEmail(email);
    const displayName =
      fullName || existingUser?.full_name || email.split("@")[0].replace(/[._-]+/g, " ");

    const generated = generateAndStoreOtp({ email, fullName: displayName });
    if (!generated.ok) {
      return NextResponse.json(
        { error: generated.error, retryAfterSeconds: generated.retryAfterSeconds },
        { status: generated.status }
      );
    }

    try {
      await sendOtpVerificationEmail({
        toEmail: email,
        userName: displayName,
        otpCode: generated.code,
      });
    } catch (mailErr) {
      invalidateOtpById(generated.otpId);
      console.error("[NEXORA Mailer] SMTP send failed:", mailErr);
      return NextResponse.json(
        {
          error: "We could not send the verification code right now. Please try again shortly.",
        },
        { status: 502 }
      );
    }

    return NextResponse.json({
      ok: true,
      expiresInSeconds: 300,
      resendCooldownSeconds: 60,
      message: `A 6-digit verification code has been sent to ${email}. It expires in 5 minutes.`,
    });
  } catch (err) {
    console.error("[NEXORA Auth] send-otp error:", err);
    return NextResponse.json({ error: "Unable to process request. Please try again." }, { status: 400 });
  }
}
