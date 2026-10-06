/**
 * Platform product branding for the landing / control-plane app.
 * Override via NEXT_PUBLIC_PRODUCT_NAME (from suite.config.json productName).
 */
export const SUITE_NAME = 'Workflow';

export const PRODUCT_NAME =
  process.env.NEXT_PUBLIC_PRODUCT_NAME?.trim() || SUITE_NAME;

export const PRODUCT_SHORT = PRODUCT_NAME;

function hostFromPublicUrl(raw?: string): string {
  if (!raw) return '';
  try {
    return new URL(raw).hostname.replace(/^www\./, '');
  } catch {
    return '';
  }
}

export function supportMailbox(): string {
  const explicit = (
    process.env.NEXT_PUBLIC_SUPPORT_EMAIL ||
    process.env.SUPPORT_EMAIL ||
    process.env.SMTP_FROM ||
    process.env.SMTP_USER ||
    ''
  ).trim().replace(/^["']|["']$/g, '');
  if (explicit.includes('@')) return explicit;
  const host = (
    hostFromPublicUrl(process.env.NEXT_PUBLIC_LANDING_URL) ||
    hostFromPublicUrl(process.env.NEXT_PUBLIC_APP_URL) ||
    hostFromPublicUrl(process.env.NEXT_PUBLIC_ATS_URL) ||
    hostFromPublicUrl(process.env.NEXT_PUBLIC_HRMS_URL)
  ).replace(/^(ats|hr)\./, '');
  return host ? `admin@${host}` : 'admin@localhost';
}

/** Swap leftover vendor copy for the deployed product name and mailbox. */
export function applyProductBrand(text: string): string {
  if (!text) return text;
  const support = supportMailbox();
  const landing = (process.env.NEXT_PUBLIC_LANDING_URL || '').replace(/\/$/, '');
  const ats = (process.env.NEXT_PUBLIC_ATS_URL || '').replace(/\/$/, '');
  const hrms = (process.env.NEXT_PUBLIC_HRMS_URL || '').replace(/\/$/, '');
  let out = text.replace(/DevLumiq Suite/g, PRODUCT_NAME).replace(/DevLumiq/g, PRODUCT_NAME);
  out = out
    .replace(/support@devlumiq\.com/gi, support)
    .replace(/privacy@devlumiq\.com/gi, support)
    .replace(/hello@devlumiq\.com/gi, support)
    .replace(/tax-help@devlumiq\.com/gi, support)
    .replace(/noreply@devlumiq\.com/gi, support)
    .replace(/careers@devlumiq\.com/gi, support);
  if (hrms) out = out.replace(/https?:\/\/hr\.devlumiq\.com/gi, hrms);
  if (ats) out = out.replace(/https?:\/\/ats\.devlumiq\.com/gi, ats);
  if (landing) {
    out = out.replace(/https?:\/\/(www\.)?devlumiq\.com/gi, landing);
    out = out.replace(/app\.devlumiq/gi, landing.replace(/^https?:\/\//, ''));
  }
  return out;
}
