import type { NextAuthOptions } from "next-auth";
import GoogleProvider from "next-auth/providers/google";
import CredentialsProvider from "next-auth/providers/credentials";
import { verifyStoredOtp } from "./emailOtp";
import { findUserByEmail, findUserById, touchLastLogin, upsertVerifiedUser } from "./db";
import { verifyPassword } from "./password";

const googleClientId = process.env.GOOGLE_CLIENT_ID || "";
const googleClientSecret = process.env.GOOGLE_CLIENT_SECRET || "";

const providers: NextAuthOptions["providers"] = [
  // 1. Email + Password Sign In (Primary Credential Flow)
  CredentialsProvider({
    id: "credentials",
    name: "Email and Password",
    credentials: {
      email: { label: "Email", type: "email" },
      password: { label: "Password", type: "password" },
    },
    async authorize(credentials) {
      const email = credentials?.email?.trim().toLowerCase() || "";
      const password = credentials?.password || "";
      if (!email || !password) {
        throw new Error("Please enter both your email address and password.");
      }

      const user = findUserByEmail(email);
      if (!user || !user.password_hash) {
        throw new Error("Invalid email or password. If you signed up with Google, please click Continue with Google.");
      }

      if (!verifyPassword(password, user.password_hash)) {
        throw new Error("Invalid email or password.");
      }

      if (user.email_verified !== 1) {
        throw new Error("Please verify your email address before signing in.");
      }

      touchLastLogin(user.id);
      return {
        id: user.id,
        email: user.email,
        name: user.full_name,
        image: user.avatar_url || undefined,
      };
    },
  }),

  // 2. Email Verification OTP Flow (Registration Verification / Passwordless Sign-In)
  CredentialsProvider({
    id: "email-otp",
    name: "Email Verification Code",
    credentials: {
      email: { label: "Email", type: "email" },
      code: { label: "6-Digit Code", type: "text" },
      fullName: { label: "Full Name", type: "text" },
      timezone: { label: "Timezone", type: "text" },
    },
    async authorize(credentials) {
      const email = credentials?.email?.trim().toLowerCase() || "";
      const code = credentials?.code?.trim() || "";
      const timezone = credentials?.timezone?.trim() || "Asia/Karachi";
      if (!email || !code) return null;

      const verified = verifyStoredOtp(email, code);
      if (!verified.ok) {
        throw new Error(verified.error);
      }

      const dbUser = upsertVerifiedUser({
        email,
        fullName: credentials?.fullName?.trim() || verified.fullName || undefined,
        timezone,
      });

      return {
        id: dbUser.id,
        email: dbUser.email,
        name: dbUser.full_name,
        image: dbUser.avatar_url || undefined,
      };
    },
  }),
];

// 3. Official Google OAuth 2.0 (Independent of SMTP)
if (googleClientId && googleClientSecret) {
  providers.unshift(
    GoogleProvider({
      clientId: googleClientId,
      clientSecret: googleClientSecret,
      authorization: {
        params: {
          prompt: "select_account",
        },
      },
    })
  );
}

export const authOptions: NextAuthOptions = {
  providers,
  session: {
    strategy: "jwt",
    maxAge: 30 * 24 * 60 * 60, // 30 days persistent HTTP-only session
  },
  secret: process.env.AUTH_SECRET || process.env.NEXTAUTH_SECRET || "nexora-ai-local-dev-secret-change-in-production",
  pages: {
    signIn: "/login",
  },
  callbacks: {
    async signIn({ user, account, profile }) {
      if (account?.provider === "google") {
        const googleProfile = profile as { email_verified?: boolean; sub?: string; picture?: string } | undefined;
        if (!user.email || googleProfile?.email_verified === false) {
          return false;
        }
        const dbUser = upsertVerifiedUser({
          email: user.email,
          fullName: user.name || undefined,
          googleId: account.providerAccountId || googleProfile?.sub,
          avatarUrl: user.image || googleProfile?.picture,
        });
        user.id = dbUser.id;
      }
      return true;
    },
    async jwt({ token, user }) {
      if (user?.id) {
        token.userId = user.id;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user && token.userId) {
        const dbUser = findUserById(String(token.userId));
        const u = session.user as {
          id?: string;
          name?: string | null;
          email?: string | null;
          image?: string | null;
          timezone?: string;
          emailVerified?: boolean;
          emailNotificationsEnabled?: boolean;
        };
        u.id = String(token.userId);
        if (dbUser) {
          u.name = dbUser.full_name;
          u.email = dbUser.email;
          u.image = dbUser.avatar_url || u.image || null;
          u.timezone = dbUser.timezone;
          u.emailVerified = dbUser.email_verified === 1;
          u.emailNotificationsEnabled = dbUser.email_notifications_enabled === 1;
        }
      }
      return session;
    },
  },
};
