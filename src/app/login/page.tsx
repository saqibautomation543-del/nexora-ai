"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { signIn, useSession } from "next-auth/react";
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  User,
  KeyRound,
  Loader2,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  RefreshCw,
  ArrowLeft,
} from "lucide-react";
import { brandingConfig } from "@/config/branding.config";

function GoogleIcon() {
  return (
    <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <path fill="#4285F4" d="M23.745 12.27c0-.79-.07-1.54-.19-2.27h-11.3v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z" />
      <path fill="#34A853" d="M12.255 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96h-3.98v3.09C3.515 21.3 7.565 24 12.255 24z" />
      <path fill="#FBBC05" d="M5.525 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62h-3.98a11.86 11.86 0 000 10.76l3.98-3.09z" />
      <path fill="#EA4335" d="M12.255 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C18.205 1.19 15.495 0 12.255 0c-4.69 0-8.74 2.7-10.71 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z" />
    </svg>
  );
}

type AuthView = "signin" | "register" | "verify-otp" | "forgot" | "reset";

function LoginFormContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { status } = useSession();
  const callbackUrl = searchParams.get("callbackUrl") || "/workspace";

  const [view, setView] = useState<AuthView>("signin");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [cooldown, setCooldown] = useState(0);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [googleConfigured, setGoogleConfigured] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  useEffect(() => {
    if (status === "authenticated") {
      router.replace(callbackUrl);
    }
  }, [status, router, callbackUrl]);

  useEffect(() => {
    fetch("/api/auth/status")
      .then((r) => r.json())
      .then((d) => setGoogleConfigured(Boolean(d.googleConfigured)))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setInterval(() => setCooldown((c) => (c <= 1 ? 0 : c - 1)), 1000);
    return () => clearInterval(t);
  }, [cooldown]);

  const clearAlerts = () => {
    setErrorMsg("");
    setSuccessMsg("");
  };

  const handleGoogleLogin = async () => {
    clearAlerts();
    if (!googleConfigured) {
      setErrorMsg("Google Sign-In is temporarily unavailable right now. Please sign in with your email below.");
      return;
    }
    setGoogleLoading(true);
    await signIn("google", { callbackUrl });
  };

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    clearAlerts();
    setLoading(true);
    try {
      const res = await signIn("credentials", {
        email: email.trim(),
        password,
        redirect: false,
      });
      if (res?.error) {
        setErrorMsg(res.error);
      } else {
        setSuccessMsg("Signed in successfully! Redirecting...");
        router.replace(callbackUrl);
        router.refresh();
      }
    } catch {
      setErrorMsg("Unable to sign in right now. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleCreateAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    clearAlerts();
    if (password !== confirmPassword) {
      setErrorMsg("Passwords do not match.");
      return;
    }
    setLoading(true);
    try {
      const timezone =
        typeof Intl !== "undefined"
          ? Intl.DateTimeFormat().resolvedOptions().timeZone || "Asia/Karachi"
          : "Asia/Karachi";
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: fullName.trim(),
          email: email.trim(),
          password,
          timezone,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (typeof data.retryAfterSeconds === "number") setCooldown(data.retryAfterSeconds);
        throw new Error(data.error || "Could not create account.");
      }
      setView("verify-otp");
      setCooldown(data.resendCooldownSeconds || 60);
      setSuccessMsg(data.message);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Could not create account.");
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyRegistrationOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    clearAlerts();
    setLoading(true);
    try {
      const timezone =
        typeof Intl !== "undefined"
          ? Intl.DateTimeFormat().resolvedOptions().timeZone || "Asia/Karachi"
          : "Asia/Karachi";
      const res = await signIn("email-otp", {
        email: email.trim(),
        code: otp.replace(/\D/g, "").slice(0, 6),
        fullName: fullName.trim(),
        timezone,
        redirect: false,
      });
      if (res?.error) {
        setErrorMsg(res.error);
      } else {
        setSuccessMsg("Email verified! Redirecting to your workspace...");
        router.replace(callbackUrl);
        router.refresh();
      }
    } catch {
      setErrorMsg("Verification failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleSendRecoveryOtp = async (e?: React.FormEvent) => {
    e?.preventDefault();
    clearAlerts();
    if (!email.trim()) {
      setErrorMsg("Please enter your email address first.");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/auth/send-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), fullName: fullName.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (typeof data.retryAfterSeconds === "number") setCooldown(data.retryAfterSeconds);
        throw new Error(data.error || "Could not send verification code.");
      }
      setCooldown(data.resendCooldownSeconds || 60);
      setSuccessMsg(data.message);
      if (view === "forgot") setView("reset");
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Could not send verification code.");
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    clearAlerts();
    setLoading(true);
    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim(),
          code: otp.replace(/\D/g, "").slice(0, 6),
          newPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not reset password.");
      setSuccessMsg(data.message);
      setPassword("");
      setNewPassword("");
      setOtp("");
      setView("signin");
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Could not reset password.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[84vh] flex items-center justify-center px-4 py-10 sm:py-14 bg-nexora-soft">
      <div className="w-full max-w-md glass-panel rounded-3xl p-6 sm:p-8 shadow-2xl space-y-6">
        {/* Brand Logo & Heading */}
        <div className="text-center space-y-2">
          <img
            src={brandingConfig.logoMark}
            alt="NEXORA AI"
            className="mx-auto h-14 w-14 rounded-2xl bg-white p-1.5 shadow-md border border-slate-200/80 object-contain"
          />
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
            Welcome to <span className="text-gradient-nexora">NEXORA AI</span>
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Access your private workspace, studios &amp; automatic deadline reminders
          </p>
        </div>

        {/* Sign In / Create Account Tabs */}
        {(view === "signin" || view === "register") && (
          <>
            <div className="grid grid-cols-2 rounded-2xl bg-slate-100/90 dark:bg-slate-800/80 p-1">
              <button
                type="button"
                onClick={() => {
                  setView("signin");
                  clearAlerts();
                }}
                className={`rounded-xl py-2 text-xs font-bold transition ${
                  view === "signin"
                    ? "bg-white dark:bg-slate-900 text-violet-700 dark:text-cyan-300 shadow-sm"
                    : "text-slate-600 dark:text-slate-400"
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setView("register");
                  clearAlerts();
                }}
                className={`rounded-xl py-2 text-xs font-bold transition ${
                  view === "register"
                    ? "bg-white dark:bg-slate-900 text-violet-700 dark:text-cyan-300 shadow-sm"
                    : "text-slate-600 dark:text-slate-400"
                }`}
              >
                Create Account
              </button>
            </div>

            {/* Official Continue with Google Button */}
            <button
              type="button"
              disabled={googleLoading}
              onClick={handleGoogleLogin}
              className="w-full inline-flex items-center justify-center gap-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-3 text-sm font-semibold text-slate-800 dark:text-slate-100 shadow-sm hover:border-violet-400 hover:bg-violet-50/40 dark:hover:bg-slate-800 transition disabled:opacity-60"
            >
              {googleLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <GoogleIcon />}
              <span>{googleLoading ? "Connecting to Google..." : "Continue with Google"}</span>
            </button>

            <div className="relative flex items-center">
              <div className="flex-grow border-t border-slate-200 dark:border-slate-700" />
              <span className="mx-3 text-[10px] font-bold tracking-wider uppercase text-slate-400">
                OR CONTINUE WITH EMAIL
              </span>
              <div className="flex-grow border-t border-slate-200 dark:border-slate-700" />
            </div>
          </>
        )}

        {/* VIEW 1: SIGN IN */}
        {view === "signin" && (
          <form onSubmit={handleSignIn} className="space-y-4">
            <div>
              <label htmlFor="signin-email" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Email Address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="signin-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="input-nexora !pl-10"
                />
              </div>
            </div>

            <div>
              <label htmlFor="signin-password" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="signin-password"
                  type={showPassword ? "text" : "password"}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="input-nexora !pl-10 !pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between text-xs">
              <label className="flex items-center gap-2 text-slate-600 dark:text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="accent-violet-600 rounded"
                />
                Remember me
              </label>
              <button
                type="button"
                onClick={() => {
                  setView("forgot");
                  clearAlerts();
                }}
                className="font-semibold text-violet-700 dark:text-cyan-300 hover:underline"
              >
                Forgot Password?
              </button>
            </div>

            <button type="submit" disabled={loading} className="btn-nexora w-full !py-3 disabled:opacity-50">
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <ArrowRight className="w-4 h-4" />}
              {loading ? "Signing In..." : "Sign In"}
            </button>
          </form>
        )}

        {/* VIEW 2: CREATE ACCOUNT */}
        {view === "register" && (
          <form onSubmit={handleCreateAccount} className="space-y-3.5">
            <div>
              <label htmlFor="reg-name" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Full Name
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="reg-name"
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Your full name"
                  className="input-nexora !pl-10"
                />
              </div>
            </div>

            <div>
              <label htmlFor="reg-email" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Email Address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="reg-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="input-nexora !pl-10"
                />
              </div>
            </div>

            <div>
              <label htmlFor="reg-password" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Password (min 8 characters)
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="reg-password"
                  type={showPassword ? "text" : "password"}
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Create a strong password"
                  className="input-nexora !pl-10 !pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div>
              <label htmlFor="reg-confirm" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Confirm Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="reg-confirm"
                  type={showPassword ? "text" : "password"}
                  required
                  minLength={8}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter your password"
                  className="input-nexora !pl-10"
                />
              </div>
            </div>

            <button type="submit" disabled={loading} className="btn-nexora w-full !py-3 disabled:opacity-50">
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <ArrowRight className="w-4 h-4" />}
              {loading ? "Creating Account..." : "Create Account"}
            </button>
          </form>
        )}

        {/* VIEW 3: EMAIL VERIFICATION OTP (FOR NEW ACCOUNT) */}
        {view === "verify-otp" && (
          <form onSubmit={handleVerifyRegistrationOtp} className="space-y-4">
            <p className="text-xs text-slate-600 dark:text-slate-300">
              Enter the 6-digit verification code sent to <strong>{email}</strong> to activate your account.
            </p>
            <div className="relative">
              <KeyRound className="w-4 h-4 text-violet-600 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                autoFocus
                inputMode="numeric"
                maxLength={6}
                required
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
                placeholder="000000"
                className="input-nexora !pl-10 text-center font-mono text-2xl font-extrabold tracking-[0.45em]"
              />
            </div>
            <button type="submit" disabled={loading || otp.length !== 6} className="btn-nexora w-full !py-3 disabled:opacity-50">
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
              {loading ? "Verifying..." : "Verify & Continue"}
            </button>
            <div className="flex items-center justify-between text-xs">
              <button
                type="button"
                disabled={cooldown > 0 || loading}
                onClick={() => handleSendRecoveryOtp()}
                className="inline-flex items-center gap-1 font-semibold text-violet-700 disabled:opacity-50"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                {cooldown > 0 ? `Resend in ${cooldown}s` : "Resend Code"}
              </button>
              <button type="button" onClick={() => setView("register")} className="text-slate-500 hover:underline">
                Back
              </button>
            </div>
          </form>
        )}

        {/* VIEW 4: FORGOT PASSWORD */}
        {view === "forgot" && (
          <form onSubmit={handleSendRecoveryOtp} className="space-y-4">
            <button
              type="button"
              onClick={() => {
                setView("signin");
                clearAlerts();
              }}
              className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-violet-700"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Back to Sign In
            </button>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">Reset Your Password</h2>
            <p className="text-xs text-slate-500">
              Enter your registered email and we&apos;ll send a 6-digit recovery code.
            </p>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="input-nexora"
            />
            <button type="submit" disabled={loading} className="btn-nexora w-full !py-3 disabled:opacity-50">
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Mail className="w-4 h-4" />}
              {loading ? "Sending Recovery Code..." : "Send Recovery Code"}
            </button>
          </form>
        )}

        {/* VIEW 5: ENTER RECOVERY OTP + NEW PASSWORD */}
        {view === "reset" && (
          <form onSubmit={handleResetPassword} className="space-y-4">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">Set New Password</h2>
            <input
              inputMode="numeric"
              maxLength={6}
              required
              value={otp}
              onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
              placeholder="6-Digit Recovery Code"
              className="input-nexora text-center font-mono text-lg font-bold tracking-[0.35em]"
            />
            <input
              type={showPassword ? "text" : "password"}
              required
              minLength={8}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="New password (min 8 characters)"
              className="input-nexora"
            />
            <button type="submit" disabled={loading || otp.length !== 6} className="btn-nexora w-full !py-3 disabled:opacity-50">
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : "Update Password"}
            </button>
          </form>
        )}

        {successMsg && (
          <div className="rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 p-3 text-xs font-semibold text-emerald-700 dark:text-emerald-300 flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{successMsg}</span>
          </div>
        )}

        {errorMsg && (
          <div role="alert" className="rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 p-3 text-xs font-semibold text-rose-700 dark:text-rose-200 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="p-12 text-center text-sm text-slate-500">Loading...</div>}>
      <LoginFormContent />
    </Suspense>
  );
}
