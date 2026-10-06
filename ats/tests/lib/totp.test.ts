import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import {
  generateTotpSecret,
  generateTotp,
  verifyTotp,
  generateBackupCodes,
  hashBackupCode,
  verifyBackupCode,
  buildOtpAuthUri,
} from '@/lib/totp';

describe('TOTP', () => {
  beforeEach(() => {
    vi.stubEnv('JWT_SECRET', 'test-backup-salt');
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('generates a base32 secret', () => {
    const secret = generateTotpSecret();
    expect(secret.length).toBeGreaterThanOrEqual(16);
    expect(secret).toMatch(/^[A-Z2-7]+$/);
  });

  it('verifies a freshly generated TOTP code', () => {
    const secret = generateTotpSecret();
    const code = generateTotp(secret);
    expect(verifyTotp(code, secret)).toBe(true);
  });

  it('rejects an invalid TOTP code', () => {
    const secret = generateTotpSecret();
    expect(verifyTotp('000000', secret)).toBe(false);
    expect(verifyTotp('abcdef', secret)).toBe(false);
  });

  it('builds an otpauth URI', () => {
    const uri = buildOtpAuthUri('ABCDE', 'user@example.com', 'DevLumiq');
    expect(uri).toContain('otpauth://totp/');
    expect(uri).toContain('secret=ABCDE');
    expect(uri).toContain('issuer=DevLumiq');
  });

  it('hashes and verifies backup codes', { timeout: 20_000 }, () => {
    const codes = generateBackupCodes(3);
    expect(codes).toHaveLength(3);
    const hashed = codes.map((c) => hashBackupCode(c));
    expect(verifyBackupCode(codes[0], hashed)).toBe(true);
    expect(verifyBackupCode('NOTAREALCODE', hashed)).toBe(false);
  });
});
