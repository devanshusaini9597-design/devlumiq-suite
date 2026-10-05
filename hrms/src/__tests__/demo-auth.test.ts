import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { demoAuthEnabled } from '@/lib/demo-auth';

describe('demoAuthEnabled', () => {
  beforeEach(() => vi.unstubAllEnvs());
  afterEach(() => vi.unstubAllEnvs());

  it('is disabled in production when unset', () => {
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('ALLOW_DEMO_LOGIN', '');
    expect(demoAuthEnabled()).toBe(false);
  });

  it('stays disabled in production even if ALLOW_DEMO_LOGIN is true', () => {
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('ALLOW_DEMO_LOGIN', 'true');
    expect(demoAuthEnabled()).toBe(false);
  });
});
