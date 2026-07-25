import { describe, it, expect, afterEach } from 'vitest';
import { allowIntegrationStubs } from '@/lib/integration-stubs';

describe('allowIntegrationStubs', () => {
  const prevEnv = process.env.NODE_ENV;
  const prevFlag = process.env.ALLOW_INTEGRATION_STUBS;

  afterEach(() => {
    process.env.NODE_ENV = prevEnv;
    if (prevFlag === undefined) delete process.env.ALLOW_INTEGRATION_STUBS;
    else process.env.ALLOW_INTEGRATION_STUBS = prevFlag;
  });

  it('allows stubs in development', () => {
    process.env.NODE_ENV = 'development';
    delete process.env.ALLOW_INTEGRATION_STUBS;
    expect(allowIntegrationStubs()).toBe(true);
  });

  it('fails closed in production without flag', () => {
    process.env.NODE_ENV = 'production';
    delete process.env.ALLOW_INTEGRATION_STUBS;
    expect(allowIntegrationStubs()).toBe(false);
  });

  it('allows stubs in production when ALLOW_INTEGRATION_STUBS=true', () => {
    process.env.NODE_ENV = 'production';
    process.env.ALLOW_INTEGRATION_STUBS = 'true';
    expect(allowIntegrationStubs()).toBe(true);
  });
});
