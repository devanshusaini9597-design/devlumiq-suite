/** Production defaults — buyers replace via env vars on their domain */
export const PRODUCTION_URLS = {
  landing: 'https://workflow.mk',
  ats: 'https://ats.workflow.mk',
  hrms: 'https://hr.workflow.mk',
} as const;

export function isLocalhostUrl(url: string): boolean {
  return /localhost|127\.0\.0\.1|\[::1\]|0\.0\.0\.0/i.test(url);
}

/** Strip quotes, CRLF, and whitespace from Vercel/Windows env values */
export function sanitizeEnvValue(value: string | undefined): string | undefined {
  if (!value) return undefined;
  const trimmed = value
    .replace(/^\uFEFF/, '')
    // Real control chars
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

/** Resolve a public app URL — never returns localhost in production/Vercel */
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
  return resolvePublicUrl(
    process.env.ATS_INTERNAL_URL || process.env.NEXT_PUBLIC_ATS_URL,
    PRODUCTION_URLS.ats,
    requestOrigin,
  );
}

export function getHrmsUrl(requestOrigin?: string): string {
  return resolvePublicUrl(
    process.env.HRMS_INTERNAL_URL || process.env.NEXT_PUBLIC_HRMS_URL,
    PRODUCTION_URLS.hrms,
    requestOrigin,
  );
}

/** Client-side: never use localhost URLs in production builds */
export function clientPublicUrl(envValue: string | undefined, fallback: string): string {
  const trimmed = sanitizeEnvValue(envValue);
  if (trimmed && !isLocalhostUrl(trimmed)) return trimmed.replace(/\/$/, '');
  if (process.env.NODE_ENV === 'production') return fallback.replace(/\/$/, '');
  return (trimmed || fallback).replace(/\/$/, '');
}

export function clientLandingUrl(): string {
  return clientPublicUrl(process.env.NEXT_PUBLIC_LANDING_URL, PRODUCTION_URLS.landing);
}

export function clientAtsUrl(): string {
  return clientPublicUrl(process.env.NEXT_PUBLIC_ATS_URL, PRODUCTION_URLS.ats);
}

export function clientHrmsUrl(): string {
  return clientPublicUrl(process.env.NEXT_PUBLIC_HRMS_URL, PRODUCTION_URLS.hrms);
}

/**
 * Origin for absolute redirects. Never use request.url behind Apache
 * (that is http://localhost:3000 even when the public host is workflow.mk).
 */
export function publicRedirectOrigin(
  requestUrl: string,
  header: (name: string) => string | null,
): string {
  const fromEnv = getLandingUrl();
  if (fromEnv && !isLocalhostUrl(fromEnv)) return fromEnv;

  const xfHost = header('x-forwarded-host')?.split(',')[0]?.trim();
  const xfProto = header('x-forwarded-proto')?.split(',')[0]?.trim() || 'https';
  if (xfHost && !isLocalhostUrl(xfHost)) {
    return `${xfProto === 'http' ? 'https' : xfProto}://${xfHost}`.replace(/\/$/, '');
  }

  const host = header('host');
  if (host && !isLocalhostUrl(host)) {
    return `https://${host}`.replace(/\/$/, '');
  }

  try {
    const origin = new URL(requestUrl).origin;
    if (!isLocalhostUrl(origin)) return origin.replace(/\/$/, '');
  } catch {
    /* ignore */
  }

  return PRODUCTION_URLS.landing;
}
