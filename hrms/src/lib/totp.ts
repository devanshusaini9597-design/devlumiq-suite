/**
 * RFC 6238 TOTP + backup codes (mirrors ATS implementation).
 */
import { createHmac, randomBytes, timingSafeEqual, scryptSync } from 'crypto';
import { PRODUCT_NAME } from '@/lib/product';

const BASE32_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

export function generateTotpSecret(bytes = 20): string {
  const buf = randomBytes(bytes);
  let bits = '';
  for (const b of buf) bits += b.toString(2).padStart(8, '0');
  let out = '';
  for (let i = 0; i < bits.length; i += 5) {
    const chunk = bits.slice(i, i + 5).padEnd(5, '0');
    out += BASE32_ALPHABET[parseInt(chunk, 2)];
  }
  return out;
}

function base32Decode(input: string): Buffer {
  const cleaned = input.replace(/=+$/, '').toUpperCase().replace(/[^A-Z2-7]/g, '');
  let bits = '';
  for (const c of cleaned) {
    const val = BASE32_ALPHABET.indexOf(c);
    if (val < 0) continue;
    bits += val.toString(2).padStart(5, '0');
  }
  const bytes: number[] = [];
  for (let i = 0; i + 8 <= bits.length; i += 8) {
    bytes.push(parseInt(bits.slice(i, i + 8), 2));
  }
  return Buffer.from(bytes);
}

function hotp(secret: Buffer, counter: number, digits = 6): string {
  const buf = Buffer.alloc(8);
  buf.writeBigUInt64BE(BigInt(counter));
  const hmac = createHmac('sha1', secret).update(buf).digest();
  const offset = hmac[hmac.length - 1] & 0x0f;
  const code =
    ((hmac[offset] & 0x7f) << 24) |
    ((hmac[offset + 1] & 0xff) << 16) |
    ((hmac[offset + 2] & 0xff) << 8) |
    (hmac[offset + 3] & 0xff);
  return (code % 10 ** digits).toString().padStart(digits, '0');
}

export function generateTotp(secretBase32: string, timeStep = 30, digits = 6): string {
  const secret = base32Decode(secretBase32);
  const counter = Math.floor(Date.now() / 1000 / timeStep);
  return hotp(secret, counter, digits);
}

export function verifyTotp(
  token: string,
  secretBase32: string,
  window = 1,
  timeStep = 30,
): boolean {
  const cleaned = (token || '').replace(/\s/g, '');
  if (!/^\d{6}$/.test(cleaned)) return false;
  const secret = base32Decode(secretBase32);
  const counter = Math.floor(Date.now() / 1000 / timeStep);
  for (let w = -window; w <= window; w++) {
    const expected = hotp(secret, counter + w);
    const a = Buffer.from(expected);
    const b = Buffer.from(cleaned);
    if (a.length === b.length && timingSafeEqual(a, b)) return true;
  }
  return false;
}

export function buildOtpAuthUri(
  secret: string,
  accountName: string,
  issuer = PRODUCT_NAME,
): string {
  const label = encodeURIComponent(`${issuer}:${accountName}`);
  const params = new URLSearchParams({
    secret,
    issuer,
    algorithm: 'SHA1',
    digits: '6',
    period: '30',
  });
  return `otpauth://totp/${label}?${params.toString()}`;
}

export function generateBackupCodes(count = 10): string[] {
  const codes: string[] = [];
  for (let i = 0; i < count; i++) {
    codes.push(randomBytes(4).toString('hex').toUpperCase());
  }
  return codes;
}

export function hashBackupCode(code: string, salt?: string): string {
  const s = salt || process.env.JWT_SECRET;
  if (!s) {
    throw new Error('JWT_SECRET must be set to hash MFA backup codes (refusing hardcoded fallback)');
  }
  return scryptSync(code.toUpperCase().replace(/\s/g, ''), s, 32).toString('hex');
}

export function verifyBackupCode(code: string, hashedCodes: string[]): boolean {
  const candidate = hashBackupCode(code);
  return hashedCodes.some((h) => {
    try {
      const a = Buffer.from(h, 'hex');
      const b = Buffer.from(candidate, 'hex');
      return a.length === b.length && timingSafeEqual(a, b);
    } catch {
      return false;
    }
  });
}
