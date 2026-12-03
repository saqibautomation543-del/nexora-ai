import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { findUserById, updateUserSettings } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const session = await getServerSession(authOptions);
  const userId = (session?.user as { id?: string } | undefined)?.id;
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const user = findUserById(userId);
  if (!user) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }
  return NextResponse.json({
    id: user.id,
    fullName: user.full_name,
    email: user.email,
    emailVerified: user.email_verified === 1,
    createdAt: user.created_at,
    lastLoginAt: user.last_login_at,
    timezone: user.timezone,
    emailNotificationsEnabled: user.email_notifications_enabled === 1,
  });
}

export async function PATCH(req: NextRequest) {
  const session = await getServerSession(authOptions);
  const userId = (session?.user as { id?: string } | undefined)?.id;
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const body = await req.json();
  const updated = updateUserSettings(userId, {
    fullName: typeof body?.fullName === "string" ? body.fullName.slice(0, 100) : undefined,
    timezone: typeof body?.timezone === "string" ? body.timezone.slice(0, 64) : undefined,
    emailNotificationsEnabled:
      typeof body?.emailNotificationsEnabled === "boolean"
        ? body.emailNotificationsEnabled
        : undefined,
  });
  if (!updated) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }
  return NextResponse.json({
    id: updated.id,
    fullName: updated.full_name,
    email: updated.email,
    emailVerified: updated.email_verified === 1,
    timezone: updated.timezone,
    emailNotificationsEnabled: updated.email_notifications_enabled === 1,
  });
}
