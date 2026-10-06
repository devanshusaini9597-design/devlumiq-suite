import { PRODUCT_NAME } from '@/lib/product';
import nodemailer from 'nodemailer';

interface EmailOptions {
  to: string;
  subject: string;
  html: string;
  text?: string;
  from?: string;
}

function smtpSettings() {
  const host = process.env.SMTP_HOST;
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;
  const port = parseInt(process.env.SMTP_PORT || '587', 10);
  const secure = process.env.SMTP_SECURE === 'true' || port === 465;
  const fromEmail = process.env.SMTP_FROM || process.env.SMTP_FROM_EMAIL || user || '';
  const fromName = process.env.SMTP_FROM_NAME || process.env.FROM_NAME || PRODUCT_NAME;
  return { host, user, pass, port, secure, fromEmail, fromName };
}

/** Strip CR/LF/NUL so user-controlled values cannot inject SMTP headers. */
function sanitizeHeaderValue(value: string): string {
  return value.replace(/[\r\n\x00]/g, '');
}

function createTransporter() {
  const { host, user, pass, port, secure } = smtpSettings();
  if (!host || !user || !pass) return null;
  return nodemailer.createTransport({
    host,
    port,
    secure,
    auth: { user, pass },
    disableFileAccess: true,
    disableUrlAccess: true,
    tls: { rejectUnauthorized: false },
  });
}

/**
 * Send an email via SMTP if credentials are configured, otherwise log to console
 * (useful for local development / UI template mode).
 */
export async function sendEmail(options: EmailOptions): Promise<boolean> {
  const transporter = createTransporter();

  if (!transporter) {
    const { logger } = await import('@/lib/logger');
    logger.info('email.skipped', { reason: 'no_smtp', to: options.to, subject: options.subject });
    return true;
  }

  try {
    const { fromName, fromEmail } = smtpSettings();
    const defaultFrom = fromEmail ? `"${fromName}" <${fromEmail}>` : undefined;
    await transporter.sendMail({
      from: sanitizeHeaderValue(options.from || defaultFrom || `"${PRODUCT_NAME}" <noreply@localhost>`),
      to: sanitizeHeaderValue(options.to),
      subject: sanitizeHeaderValue(options.subject),
      html: options.html,
      text: options.text,
    });
    const { logger } = await import('@/lib/logger');
    logger.info('email.sent', { to: options.to, subject: options.subject });
    return true;
  } catch (err) {
    console.error('[Email] Failed to send:', err);
    return false;
  }
}

// ────────────────────────────────────────────────────────────────────────────
//  Template helpers
// ────────────────────────────────────────────────────────────────────────────

function brandColors() {
  return {
    primary: '#0d9488',
    primaryLight: '#14b8a6',
    text: '#333',
    muted: '#6b7280',
    faint: '#9ca3af',
    bg: '#f9fafb',
    white: '#ffffff',
    border: '#e5e7eb',
  } as const;
}

