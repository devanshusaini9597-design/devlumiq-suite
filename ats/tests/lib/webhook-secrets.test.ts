import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import {
  requireWebhookSecretOrDev,
  verifyOptionalWebhookSecret,
  isProductionEnv,
} from '@/lib/webhook-secrets';

describe('webhook-secrets', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  describe('requireWebhookSecretOrDev', () => {
    it('fails closed in production when secret unset', () => {
      vi.stubEnv('NODE_ENV', 'production');
      vi.stubEnv('CHECKR_WEBHOOK_SECRET', '');
      const result = requireWebhookSecretOrDev('CHECKR_WEBHOOK_SECRET');
      expect(result.ok).toBe(false);
      if (!result.ok) {
        expect(result.status).toBe(503);
      }
    });

    it('fails open in development when secret unset', () => {
      vi.stubEnv('NODE_ENV', 'development');
      vi.stubEnv('CHECKR_WEBHOOK_SECRET', '');
      const result = requireWebhookSecretOrDev('CHECKR_WEBHOOK_SECRET');
      expect(result.ok).toBe(true);
      if (result.ok) {
        expect(result.secret).toBeNull();
      }
    });

    it('returns secret when configured', () => {
      vi.stubEnv('NODE_ENV', 'production');
      vi.stubEnv('CHECKR_WEBHOOK_SECRET', 'abc123');
      const result = requireWebhookSecretOrDev('CHECKR_WEBHOOK_SECRET');
      expect(result.ok).toBe(true);
      if (result.ok) {
        expect(result.secret).toBe('abc123');
      }
    });
  });

  describe('verifyOptionalWebhookSecret', () => {
    it('rejects missing secret in production', () => {
      vi.stubEnv('NODE_ENV', 'production');
      delete process.env.MY_HOOK_SECRET;
      const req = new Request('http://localhost/hook');
      const result = verifyOptionalWebhookSecret(req, 'MY_HOOK_SECRET', ['X-Secret']);
      expect(result.ok).toBe(false);
      expect(result.reason).toBe('missing_secret');
    });

    it('accepts matching header when secret set', () => {
      vi.stubEnv('NODE_ENV', 'production');
      vi.stubEnv('MY_HOOK_SECRET', 'sekrit');
      const req = new Request('http://localhost/hook', {
        headers: { 'X-Secret': 'sekrit' },
      });
      const result = verifyOptionalWebhookSecret(req, 'MY_HOOK_SECRET', ['X-Secret']);
      expect(result.ok).toBe(true);
    });

    it('rejects wrong header', () => {
      vi.stubEnv('NODE_ENV', 'production');
      vi.stubEnv('MY_HOOK_SECRET', 'sekrit');
      const req = new Request('http://localhost/hook', {
        headers: { 'X-Secret': 'wrong' },
      });
      const result = verifyOptionalWebhookSecret(req, 'MY_HOOK_SECRET', ['X-Secret']);
      expect(result.ok).toBe(false);
      expect(result.reason).toBe('invalid_secret');
    });
  });

  describe('isProductionEnv', () => {
    it('reflects NODE_ENV', () => {
      vi.stubEnv('NODE_ENV', 'production');
      expect(isProductionEnv()).toBe(true);
      vi.stubEnv('NODE_ENV', 'development');
      expect(isProductionEnv()).toBe(false);
    });
  });
});
