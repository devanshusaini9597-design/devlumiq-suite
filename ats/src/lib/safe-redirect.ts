/**
 * Safe internal redirect helpers — blocks open redirects like //evil.com
 * and absolute https://evil.com URLs that browsers treat as host switches.
 */
export function isSafeInternalPath(path: string | null | undefined): boolean {
  if (!path || typeof path !== 'string') return false;
  const p = path.trim();
  if (!p.startsWith('/')) return false;
  if (p.startsWith('//')) return false;
  if (p.includes('://')) return false;
  if (p.includes('\\')) return false;
  // Disallow control chars / CRLF injection into Location headers
  if (/[\r\n\0]/.test(p)) return false;
  return true;
}

/** Returns path if safe, otherwise fallback. */
export function safeInternalPath(
  path: string | null | undefined,
  fallback = '/dashboard',
): string {
  return isSafeInternalPath(path) ? (path as string).trim() : fallback;
}
