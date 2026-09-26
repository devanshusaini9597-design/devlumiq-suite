/**
 * Landing / suite outbound email (SMTP via env).
 * Configure SMTP_HOST, SMTP_USER, SMTP_PASS (and optional SMTP_PORT, SMTP_FROM)
 * on the client install so invite + password emails deliver.
 */
import nodemailer from 'nodemailer';
import { PRODUCT_NAME } from '@/lib/product';

function sanitizeHeaderValue(value: string): string {
  return value.replace(/[\r\n\x00]/g, '');
}

export function isSmtpConfigured(): boolean {
  return !!(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);
}

export async function sendPlatformEmail(opts: {
  to: string;
  subject: string;
  html: string;
  text?: string;
}): Promise<{ sent: boolean; reason?: string }> {
  if (!isSmtpConfigured()) {
    return {
      sent: false,
      reason: 'Outbound email is not configured on this install yet.',
    };
  }

  const host = process.env.SMTP_HOST!;
  const port = parseInt(process.env.SMTP_PORT || '587', 10);
  const secure = process.env.SMTP_SECURE === 'true' || port === 465;
  const user = process.env.SMTP_USER!;
  const pass = process.env.SMTP_PASS!;
  const fromEmail = process.env.SMTP_FROM || process.env.SMTP_USER || 'noreply@localhost';
  const fromName = process.env.SMTP_FROM_NAME || PRODUCT_NAME;

  try {
    const transporter = nodemailer.createTransport({
      host,
      port,
      secure,
      auth: { user, pass },
      tls: { rejectUnauthorized: false },
    });

    await transporter.sendMail({
      from: sanitizeHeaderValue(`"${fromName}" <${fromEmail}>`),
      to: sanitizeHeaderValue(opts.to),
      subject: sanitizeHeaderValue(opts.subject),
      html: opts.html,
      text: opts.text || '',
    });
    return { sent: true };
  } catch (e) {
    console.error('[platform-email]', e);
    return {
      sent: false,
      reason: e instanceof Error ? e.message : 'Failed to send email',
    };
  }
}

export function buildTenantInviteEmail(opts: {
  inviteeName: string;
  inviterName: string;
  workspaceName: string;
  acceptUrl: string;
  expiresIn: string;
}) {
  const subject = `You're invited to ${opts.workspaceName} on ${PRODUCT_NAME}`;
  const text = [
    `Hi ${opts.inviteeName},`,
    '',
    `${opts.inviterName} invited you to join ${opts.workspaceName} as a Tenant Admin.`,
    `Open this link to activate your account and set your password:`,
    opts.acceptUrl,
    '',
    `This invitation expires in ${opts.expiresIn}.`,
    'If you did not expect this email, you can ignore it.',
  ].join('\n');

  const html = `
<!DOCTYPE html>
<html><body style="font-family:system-ui,-apple-system,sans-serif;background:#f8fafc;padding:32px;color:#0f172a">
  <div style="max-width:520px;margin:0 auto;background:#fff;border:1px solid #e2e8f0;border-radius:16px;padding:28px">
    <h1 style="font-size:20px;margin:0 0 12px">You're invited</h1>
    <p style="margin:0 0 16px;line-height:1.5;color:#475569">
      <strong>${opts.inviterName}</strong> invited you to join
      <strong>${opts.workspaceName}</strong> as a Tenant Admin (Portal + ATS + HRMS).
    </p>
    <p style="margin:0 0 20px">
      <a href="${opts.acceptUrl}" style="display:inline-block;background:#0f766e;color:#fff;text-decoration:none;padding:12px 18px;border-radius:10px;font-weight:600">
        Activate account &amp; set password
      </a>
    </p>
    <p style="margin:0;font-size:13px;color:#64748b;line-height:1.5">
      This link expires in ${opts.expiresIn}. If the button does not work, copy and paste:<br/>
      <span style="word-break:break-all;color:#0f766e">${opts.acceptUrl}</span>
    </p>
  </div>
</body></html>`;

  return { subject, html, text };
}

export function buildPasswordResetEmail(opts: {
  name: string;
  resetUrl: string;
  expiresIn: string;
}) {
  const product = process.env.NEXT_PUBLIC_PRODUCT_NAME?.trim() || 'Workflow';
  const subject = `Reset your ${product} password`;
  const text = [
    `Hi ${opts.name},`,
    '',
    `We received a request to reset your ${product} password.`,
    `Open this link to choose a new password:`,
    opts.resetUrl,
    '',
    `This link expires in ${opts.expiresIn}.`,
    'If you did not request this, you can ignore this email.',
  ].join('\n');

  const html = `
<!DOCTYPE html>
<html><body style="font-family:system-ui,-apple-system,sans-serif;background:#f8fafc;padding:32px;color:#0f172a">
  <div style="max-width:520px;margin:0 auto;background:#fff;border:1px solid #e2e8f0;border-radius:16px;padding:28px">
    <h1 style="font-size:20px;margin:0 0 12px">Reset your password</h1>
    <p style="margin:0 0 16px;line-height:1.5;color:#475569">
      Hi ${opts.name}, we received a request to reset your <strong>${product}</strong> password.
    </p>
    <p style="margin:0 0 20px">
      <a href="${opts.resetUrl}" style="display:inline-block;background:#0f766e;color:#fff;text-decoration:none;padding:12px 18px;border-radius:10px;font-weight:600">
        Choose a new password
      </a>
    </p>
    <p style="margin:0;font-size:13px;color:#64748b;line-height:1.5">
      This link expires in ${opts.expiresIn}. If the button does not work, copy and paste:<br/>
      <span style="word-break:break-all;color:#0f766e">${opts.resetUrl}</span>
    </p>
  </div>
</body></html>`;

  return { subject, html, text };
}
