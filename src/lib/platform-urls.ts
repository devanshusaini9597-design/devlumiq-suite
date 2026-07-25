/** Production defaults — buyers replace via env vars on their domain */
export const PRODUCTION_URLS = {
  landing: 'https://devlumiq-suite.vercel.app',
  ats: 'https://devlumiq-ats-suite.vercel.app',
  hrms: 'https://devlumiq-hrms-suite.vercel.app',
} as const;

export function isLocalhostUrl(url: string): boolean {
  return /localhost|127\.0\.0\.1|\[::1\]|0\.0\.0\.0/i.test(url);
}

/** Strip quotes, CRLF, and whitespace from Vercel/Windows env values */
export function sanitizeEnvValue(value: string | undefined): string | undefined {
  if (!value) return undefined;
  const trimmed = value.trim().replace(/^["']|["']$/g, '').replace(/\r/g, '');
  return trimmed || undefined;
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
