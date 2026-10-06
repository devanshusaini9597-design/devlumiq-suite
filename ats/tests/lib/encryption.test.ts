import { describe, it, expect, afterEach, vi } from 'vitest';
import { encrypt, decrypt, maskKey } from '@/lib/encryption';

describe('ATS AES-256-GCM', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('round-trips with ENCRYPTION_KEY', () => {
    vi.stubEnv('ENCRYPTION_KEY', 'ab'.repeat(32));
    const token = encrypt('byok-api-key');
    expect(token).not.toContain('byok-api-key');
    expect(decrypt(token)).toBe('byok-api-key');
  });

  it('round-trips with JWT_SECRET when ENCRYPTION_KEY is missing', () => {
    vi.stubEnv('ENCRYPTION_KEY', '');
    vi.stubEnv('JWT_SECRET', 'a'.repeat(48));
    expect(decrypt(encrypt('payroll-secret'))).toBe('payroll-secret');
  });

  it('masks keys', () => {
    expect(maskKey('abcdefghijklmnop')).toBe('abcd...mnop');
  });
});