function emailWrapper(title: string, bodyHtml: string) {
  const c = brandColors();
  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${title}</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, Roboto, sans-serif; line-height: 1.6; color: ${c.text}; }
    .container { max-width: 600px; margin: 0 auto; padding: 20px; }
    .header { background: linear-gradient(135deg, ${c.primary}, ${c.primaryLight}); padding: 30px; border-radius: 12px 12px 0 0; text-align: center; }
    .header h1 { color: ${c.white}; margin: 0; font-size: 24px; }
    .content { background: ${c.bg}; padding: 30px; border-radius: 0 0 12px 12px; }
    .footer { text-align: center; margin-top: 30px; color: ${c.faint}; font-size: 12px; }
    .button { display: inline-block; background: ${c.primary}; color: ${c.white}; padding: 12px 24px; text-decoration: none; border-radius: 8px; margin: 16px 0; font-weight: 600; }
    .detail-row { display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid ${c.border}; }
    .detail-row:last-child { border-bottom: none; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header"><h1>${title}</h1></div>
    <div class="content">${bodyHtml}</div>
    <div class="footer">
      <p>This is an automated message from ${PRODUCT_NAME}.</p>
      <p>&copy; ${new Date().getFullYear()} ${PRODUCT_NAME}. All rights reserved.</p>
    </div>
  </div>
</body>
</html>`;
}

// ── Password Reset ───────────────────────────────────────────────────────────
export function generatePasswordResetEmail(
  name: string,
  resetUrl: string,
  expiresIn = '1 hour'
): { subject: string; html: string; text: string } {
  const subject = `Reset your ${PRODUCT_NAME} password`;
  const body = `
    <p>Hello <strong>${name}</strong>,</p>
    <p>We received a request to reset your password. Click the button below to set a new password:</p>
    <a href="${resetUrl}" class="button">Reset Password</a>
    <p style="color:#6b7280;font-size:14px">This link expires in ${expiresIn}. If you didn't request this, you can safely ignore this email.</p>
  `;
  const html = emailWrapper('Password Reset Request', body);
  const text = `Hello ${name},\n\nWe received a request to reset your password. Use this link (expires in ${expiresIn}):\n${resetUrl}\n\nIf you didn't request this, ignore this email.`;
  return { subject, html, text };
}

// ── Employee Invitation (Set Initial Password) ───────────────────────────────
export function generateEmployeeInvitationEmail(
  name: string,
  companyName: string,
  setPasswordUrl: string,
  tempPassword: string,
  expiresIn = '7 days'
): { subject: string; html: string; text: string } {
  const subject = `Welcome to ${companyName} — Set your ${PRODUCT_NAME} password`;
  const body = `
    <p>Hello <strong>${name}</strong>,</p>
    <p>You have been invited to join <strong>${companyName}</strong> on ${PRODUCT_NAME}.</p>
    <p>Your temporary password is: <code style="background:#f3f4f6;padding:4px 8px;border-radius:4px;font-size:16px;letter-spacing:1px">${tempPassword}</code></p>
    <p>For security, please set your own password by clicking the button below:</p>
    <a href="${setPasswordUrl}" class="button">Set Your Password</a>
    <p style="color:#6b7280;font-size:14px">This invitation link expires in ${expiresIn}. If you did not expect this email, please contact your administrator.</p>
  `;
  const html = emailWrapper(`Welcome to ${companyName}`, body);
  const text = `Hello ${name},\n\nYou have been invited to join ${companyName} on ${PRODUCT_NAME}.\n\nYour temporary password: ${tempPassword}\n\nPlease set your own password here:\n${setPasswordUrl}\n\nThis link expires in ${expiresIn}.`;
  return { subject, html, text };
}

// ── Leave Status Notification ────────────────────────────────────────────────
export function generateLeaveStatusEmail(
  name: string,
  leaveTypeName: string,
  days: number,
  startDate: string,
  endDate: string,
  status: 'APPROVED' | 'REJECTED',
  comments?: string | null,
): { subject: string; html: string; text: string } {
  const c = brandColors();
  const isApproved = status === 'APPROVED';
  const statusColor = isApproved ? '#059669' : '#dc2626';
  const statusBg    = isApproved ? '#ecfdf5'  : '#fef2f2';
  const statusLabel = isApproved ? 'Approved' : 'Rejected';
  const subject = `Leave Request ${statusLabel} — ${leaveTypeName} (${days} day${days !== 1 ? 's' : ''})`;
  const body = `
    <p>Hello <strong>${name}</strong>,</p>
    <p>Your leave request has been <strong style="color:${statusColor}">${statusLabel.toLowerCase()}</strong>.</p>
    <div style="background:${statusBg};border:1px solid ${statusColor}30;padding:16px 20px;border-radius:10px;margin:16px 0">
      <div class="detail-row"><span><strong>Leave Type:</strong></span><span>${leaveTypeName}</span></div>
      <div class="detail-row"><span><strong>Duration:</strong></span><span>${days} day${days !== 1 ? 's' : ''}</span></div>
      <div class="detail-row"><span><strong>From:</strong></span><span>${startDate}</span></div>
      <div class="detail-row"><span><strong>To:</strong></span><span>${endDate}</span></div>
      <div class="detail-row"><span><strong>Status:</strong></span><span style="color:${statusColor};font-weight:600">${statusLabel}</span></div>
      ${comments ? `<div class="detail-row"><span><strong>Comments:</strong></span><span>${comments}</span></div>` : ''}
    </div>
    ${isApproved
      ? `<p style="color:${c.muted};font-size:14px">Your leave balance has been updated accordingly.</p>`
      : `<p style="color:${c.muted};font-size:14px">Please contact your manager or HR if you have questions about this decision.</p>`}
  `;
  const html = emailWrapper(`Leave Request ${statusLabel}`, body);
  const text = `Hello ${name},\n\nYour ${leaveTypeName} leave request (${days} day${days !== 1 ? 's' : ''}, ${startDate} – ${endDate}) has been ${statusLabel.toLowerCase()}.${comments ? `\n\nComments: ${comments}` : ''}`;
  return { subject, html, text };
}

