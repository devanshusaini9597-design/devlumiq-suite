import { describe, it, expect, afterEach, vi } from 'vitest';
import { encrypt, decrypt } from '@/lib/encryption';

describe('HRMS AES-256-GCM', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('round-trips BYOK secrets with ENCRYPTION_KEY', () => {
    vi.stubEnv('ENCRYPTION_KEY', 'cd'.repeat(32));
    const token = encrypt('stripe-secret');
    expect(token).not.toContain('stripe-secret');
    expect(decrypt(token)).toBe('stripe-secret');
  });

  it('round-trips with SESSION_SECRET when ENCRYPTION_KEY is missing', () => {
    vi.stubEnv('ENCRYPTION_KEY', '');
    vi.stubEnv('SESSION_SECRET', 'b'.repeat(48));
    expect(decrypt(encrypt('smtp-password'))).toBe('smtp-password');
  });
});
