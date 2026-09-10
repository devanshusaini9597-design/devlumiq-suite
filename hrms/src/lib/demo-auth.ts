/**
 * Demo-role logins are opt-in on production. Local `next dev` stays enabled
 * unless ALLOW_DEMO_LOGIN is explicitly false.
 */
export function demoAuthEnabled(): boolean {
  const raw = (process.env.ALLOW_DEMO_LOGIN ?? '').trim().replace(/^["']|["']$/g, '').toLowerCase();
  if (raw === 'true' || raw === '1' || raw === 'yes') return true;
  if (raw === 'false' || raw === '0' || raw === 'no') return false;
  return process.env.NODE_ENV !== 'production';
}
