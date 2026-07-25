import { createHmac, timingSafeEqual } from 'crypto';

export const MFA_PENDING_COOKIE = 'hrms_mfa_pending';

function getMfaSecret(): string {
  const secret = process.env.SESSION_SECRET || process.env.JWT_SECRET;
  if (!secret) {
    throw new Error('SESSION_SECRET (or JWT_SECRET) must be set for MFA');
  }
  return secret;
}

/** Sign a short-lived MFA pending challenge (HMAC, no jwt dependency). */
export function signMfaPending(
  userId: string,
  tokenVersion: number,
  purpose = 'mfa',
  ttlSec = 300,
): string {
  const exp = Math.floor(Date.now() / 1000) + ttlSec;
  const data = `${userId}|${tokenVersion}|${purpose}|${exp}`;
  const sig = createHmac('sha256', getMfaSecret()).update(data).digest('hex').slice(0, 24);
  return encodeURIComponent(`${data}|${sig}`);
}

export function verifyMfaPending(
  cookieValue: string,
): { userId: string; tokenVersion: number; purpose: string } | null {
  try {
    const decoded = decodeURIComponent(cookieValue);
    const parts = decoded.split('|');
    if (parts.length !== 5) return null;
    const [userId, tvStr, purpose, expStr, sig] = parts;
    const data = `${userId}|${tvStr}|${purpose}|${expStr}`;
    const expected = createHmac('sha256', getMfaSecret()).update(data).digest('hex').slice(0, 24);
    const a = Buffer.from(sig);
    const b = Buffer.from(expected);
    if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
    if (Number(expStr) < Math.floor(Date.now() / 1000)) return null;
    return { userId, tokenVersion: Number(tvStr) || 0, purpose };
  } catch {
    return null;
  }
}
