import nodemailer from "nodemailer";

export class SmtpNotConfiguredError extends Error {
  constructor() {
    super(
      "SMTP email delivery is not configured yet. Please set SMTP_HOST, SMTP_PORT, SMTP_USER, and SMTP_PASS in frontend/.env.local (or Vercel Environment Variables)."
    );
    this.name = "SmtpNotConfiguredError";
  }
}

export function isSmtpConfigured(): boolean {
  return Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);
}

function createTransporter() {
  if (!isSmtpConfigured()) {
    throw new SmtpNotConfiguredError();
  }
  const port = Number(process.env.SMTP_PORT || 587);
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port,
    secure: port === 465,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export async function sendOtpVerificationEmail(params: {
  toEmail: string;
  userName: string;
  otpCode: string;
}) {
  const transporter = createTransporter();
  const from = process.env.SMTP_FROM || `"NEXORA AI" <${process.env.SMTP_USER}>`;
  const safeName = params.userName.trim() || "there";

  const subject = "Your Email Verification Code";
  const text = `Hello ${safeName},\n\nYour verification code is:\n\n${params.otpCode}\n\nThis code will expire in 5 minutes.\n\nIf you did not request this code, please ignore this email.\n\nRegards,\nNEXORA AI`;

  const html = `
  <div style="font-family: 'Plus Jakarta Sans', system-ui, -apple-system, sans-serif; background:#F5F3FF; padding:32px 16px;">
    <div style="max-width:520px; margin:0 auto; background:#FFFFFF; border-radius:20px; border:1px solid #E2E8F0; padding:32px; box-shadow:0 12px 32px rgba(15,23,42,0.08);">
      <div style="margin-bottom:20px;">
        <span style="font-size:20px; font-weight:800; color:#0F172A; letter-spacing:-0.02em;">NEXORA <span style="color:#7C3AED;">AI</span></span>
        <p style="margin:4px 0 0; font-size:12px; color:#64748B;">Create. Automate. Grow.</p>
      </div>
      <h1 style="margin:0 0 12px; font-size:20px; color:#0F172A;">Your Email Verification Code</h1>
      <p style="margin:0 0 16px; font-size:14px; color:#334155; line-height:1.6;">Hello ${escapeHtml(safeName)},</p>
      <p style="margin:0 0 12px; font-size:14px; color:#334155;">Your verification code is:</p>
      <div style="margin:18px 0; padding:18px; background:#F5F3FF; border:1px solid #DDD6FE; border-radius:14px; text-align:center; font-family:monospace; font-size:34px; font-weight:800; letter-spacing:10px; color:#0F172A;">
        ${escapeHtml(params.otpCode)}
      </div>
      <p style="margin:0 0 10px; font-size:13px; color:#475569;">This code will expire in <strong>5 minutes</strong>.</p>
      <p style="margin:0 0 20px; font-size:13px; color:#64748B;">If you did not request this code, please ignore this email.</p>
      <hr style="border:none; border-top:1px solid #E2E8F0; margin:20px 0;" />
      <p style="margin:0; font-size:12px; color:#64748B;">Regards,<br /><strong style="color:#0F172A;">NEXORA AI</strong></p>
    </div>
  </div>`;

  await transporter.sendMail({
    from,
    to: params.toEmail,
    subject,
    text,
    html,
  });
}

export async function sendDeadlineReminderEmail(params: {
  toEmail: string;
  userName: string;
  taskTitle: string;
  deadlineFormatted: string;
  remainingTime: string;
  dashboardUrl: string;
}) {
  const transporter = createTransporter();
  const from = process.env.SMTP_FROM || `"NEXORA AI" <${process.env.SMTP_USER}>`;
  const safeName = params.userName.trim() || "there";

  const subject = "Reminder — Your Deadline Is Tomorrow";
  const text = `Hello ${safeName},\n\nThis is a friendly reminder that your upcoming deadline is approaching.\n\nTask: ${params.taskTitle}\nDeadline: ${params.deadlineFormatted}\nRemaining Time: ${params.remainingTime}\n\nPlease complete your task before the deadline.\n\nOpen Dashboard: ${params.dashboardUrl}\n\nRegards,\nNEXORA AI`;

  const html = `
  <div style="font-family: 'Plus Jakarta Sans', system-ui, -apple-system, sans-serif; background:#F5F3FF; padding:32px 16px;">
    <div style="max-width:540px; margin:0 auto; background:#FFFFFF; border-radius:20px; border:1px solid #E2E8F0; padding:32px; box-shadow:0 12px 32px rgba(15,23,42,0.08);">
      <div style="margin-bottom:16px;">
        <span style="display:inline-block; background:#F5F3FF; color:#7C3AED; font-size:11px; font-weight:700; padding:4px 10px; border-radius:999px; border:1px solid #DDD6FE;">NEXORA AI · DEADLINE REMINDER</span>
      </div>
      <h1 style="margin:0 0 12px; font-size:20px; color:#0F172A;">Reminder — Your Deadline Is Tomorrow</h1>
      <p style="margin:0 0 14px; font-size:14px; color:#334155; line-height:1.6;">Hello ${escapeHtml(safeName)},</p>
      <p style="margin:0 0 18px; font-size:14px; color:#334155; line-height:1.6;">This is a friendly reminder that your upcoming deadline is approaching.</p>
      <div style="background:#F8FAFC; border:1px solid #E2E8F0; border-radius:14px; padding:16px; margin-bottom:20px; font-size:13px; color:#0F172A; line-height:1.8;">
        <div><strong>Task:</strong> ${escapeHtml(params.taskTitle)}</div>
        <div><strong>Deadline:</strong> ${escapeHtml(params.deadlineFormatted)}</div>
        <div><strong>Remaining Time:</strong> ${escapeHtml(params.remainingTime)}</div>
      </div>
      <p style="margin:0 0 20px; font-size:14px; color:#334155;">Please complete your task before the deadline.</p>
      <a href="${escapeHtml(params.dashboardUrl)}" style="display:inline-block; background:linear-gradient(135deg,#2563EB,#7C3AED,#06B6D4); color:#FFFFFF; text-decoration:none; font-weight:700; font-size:14px; padding:12px 24px; border-radius:12px;">
        Open Dashboard
      </a>
      <hr style="border:none; border-top:1px solid #E2E8F0; margin:24px 0;" />
      <p style="margin:0; font-size:12px; color:#64748B;">Regards,<br /><strong style="color:#0F172A;">NEXORA AI</strong></p>
    </div>
  </div>`;

  await transporter.sendMail({
    from,
    to: params.toEmail,
    subject,
    text,
    html,
  });
}
