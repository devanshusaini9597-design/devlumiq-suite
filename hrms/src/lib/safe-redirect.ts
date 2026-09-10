/**
 * Safe internal redirect helpers — blocks open redirects like //evil.com.
 */
export function isSafeInternalPath(path: string | null | undefined): boolean {
  if (!path || typeof path !== 'string') return false;
  const p = path.trim();
  if (!p.startsWith('/')) return false;
  if (p.startsWith('//')) return false;
  if (p.includes('://')) return false;
  if (p.includes('\\')) return false;
  if (/[\r\n\0]/.test(p)) return false;
  return true;
}

export function safeInternalPath(
  path: string | null | undefined,
  fallback = '/hrms/dashboard',
): string {
  return isSafeInternalPath(path) ? (path as string).trim() : fallback;
}
