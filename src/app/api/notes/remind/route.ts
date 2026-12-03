import { NextRequest, NextResponse } from "next/server";
import nodemailer from "nodemailer";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
    const taskTitle = typeof body?.taskTitle === "string" ? body.taskTitle.trim() : "Pending Task";
    const roleMode = typeof body?.roleMode === "string" ? body.roleMode : "Task";
    const deadline = typeof body?.deadline === "string" ? body.deadline : "";
    const details = typeof body?.details === "string" ? body.details : "";

    if (!EMAIL_RE.test(email)) {
      return NextResponse.json({ error: "Please enter a valid reminder email address." }, { status: 400 });
    }

    const subject = `Nexora AI Reminder: "${taskTitle}" deadline is tomorrow (${deadline})`;
    const textBody = `Assalam-o-Alaikum / Hello,\n\nThis is your automatic Nexora AI reminder:\n\nYour ${roleMode} task "${taskTitle}" is still pending and its deadline is tomorrow (${deadline}).\n${details ? `\nDetails: ${details}\n` : ""}\nPlease complete or update it in your Nexora AI Smart Notes workspace.\n\n— NEXORA AI (Create. Automate. Grow.)`;

    const smtpHost = process.env.SMTP_HOST;
    const smtpUser = process.env.SMTP_USER;
    const smtpPass = process.env.SMTP_PASS;
    const smtpPort = Number(process.env.SMTP_PORT || 587);

    if (smtpHost && smtpUser && smtpPass) {
      const transporter = nodemailer.createTransport({
        host: smtpHost,
        port: smtpPort,
        secure: smtpPort === 465,
        auth: { user: smtpUser, pass: smtpPass },
      });

      await transporter.sendMail({
        from: `"NEXORA AI Reminders" <${smtpUser}>`,
        to: email,
        subject,
        text: textBody,
        html: `
          <div style="font-family:system-ui,sans-serif;max-width:520px;margin:0 auto;padding:24px;border-radius:16px;border:1px solid #e2e8f0;">
            <span style="display:inline-block;background:#F5F3FF;color:#7C3AED;font-weight:700;font-size:12px;padding:4px 10px;border-radius:999px;">NEXORA AI · 1-DAY DEADLINE ALERT</span>
            <h2 style="margin:12px 0 8px;color:#0F172A;">${taskTitle}</h2>
            <p style="color:#334155;font-size:14px;line-height:1.6;">
              Your <strong>${roleMode}</strong> task is currently <strong>pending</strong>, and its deadline is <strong>tomorrow (${deadline})</strong>.
            </p>
            ${details ? `<p style="background:#F8FAFC;padding:12px;border-radius:10px;color:#475569;font-size:13px;">${details}</p>` : ""}
            <p style="color:#64748B;font-size:12px;margin-top:16px;">— NEXORA AI Smart Notes &amp; Reminders</p>
          </div>
        `,
      });

      return NextResponse.json({
        sentViaSmtp: true,
        message: `Reminder email sent to ${email} for "${taskTitle}".`,
      });
    }

    return NextResponse.json({
      sentViaSmtp: false,
      previewSubject: subject,
      previewBody: textBody,
      message: `In-app reminder logged for ${email} (configure SMTP_USER & SMTP_PASS in .env.local / Vercel for real inbox delivery).`,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to process reminder." },
      { status: 500 }
    );
  }
}
