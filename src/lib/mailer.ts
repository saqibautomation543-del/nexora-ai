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

  const subject = "Your Email Verification Code — NEXORA AI";
  const text = `Hello ${safeName},\n\nYour verification code is:\n\n${params.otpCode}\n\nThis code will expire in 5 minutes.\n\nIf you did not request this code, please ignore this email.\n\nRegards,\nSaqib Khan — CEO, NEXORA AI`;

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
      <p style="margin:0; font-size:12px; color:#64748B;">Regards,<br /><strong style="color:#0F172A;">NEXORA AI Official Team</strong></p>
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
  subtitle?: string;
  notes?: string;
  remindFormatted?: string;
  deadlineFormatted: string;
  remainingTime: string;
  dashboardUrl: string;
  alertType?: "reminder" | "deadline_reached";
}) {
  const transporter = createTransporter();
  const from = process.env.SMTP_FROM || `"NEXORA AI" <${process.env.SMTP_USER}>`;
  const safeName = params.userName.trim() || "Valued User";
  const isDeadlineReached = params.alertType === "deadline_reached";

  const subject = isDeadlineReached
    ? `NEXORA AI Urgent Alert — Deadline Reached: ${params.taskTitle}`
    : `NEXORA AI Priority Reminder — ${params.taskTitle}`;

  const badgeLabel = isDeadlineReached
    ? "NEXORA AI · DEADLINE REACHED ALERT"
    : "NEXORA AI · SCHEDULED PRIORITY REMINDER";

  const heading = isDeadlineReached
    ? "Your Scheduled Work Deadline Has Arrived"
    : "Priority Reminder for Your Necessary Work";

  const introLine = isDeadlineReached
    ? `Your scheduled deadline for "${params.taskTitle}" has officially arrived right now. Please review and finalize this necessary task immediately.`
    : `This is your automatic scheduled reminder from NEXORA AI for your important work "${params.taskTitle}".`;

  const ceoMessage =
    "Official Priority Note — In accordance with NEXORA AI CEO Saqib Khan's priority standards, we are officially informing you that this work item is marked necessary on your schedule so you stay ahead and never miss your target.";

  const text = [
    `Assalam-o-Alaikum / Hello ${safeName},`,
    "",
    introLine,
    "",
    `Work / Project: ${params.taskTitle}`,
    params.subtitle ? `Details / Client / Course: ${params.subtitle}` : "",
    params.remindFormatted ? `Scheduled Remind Time: ${params.remindFormatted}` : "",
    `Final Deadline: ${params.deadlineFormatted}`,
    `Status: ${isDeadlineReached ? "Deadline Reached Now" : `Remaining Time: ${params.remainingTime}`}`,
    params.notes ? `Notes: ${params.notes}` : "",
    "",
    ceoMessage,
    "",
    `Open Smart Notes Dashboard: ${params.dashboardUrl}`,
    "",
    "Warm regards,",
    "Saqib Khan — Founder & CEO, NEXORA AI",
  ]
    .filter(Boolean)
    .join("\n");

  const html = `
  <div style="font-family: 'Plus Jakarta Sans', system-ui, -apple-system, sans-serif; background:#F5F3FF; padding:32px 16px;">
    <div style="max-width:560px; margin:0 auto; background:#FFFFFF; border-radius:20px; border:1px solid #E2E8F0; padding:32px; box-shadow:0 12px 32px rgba(15,23,42,0.08);">
      <div style="margin-bottom:16px;">
        <span style="display:inline-block; background:${isDeadlineReached ? "#FEF2F2" : "#F5F3FF"}; color:${isDeadlineReached ? "#DC2626" : "#7C3AED"}; font-size:11px; font-weight:800; padding:5px 12px; border-radius:999px; border:1px solid ${isDeadlineReached ? "#FECACA" : "#DDD6FE"};">
          ${escapeHtml(badgeLabel)}
        </span>
      </div>
      <h1 style="margin:0 0 12px; font-size:20px; color:#0F172A;">${escapeHtml(heading)}</h1>
      <p style="margin:0 0 12px; font-size:14px; color:#334155; line-height:1.6;">Assalam-o-Alaikum / Hello <strong>${escapeHtml(safeName)}</strong>,</p>
      <p style="margin:0 0 18px; font-size:14px; color:#334155; line-height:1.6;">${escapeHtml(introLine)}</p>

      <div style="background:#F8FAFC; border:1px solid #E2E8F0; border-radius:14px; padding:16px 18px; margin-bottom:18px; font-size:13px; color:#0F172A; line-height:1.85;">
        <div><strong>Necessary Work / Project:</strong> ${escapeHtml(params.taskTitle)}</div>
        ${params.subtitle ? `<div><strong>Course / Client / Topic:</strong> ${escapeHtml(params.subtitle)}</div>` : ""}
        ${params.remindFormatted ? `<div><strong>Saved Remind Time:</strong> ${escapeHtml(params.remindFormatted)}</div>` : ""}
        <div><strong>Final Deadline:</strong> ${escapeHtml(params.deadlineFormatted)}</div>
        <div><strong>Timeline Status:</strong> <span style="color:${isDeadlineReached ? "#DC2626" : "#4F46E5"}; font-weight:700;">${escapeHtml(isDeadlineReached ? "Deadline Reached Now — Action Required" : `${params.remainingTime} remaining`)}</span></div>
        ${params.notes ? `<div style="margin-top:6px; padding-top:6px; border-top:1px dashed #CBD5E1;"><strong>Notes:</strong> ${escapeHtml(params.notes)}</div>` : ""}
      </div>

      <div style="background:#F5F3FF; border-left:4px solid #7C3AED; border-radius:10px; padding:14px 16px; margin-bottom:22px; font-size:13px; color:#1E293B; line-height:1.65;">
        <strong style="color:#6D28D9;">Message from CEO Saqib Khan (NEXORA AI):</strong><br />
        This task/project is marked <strong>necessary</strong> on your NEXORA AI workspace. As per our CEO <strong>Saqib Khan</strong>'s priority standards, we are officially informing you right on time so your important work is completed smoothly without delay.
      </div>

      <a href="${escapeHtml(params.dashboardUrl)}" style="display:inline-block; background:linear-gradient(135deg,#2563EB,#7C3AED,#06B6D4); color:#FFFFFF; text-decoration:none; font-weight:700; font-size:14px; padding:12px 24px; border-radius:12px;">
        Open NEXORA AI Smart Notes
      </a>

      <hr style="border:none; border-top:1px solid #E2E8F0; margin:24px 0 16px;" />
      <p style="margin:0; font-size:12px; color:#64748B; line-height:1.6;">
        Official Automated Notification<br />
        <strong style="color:#0F172A;">Saqib Khan — Founder &amp; CEO, NEXORA AI</strong>
      </p>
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
