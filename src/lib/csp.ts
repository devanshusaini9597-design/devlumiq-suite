/**
 * Content-Security-Policy helpers (Edge-safe).
 *
 * IMPORTANT: Marketing pages are statically prerendered. Next.js injects inline
 * Flight/hydration <script> tags at build time. A per-request script nonce in CSP
 * does not match those tags, so browsers block them → blank black page +
 * "Connection closed" in the Next.js router chunk.
 *
 * Use 'self' + 'unsafe-inline' for scripts on this static landing app. Still blocks
 * third-party script origins. Prefer nonces only on fully dynamic apps where HTML
 * is rendered per request with matching nonce attributes.
 */

export function createCspNonce(): string {
  return Buffer.from(crypto.randomUUID()).toString('base64');
}

export function buildContentSecurityPolicy(_nonce?: string): string {
  return [
    "default-src 'self'",
    "script-src 'self' 'unsafe-inline'",
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "img-src 'self' data: blob: https:",
    "font-src 'self' data: https://fonts.gstatic.com",
    "connect-src 'self' https:",
    "frame-ancestors 'self'",
    "base-uri 'self'",
    "form-action 'self'",
  ].join('; ');
}
