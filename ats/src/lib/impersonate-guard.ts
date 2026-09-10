/**
 * Impersonation magic links must only be redeemed by a platform/ATS SUPER_ADMIN.
 * A leaked token + any tenant session is not enough.
 */
import { cookies } from 'next/headers';
import jwt from 'jsonwebtoken';

export async function requireImpersonationOperator(): Promise<
  { ok: true; actorId: string } | { ok: false }
> {
  const cookieStore = await cookies();

  const platform = cookieStore.get('platform_session')?.value;
  if (platform) {
    const secret = process.env.PLATFORM_SESSION_SECRET || process.env.JWT_SECRET;
    if (secret) {
      try {
        const p = jwt.verify(platform, secret) as {
          role?: string;
          platformUserId?: string;
          userId?: string;
          atsUserId?: string;
        };
        if (p.role === 'SUPER_ADMIN') {
          return {
            ok: true,
            actorId: p.platformUserId || p.userId || p.atsUserId || 'platform-super-admin',
          };
        }
      } catch {
        /* fall through */
      }
    }
  }

  const ats = cookieStore.get('ats_session')?.value;
  if (ats) {
    const secret = process.env.JWT_SECRET;
    if (secret) {
      try {
        const p = jwt.verify(ats, secret) as { role?: string; userId?: string };
        if (p.role === 'SUPER_ADMIN' && p.userId) {
          return { ok: true, actorId: p.userId };
        }
      } catch {
        /* fall through */
      }
    }
  }

  return { ok: false };
}
