import { NextResponse } from "next/server";
import { getVideoEngineStatus } from "@/lib/pythonExec";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const status = await getVideoEngineStatus();
  return NextResponse.json(status, {
    headers: { "Cache-Control": "no-store" },
  });
}
