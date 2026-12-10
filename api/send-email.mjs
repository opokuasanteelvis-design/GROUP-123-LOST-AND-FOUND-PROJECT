import nodemailer from 'nodemailer';
import { metric } from '@vercel/functions';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/i;

function isSmtpConfigured() {
  return Boolean(process.env.GMAIL_USER && process.env.GMAIL_APP_PASSWORD);
}

export async function GET() {
  return Response.json(
    { configured: isSmtpConfigured() },
    { headers: { 'Cache-Control': 'no-store' } }
  );
}

export async function POST(request) {
  const startedAt = performance.now();
  let outcome = 'success';
  let kind = 'otp';

  try {
    if (!isSmtpConfigured()) {
      outcome = 'unconfigured';
      return Response.json(
        { ok: false, configured: false, error: 'GMAIL_USER and GMAIL_APP_PASSWORD are not configured on Vercel yet.' },
        { status: 503 }
      );
    }

    const body = await request.json();
    const toEmail = String(body.to_email || '').trim();
    const toName = String(body.to_name || 'QuadFind Member').trim();
    const subject = String(body.subject || 'QuadFind Verification').trim();
    const message = String(body.message || '').trim();
    const otpCode = String(body.otp_code || '').trim();
    kind = body.kind === 'claim' ? 'claim' : 'otp';

    if (!EMAIL_RE.test(toEmail) || !subject || !message) {
      outcome = 'bad_request';
      return Response.json({ ok: false, error: 'Invalid recipient email or message payload.' }, { status: 400 });
    }

    const transporter = nodemailer.createTransport({
      host: 'smtp.gmail.com',
      port: 465,
      secure: true,
      auth: {
        user: process.env.GMAIL_USER.trim(),
        pass: process.env.GMAIL_APP_PASSWORD.replace(/\s+/g, '')
      }
    });

    const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

    const codeBlock = (kind === 'otp' && otpCode)
      ? `<div style="margin:20px 0;padding:16px 24px;background:#161428;border:1px solid #F5C451;border-radius:12px;display:inline-block;font-family:monospace;font-size:28px;font-weight:700;letter-spacing:6px;color:#F5C451;">${esc(otpCode)}</div>`
      : '';

    const html = `
      <div style="font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;max-width:520px;margin:0 auto;padding:28px;background:#0c0b16;color:#f5f4fa;border-radius:16px;border:1px solid rgba(255,255,255,0.12);">
        <div style="font-size:13px;letter-spacing:2px;text-transform:uppercase;color:#F5C451;font-weight:700;margin-bottom:8px;">QUADFIND</div>
        <h2 style="margin:0 0 12px;font-size:20px;color:#ffffff;">${esc(subject)}</h2>
        <p style="margin:0 0 12px;color:#cbc8db;line-height:1.6;">Hi ${esc(toName)},</p>
        <p style="margin:0;color:#cbc8db;line-height:1.6;">${esc(message)}</p>
        ${codeBlock}
        <p style="margin:24px 0 0;font-size:12px;color:#8a86a3;">Sent automatically by QuadFind Campus Lost &amp; Found.</p>
      </div>
    `;

    await transporter.sendMail({
      from: `"QuadFind" <${process.env.GMAIL_USER.trim()}>`,
      to: toEmail,
      subject,
      text: `Hi ${toName},\n\n${message}\n\n— QuadFind`,
      html
    });

    return Response.json({ ok: true, mode: 'live', detail: 'Sent via Vercel Function (Gmail SMTP).' });
  } catch (error) {
    outcome = 'error';
    console.error('[api/send-email] Failed to send email:', error);
    return Response.json(
      { ok: false, error: 'Email delivery failed. Verify GMAIL_USER and GMAIL_APP_PASSWORD.' },
      { status: 500 }
    );
  } finally {
    metric('email.sent', 1, { outcome, kind });
    metric('email.duration_ms', performance.now() - startedAt, { outcome, kind });
  }
}
