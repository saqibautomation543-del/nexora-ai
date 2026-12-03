import { NextResponse } from "next/server";
import { isSmtpConfigured } from "@/lib/mailer";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json({
    googleConfigured: Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET),
    smtpConfigured: isSmtpConfigured(),
  });
}
