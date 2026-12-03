import { getServerSession } from "next-auth";
import { authOptions } from "./auth";
import { DbUser, findUserByEmail, findUserById, upsertVerifiedUser } from "./db";

/**
 * Resolves the authenticated verified user across both persistent local SQLite
 * and stateless serverless cold-starts (e.g. Vercel /tmp containers), ensuring
 * a valid signed NextAuth JWT session never fails with "Verified account required."
 */
export async function resolveVerifiedSessionUser(): Promise<DbUser | null> {
  const session = await getServerSession(authOptions);
  const sUser = session?.user as
    | { id?: string; email?: string | null; name?: string | null; image?: string | null }
    | undefined;

  if (!sUser) return null;

  if (sUser.id) {
    const byId = findUserById(sUser.id);
    if (byId && byId.email_verified === 1) return byId;
  }

  const email = sUser.email?.trim().toLowerCase();
  if (!email) return null;

  const byEmail = findUserByEmail(email);
  if (byEmail && byEmail.email_verified === 1) return byEmail;

  // NextAuth only issues a signed JWT session after verified Google OAuth or verified OTP/password login.
  // Re-hydrate the verified user record if a serverless container cold-started its /tmp SQLite DB.
  return upsertVerifiedUser({
    email,
    fullName: sUser.name || undefined,
    avatarUrl: sUser.image || undefined,
    preferredId: sUser.id || undefined,
  });
}
