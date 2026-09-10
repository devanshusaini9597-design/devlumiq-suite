/**
 * Content-Security-Policy helpers (Edge-safe).
 *
 * Static / prerendered Next.js pages inject inline Flight/hydration scripts without
 * a matching per-request nonce. Nonce-only script-src blanks those pages in production.
 * Keep 'self' + 'unsafe-inline' for App Router scripts; still blocks third-party script origins.
 */

export function createCspNonce(): string {
  // Edge-safe — avoid Node Buffer (can crash middleware on some Vercel regions).
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  let binary = '';
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]!);
  return btoa(binary);
}

export function buildContentSecurityPolicy(
  _nonce?: string,
  opts?: { frameAncestors?: string },
): string {
  const frameAncestors = opts?.frameAncestors ?? "'self'";
  return [
    "default-src 'self'",
    "script-src 'self' 'unsafe-inline'",
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob: https:",
    "font-src 'self' data:",
    "connect-src 'self' https:",
    `frame-ancestors ${frameAncestors}`,
    "base-uri 'self'",
    "form-action 'self'",
  ].join('; ');
}
