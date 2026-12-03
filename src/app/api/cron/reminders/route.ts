import { NextRequest, NextResponse } from "next/server";
import { processDueReminders } from "@/lib/reminderScheduler";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (secret) {
    const authHeader = req.headers.get("authorization");
    if (authHeader !== `Bearer ${secret}`) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
  }
  const summary = await processDueReminders();
  return NextResponse.json({ ok: true, ...summary, ranAt: new Date().toISOString() });
}
