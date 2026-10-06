/** Production defaults — buyers replace via env vars on their domain */
export const PRODUCTION_URLS = {
  landing: 'https://workflow.mk',
  ats: 'https://ats.workflow.mk',
  hrms: 'https://hr.workflow.mk',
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

function hostnameOf(url: string | undefined): string {
  const v = sanitizeEnvValue(url);
  if (!v) return '';
  try {
    return new URL(v.includes('://') ? v : `https://${v}`).hostname.toLowerCase();
  } catch {
    return '';
  }
}

export function isAllowedPublicHost(host: string): boolean {
  const h = host.split(':')[0].toLowerCase().replace(/\.$/, '');
  if (!h || isLocalhostUrl(h)) return false;
  const allowed = new Set<string>();
  for (const raw of [
    PRODUCTION_URLS.landing,
    PRODUCTION_URLS.ats,
    PRODUCTION_URLS.hrms,
    process.env.NEXT_PUBLIC_LANDING_URL,
    process.env.LANDING_URL,
    process.env.NEXT_PUBLIC_ATS_URL,
    process.env.NEXT_PUBLIC_HRMS_URL,
    process.env.NEXT_PUBLIC_APP_URL,
  ]) {
    const name = hostnameOf(raw);
    if (name) allowed.add(name);
  }
  const cookie = (process.env.SESSION_COOKIE_DOMAIN || '').replace(/^\./, '').toLowerCase();
  if (cookie && (h === cookie || h.endsWith(`.${cookie}`))) return true;
  return allowed.has(h);
}

export function getLandingUrl(requestOrigin?: string): string {
  return resolvePublicUrl(
    process.env.NEXT_PUBLIC_LANDING_URL || process.env.LANDING_URL,
    PRODUCTION_URLS.landing,
    requestOrigin && !isLocalhostUrl(requestOrigin) ? requestOrigin : undefined,
  );
}

/**
 * Browser redirect origin. Apache ProxyPass uses Host localhost — never emit that.
 */
export function publicRedirectOrigin(
  requestUrl: string,
  header: (name: string) => string | null,
  fallback: string = PRODUCTION_URLS.ats,
): string {
  const xfHost = header('x-forwarded-host')?.split(',')[0]?.trim() || '';
  const host = header('host')?.split(',')[0]?.trim() || '';
  const loopback =
    isLocalhostUrl(host) || isLocalhostUrl(xfHost) || isLocalhostUrl(requestUrl);
  const publicHost =
    (xfHost && !isLocalhostUrl(xfHost) && isAllowedPublicHost(xfHost) && xfHost) ||
    (host && !isLocalhostUrl(host) && isAllowedPublicHost(host) && host) ||
    '';
  if (publicHost) return `https://${publicHost}`.replace(/\/$/, '');
  const env = sanitizeEnvValue(process.env.NEXT_PUBLIC_APP_URL || process.env.NEXT_PUBLIC_ATS_URL);
  if (env && !isLocalhostUrl(env)) return env.replace(/\/$/, '');
  if (loopback) return fallback.replace(/\/$/, '');
  if (process.env.NODE_ENV !== 'production') {
    try {
      const origin = new URL(requestUrl).origin;
      if (isLocalhostUrl(origin)) return origin.replace(/\/$/, '');
    } catch {
      if (host && isLocalhostUrl(host)) return `http://${host}`;
    }
  }
  return fallback.replace(/\/$/, '');
}

export function getAtsUrl(requestOrigin?: string): string {
  return resolvePublicUrl(process.env.NEXT_PUBLIC_APP_URL || process.env.NEXT_PUBLIC_ATS_URL, PRODUCTION_URLS.ats, requestOrigin);
}

export function getHrmsUrl(requestOrigin?: string): string {
  return resolvePublicUrl(process.env.NEXT_PUBLIC_HRMS_URL, PRODUCTION_URLS.hrms, requestOrigin);
}

export function clientPublicUrl(envValue: string | undefined, fallback: string): string {
  const trimmed = sanitizeEnvValue(envValue);
  const browserHost = typeof window !== 'undefined' ? window.location.hostname : '';
  const onPublicHost = Boolean(browserHost && !isLocalhostUrl(browserHost));
  if (trimmed && !isLocalhostUrl(trimmed)) return trimmed.replace(/\/$/, '');
  if (process.env.NODE_ENV === 'production' || onPublicHost) {
    return fallback.replace(/\/$/, '');
  }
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
