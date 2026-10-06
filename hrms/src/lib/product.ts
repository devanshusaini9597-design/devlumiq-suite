/**
 * Product branding for this HRMS deployment.
 * Override via NEXT_PUBLIC_PRODUCT_NAME (suite.config.json / .env).
 */
export const SUITE_NAME = 'Workflow';

export const MODULE_NAME = 'HRMS';

export const PRODUCT_NAME =
  process.env.NEXT_PUBLIC_PRODUCT_NAME?.trim() || SUITE_NAME;

export const PRODUCT_SHORT = PRODUCT_NAME;

export const PRODUCT_MODULE_NAME = `${PRODUCT_NAME} ${MODULE_NAME}`;

function hostFromPublicUrl(raw?: string): string {
  if (!raw) return '';
  try {
    return new URL(raw).hostname.replace(/^www\./, '');
  } catch {
    return '';
  }
}

/** Support inbox derived from this install (never a vendor leftover). */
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
    hostFromPublicUrl(process.env.NEXT_PUBLIC_APP_URL)
  ).replace(/^(ats|hr)\./, '');
  return host ? `admin@${host}` : 'admin@localhost';
}

export function publicAppUrl(): string {
  return (
    process.env.NEXT_PUBLIC_APP_URL ||
    process.env.NEXT_PUBLIC_LANDING_URL ||
    ''
  ).replace(/\/$/, '');
}

/** Swap leftover vendor copy for the deployed product name and mailbox. */
export function applyProductBrand(text: string): string {
  if (!text) return text;
  const support = supportMailbox();
  const app = publicAppUrl();
  const landing = (process.env.NEXT_PUBLIC_LANDING_URL || '').replace(/\/$/, '');
  let out = text.replace(/DevLumiq Suite/g, PRODUCT_NAME).replace(/DevLumiq/g, PRODUCT_NAME);
  out = out
    .replace(/support@devlumiq\.com/gi, support)
    .replace(/privacy@devlumiq\.com/gi, support)
    .replace(/hello@devlumiq\.com/gi, support)
    .replace(/tax-help@devlumiq\.com/gi, support)
    .replace(/noreply@devlumiq\.com/gi, support)
    .replace(/careers@devlumiq\.com/gi, support);
  if (app) {
    out = out.replace(/https?:\/\/(hr|ats)\.devlumiq\.com/gi, app);
  }
  if (landing) {
    out = out.replace(/https?:\/\/(www\.)?devlumiq\.com/gi, landing);
    out = out.replace(/app\.devlumiq/gi, landing.replace(/^https?:\/\//, ''));
  }
  return out;
}
