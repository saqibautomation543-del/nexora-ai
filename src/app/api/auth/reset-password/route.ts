import { NextRequest, NextResponse } from "next/server";
import { findUserByEmail, updateUserPassword } from "@/lib/db";
import { verifyStoredOtp } from "@/lib/emailOtp";
import { hashPassword, validatePasswordStrength } from "@/lib/password";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
    const code = typeof body?.code === "string" ? body.code.trim() : "";
    const newPassword = typeof body?.newPassword === "string" ? body.newPassword : "";

    if (!email || !code) {
      return NextResponse.json({ error: "Email and 6-digit verification code are required." }, { status: 400 });
    }
    const pwErr = validatePasswordStrength(newPassword);
    if (pwErr) {
      return NextResponse.json({ error: pwErr }, { status: 400 });
    }

    const user = findUserByEmail(email);
    if (!user) {
      return NextResponse.json({ error: "No account found with this email address." }, { status: 404 });
    }

    const verified = verifyStoredOtp(email, code);
    if (!verified.ok) {
      return NextResponse.json({ error: verified.error }, { status: 400 });
    }

    updateUserPassword(email, hashPassword(newPassword));
    return NextResponse.json({
      ok: true,
      message: "Your password has been updated. You can now sign in with your new password.",
    });
  } catch (err) {
    console.error("[NEXORA Auth] Password reset error:", err);
    return NextResponse.json({ error: "Could not reset password. Please try again." }, { status: 400 });
  }
}
