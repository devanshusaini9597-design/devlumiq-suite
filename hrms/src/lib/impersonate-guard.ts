/**
 * Impersonation magic links must only be redeemed by a platform/HRMS SUPER_ADMIN.
 */
import { cookies } from 'next/headers';
import crypto from 'crypto';

function base64UrlToBuffer(input: string): Buffer {
  const pad = '='.repeat((4 - (input.length % 4)) % 4);
  return Buffer.from(input.replace(/-/g, '+').replace(/_/g, '/') + pad, 'base64');
}

function verifyHs256Jwt(token: string, secret: string): Record<string, unknown> | null {
  const JWT_RE = /^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/;
  if (!JWT_RE.test(token) || !secret) return null;
  try {
    const [headerB64, payloadB64, sigB64] = token.split('.');
    const expected = crypto.createHmac('sha256', secret).update(`${headerB64}.${payloadB64}`).digest();
    const actual = base64UrlToBuffer(sigB64);
    if (expected.length !== actual.length || !crypto.timingSafeEqual(expected, actual)) return null;
    const payload = JSON.parse(base64UrlToBuffer(payloadB64).toString('utf8')) as Record<string, unknown>;
    if (typeof payload.exp === 'number' && payload.exp < Date.now() / 1000) return null;
    return payload;
  } catch {
    return null;
  }
}

function parseSignedHrmsCookie(cookieValue: string): { userId: string; role: string } | null {
  const secret = process.env.SESSION_SECRET || process.env.JWT_SECRET;
  if (!secret || !cookieValue) return null;
  try {
    const decoded = decodeURIComponent(cookieValue);
    const parts = decoded.split('|');
    if (parts.length !== 3) return null;
    const [userId, role, signature] = parts;
    if (!userId || !role || !signature) return null;
    const expected = crypto.createHmac('sha256', secret).update(`${userId}|${role}`).digest('hex').slice(0, 16);
    const a = Buffer.from(signature);
    const b = Buffer.from(expected);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
    return { userId, role };
  } catch {
    return null;
  }
}

export async function requireImpersonationOperator(): Promise<
  { ok: true; actorId: string } | { ok: false }
> {
  const cookieStore = await cookies();

  const platform = cookieStore.get('platform_session')?.value;
  if (platform) {
    const secret = process.env.PLATFORM_SESSION_SECRET || process.env.JWT_SECRET;
    if (secret) {
      const p = verifyHs256Jwt(platform, secret);
      if (p?.role === 'SUPER_ADMIN') {
        const actorId =
          (typeof p.platformUserId === 'string' && p.platformUserId) ||
          (typeof p.userId === 'string' && p.userId) ||
          (typeof p.hrmsAuthUserId === 'string' && p.hrmsAuthUserId) ||
          'platform-super-admin';
        return { ok: true, actorId };
      }
    }
  }

  const hrms = cookieStore.get('hrms_session')?.value;
  if (hrms) {
    const parsed = parseSignedHrmsCookie(hrms);
    if (parsed?.role === 'SUPER_ADMIN') {
      return { ok: true, actorId: parsed.userId };
    }
  }

  return { ok: false };
}
