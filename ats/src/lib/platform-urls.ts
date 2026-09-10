/** Production defaults — buyers replace via env vars on their domain */
export const PRODUCTION_URLS = {
  landing: 'https://devlumiq-suite.vercel.app',
  ats: 'https://devlumiq-ats-suite.vercel.app',
  hrms: 'https://devlumiq-hrms-suite.vercel.app',
} as const;

export function isLocalhostUrl(url: string): boolean {
  return /localhost|127\.0\.0\.1|\[::1\]|0\.0\.0\.0/i.test(url);
}

export function sanitizeEnvValue(value: string | undefined): string | undefined {
  if (!value) return undefined;
  const trimmed = value
    .replace(/^\uFEFF/, '')
    // Real control chars (CR/LF often pasted into Vercel env values)
    .replace(/[\r\n\u0000-\u001F\u007F]+/g, '')
    // Literal escaped CRLF sometimes pasted into Vercel env UIs / PowerShell
    .replace(/\\r\\n/gi, '')
    .replace(/\\n/gi, '')
    .replace(/\\r/gi, '')
    .trim()
    .replace(/^["']|["']$/g, '')
    .trim();
  return trimmed || undefined;
}

/** Safe absolute http(s) URL — strips CR/LF and rejects invalid values. */
export function cleanHttpUrl(value: string | undefined, fallback?: string): string {
  const raw = sanitizeEnvValue(value) || sanitizeEnvValue(fallback) || '';
  if (!raw) return '';
  try {
    const u = new URL(raw);
    if (u.protocol !== 'http:' && u.protocol !== 'https:') return '';
    return u.toString().replace(/\/$/, '');
  } catch {
    return '';
  }
}

export function resolvePublicUrl(
  envValue: string | undefined,
  productionFallback: string,
  requestOrigin?: string,
): string {
  const trimmed = sanitizeEnvValue(envValue);
  if (trimmed && !isLocalhostUrl(trimmed)) {
    return trimmed.replace(/\/$/, '');
  }

  if (process.env.VERCEL === '1' || process.env.NODE_ENV === 'production') {
    return productionFallback.replace(/\/$/, '');
  }

  if (requestOrigin && !isLocalhostUrl(requestOrigin)) {
    return requestOrigin.replace(/\/$/, '');
  }

  return (trimmed || productionFallback).replace(/\/$/, '');
}

export function getLandingUrl(requestOrigin?: string): string {
  return resolvePublicUrl(
    process.env.NEXT_PUBLIC_LANDING_URL || process.env.LANDING_URL,
    PRODUCTION_URLS.landing,
    requestOrigin,
  );
}

export function getAtsUrl(requestOrigin?: string): string {
  return resolvePublicUrl(process.env.NEXT_PUBLIC_APP_URL || process.env.NEXT_PUBLIC_ATS_URL, PRODUCTION_URLS.ats, requestOrigin);
}

export function getHrmsUrl(requestOrigin?: string): string {
  return resolvePublicUrl(process.env.NEXT_PUBLIC_HRMS_URL, PRODUCTION_URLS.hrms, requestOrigin);
}

export function clientPublicUrl(envValue: string | undefined, fallback: string): string {
  const trimmed = sanitizeEnvValue(envValue);
  if (trimmed && !isLocalhostUrl(trimmed)) return trimmed.replace(/\/$/, '');
  if (process.env.NODE_ENV === 'production') return fallback.replace(/\/$/, '');
  return (trimmed || fallback).replace(/\/$/, '');
}

export function clientLandingUrl(): string {
  return clientPublicUrl(
    process.env.NEXT_PUBLIC_LANDING_URL || process.env.LANDING_URL,
    PRODUCTION_URLS.landing,
  );
}

/** Suite workspace portal on the landing app */
export function clientPortalUrl(path = '/portal'): string {
  const base = clientLandingUrl();
  const p = path.startsWith('/') ? path : `/${path}`;
  return `${base}${p}`;
}

/** Canonical suite signup — landing /register provisions ATS + HRMS together */
export function getBundleRegisterUrl(requestOrigin?: string): string {
  return `${getLandingUrl(requestOrigin)}/register`;
}

export function clientBundleRegisterUrl(): string {
  return `${clientLandingUrl()}/register`;
}