// ── Expense Status Notification ───────────────────────────────────────────────
export function generateExpenseStatusEmail(
  name: string,
  title: string,
  amount: number,
  currency: string,
  status: 'APPROVED' | 'REJECTED',
  rejectionReason?: string | null,
): { subject: string; html: string; text: string } {
  const c = brandColors();
  const isApproved = status === 'APPROVED';
  const statusColor = isApproved ? '#059669' : '#dc2626';
  const statusBg    = isApproved ? '#ecfdf5'  : '#fef2f2';
  const statusLabel = isApproved ? 'Approved' : 'Rejected';
  const subject = `Expense Claim ${statusLabel} — ${title}`;
  const body = `
    <p>Hello <strong>${name}</strong>,</p>
    <p>Your expense claim has been <strong style="color:${statusColor}">${statusLabel.toLowerCase()}</strong>.</p>
    <div style="background:${statusBg};border:1px solid ${statusColor}30;padding:16px 20px;border-radius:10px;margin:16px 0">
      <div class="detail-row"><span><strong>Title:</strong></span><span>${title}</span></div>
      <div class="detail-row"><span><strong>Amount:</strong></span><span>${currency} ${amount.toFixed(2)}</span></div>
      <div class="detail-row"><span><strong>Status:</strong></span><span style="color:${statusColor};font-weight:600">${statusLabel}</span></div>
      ${rejectionReason ? `<div class="detail-row"><span><strong>Reason:</strong></span><span>${rejectionReason}</span></div>` : ''}
    </div>
    ${isApproved
      ? `<p style="color:${c.muted};font-size:14px">Your claim will be processed in the next payroll cycle.</p>`
      : `<p style="color:${c.muted};font-size:14px">Please contact HR if you wish to resubmit or have questions.</p>`}
  `;
  const html = emailWrapper(`Expense Claim ${statusLabel}`, body);
  const text = `Hello ${name},\n\nYour expense claim "${title}" (${currency} ${amount.toFixed(2)}) has been ${statusLabel.toLowerCase()}.${rejectionReason ? `\n\nReason: ${rejectionReason}` : ''}`;
  return { subject, html, text };
}

