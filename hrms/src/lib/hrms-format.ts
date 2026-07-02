/**
 * HRMS formatting utilities.
 * Currency-aware: always pass the currency code from CompanySettings.
 */

const CURRENCY_LOCALE: Record<string, string> = {
  INR: 'en-IN', USD: 'en-US', EUR: 'de-DE', GBP: 'en-GB',
  AED: 'ar-AE', SGD: 'en-SG', CAD: 'en-CA', AUD: 'en-AU',
  JPY: 'ja-JP', CNY: 'zh-CN', SAR: 'ar-SA', MYR: 'ms-MY',
  MKD: 'mk-MK',
};

/** Format a number as currency (e.g. ₹1,23,456 or $123,456). */
export function fmtCurrency(amount: number, currency = 'INR'): string {
  const locale = CURRENCY_LOCALE[currency] ?? 'en-US';
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    maximumFractionDigits: 0,
  }).format(amount);
}

/** Compact currency — K / L / Cr / M etc. */
export function fmtCompact(amount: number, currency = 'INR'): string {
  const sym = fmtCurrencySymbol(currency);
  if (currency === 'INR') {
    if (amount >= 1e7) return `${sym}${(amount / 1e7).toFixed(2)} Cr`;
    if (amount >= 1e5) return `${sym}${(amount / 1e5).toFixed(1)} L`;
    if (amount >= 1e3) return `${sym}${(amount / 1e3).toFixed(1)} K`;
  } else {
    if (amount >= 1e9) return `${sym}${(amount / 1e9).toFixed(2)} B`;
    if (amount >= 1e6) return `${sym}${(amount / 1e6).toFixed(2)} M`;
    if (amount >= 1e3) return `${sym}${(amount / 1e3).toFixed(1)} K`;
  }
  return fmtCurrency(amount, currency);
}

/** Return just the currency symbol. */
export function fmtCurrencySymbol(currency = 'INR'): string {
  const locale = CURRENCY_LOCALE[currency] ?? 'en-US';
  return (0).toLocaleString(locale, { style: 'currency', currency, maximumFractionDigits: 0 })
    .replace(/[\d,. ]/g, '').trim();
}

/** Format a phone number for display. Handles Indian +91 mobile and generic international numbers. */
export function fmtPhone(phone: string | null | undefined): string {
  if (!phone) return '—';
  const raw = phone.trim();
  // Indian mobile: +91XXXXXXXXXX → +91 XXXXX XXXXX
  const indMobile = raw.match(/^\+91(\d{5})(\d{5})$/);
  if (indMobile) return `+91 ${indMobile[1]} ${indMobile[2]}`;
  // 10-digit local → XXXXX XXXXX
  const local10 = raw.match(/^(\d{5})(\d{5})$/);
  if (local10) return `${local10[1]} ${local10[2]}`;
  // International with country code (e.g. +1XXXXXXXXXX) — insert space after code
  const intl = raw.match(/^(\+\d{1,3})(\d{4,})$/);
  if (intl) {
    const digits = intl[2];
    const mid = Math.ceil(digits.length / 2);
    return `${intl[1]} ${digits.slice(0, mid)} ${digits.slice(mid)}`;
  }
  return raw;
}

/** Format a date string/Date for consistent display across the app. */
export function fmtDate(
  iso: string | Date | null | undefined,
  opts: Intl.DateTimeFormatOptions = { day: '2-digit', month: 'short', year: 'numeric' },
): string {
  if (!iso) return '—';
  try {
    return new Date(iso).toLocaleDateString('en-GB', opts);
  } catch {
    return '—';
  }
}
