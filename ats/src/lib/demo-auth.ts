/**
 * Demo-role logins are local-dev only. Production SaaS never exposes them,
 * even if ALLOW_DEMO_LOGIN is accidentally left true.
 */
export function demoAuthEnabled(): boolean {
  if (process.env.NODE_ENV === 'production') return false;
  const raw = (process.env.ALLOW_DEMO_LOGIN ?? '').trim().replace(/^["']|["']$/g, '').toLowerCase();
  if (raw === 'false' || raw === '0' || raw === 'no') return false;
  return true;
}