// ── Timesheet Status Notification ─────────────────────────────────────────────
export function generateTimesheetStatusEmail(
  name: string,
  weekLabel: string,
  totalHours: number,
  status: 'APPROVED' | 'REJECTED',
  notes?: string | null,
): { subject: string; html: string; text: string } {
  const c = brandColors();
  const isApproved = status === 'APPROVED';
  const statusColor = isApproved ? '#059669' : '#dc2626';
  const statusBg    = isApproved ? '#ecfdf5'  : '#fef2f2';
  const statusLabel = isApproved ? 'Approved' : 'Rejected';
  const subject = `Timesheet ${statusLabel} — ${weekLabel}`;
  const body = `
    <p>Hello <strong>${name}</strong>,</p>
    <p>Your timesheet has been <strong style="color:${statusColor}">${statusLabel.toLowerCase()}</strong>.</p>
    <div style="background:${statusBg};border:1px solid ${statusColor}30;padding:16px 20px;border-radius:10px;margin:16px 0">
      <div class="detail-row"><span><strong>Week:</strong></span><span>${weekLabel}</span></div>
      <div class="detail-row"><span><strong>Total Hours:</strong></span><span>${totalHours}h</span></div>
      <div class="detail-row"><span><strong>Status:</strong></span><span style="color:${statusColor};font-weight:600">${statusLabel}</span></div>
      ${notes ? `<div class="detail-row"><span><strong>Notes:</strong></span><span>${notes}</span></div>` : ''}
    </div>
    ${isApproved
      ? `<p style="color:${c.muted};font-size:14px">Your hours have been logged and are now final.</p>`
      : `<p style="color:${c.muted};font-size:14px">Please review your timesheet and resubmit after corrections.</p>`}
  `;
  const html = emailWrapper(`Timesheet ${statusLabel}`, body);
  const text = `Hello ${name},\n\nYour timesheet for ${weekLabel} (${totalHours}h) has been ${statusLabel.toLowerCase()}.${notes ? `\n\nNotes: ${notes}` : ''}`;
  return { subject, html, text };
}

// ── Legacy templates (keep for backward compat) ──────────────────────────────
export function generateApplicationConfirmationEmail(
  candidateName: string,
  jobTitle: string
): { subject: string; html: string; text: string } {
  const subject = `Application Received - ${jobTitle}`;
  const body = `
    <p>Hi <strong>${candidateName}</strong>,</p>
    <p>Thank you for applying for the position:</p>
    <div style="background:#e0f2fe;color:#0369a1;padding:8px 16px;border-radius:20px;display:inline-block;font-weight:600;margin:10px 0">${jobTitle}</div>
    <p>We have received your application and our team is reviewing it carefully. We aim to get back to all applicants within <strong>5 business days</strong>.</p>
    <p>In the meantime, feel free to explore more about our company and culture.</p>
    <a href="${process.env.NEXT_PUBLIC_APP_URL || process.env.NEXT_PUBLIC_LANDING_URL || ''}" class="button">Visit Our Website</a>
  `;
  const html = emailWrapper('Application Received', body);
  const text = `Hi ${candidateName},\n\nThank you for applying for the ${jobTitle} position.\n\nWe have received your application and our team is reviewing it carefully. We aim to get back to all applicants within 5 business days.\n\nBest regards,\n${PRODUCT_NAME}`;
  return { subject, html, text };
}

export function generateNewApplicationNotificationEmail(
  candidateName: string,
  candidateEmail: string,
  jobTitle: string,
  jobId: string
): { subject: string; html: string; text: string } {
  const subject = `New Application: ${candidateName} for ${jobTitle}`;
  const body = `
    <p>A new candidate has applied for a position.</p>
    <div style="background:#fff;padding:20px;border-radius:8px;margin:20px 0">
      <h3 style="margin-top:0;color:#0d9488">Candidate Details</h3>
      <div class="detail-row"><span><strong>Name:</strong></span><span>${candidateName}</span></div>
      <div class="detail-row"><span><strong>Email:</strong></span><span>${candidateEmail}</span></div>
      <div class="detail-row"><span><strong>Position:</strong></span><span>${jobTitle}</span></div>
      <div class="detail-row"><span><strong>Applied:</strong></span><span>${new Date().toLocaleString()}</span></div>
    </div>
    <a href="${process.env.NEXT_PUBLIC_APP_URL || process.env.NEXT_PUBLIC_LANDING_URL || ''}/dashboard/candidates/${jobId}" class="button">View in Dashboard</a>
  `;
  const html = emailWrapper('New Application Received', body);
  const text = `New Application Received\n\nCandidate: ${candidateName}\nEmail: ${candidateEmail}\nPosition: ${jobTitle}\nApplied: ${new Date().toLocaleString()}\n\nView in Dashboard: ${process.env.NEXT_PUBLIC_APP_URL || process.env.NEXT_PUBLIC_LANDING_URL || ''}/dashboard/candidates/${jobId}`;
  return { subject, html, text };
}

