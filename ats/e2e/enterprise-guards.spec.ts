import { test, expect } from '@playwright/test';

/**
 * Always-on enterprise smoke (no external secrets required).
 * Live HRMS hire/SSO checks remain in enterprise-bridges.spec.ts (secrets-gated).
 */
test.describe('Enterprise API guards', () => {
  test('recycle-bin requires auth', async ({ request }) => {
    const res = await request.get('/api/recycle-bin');
    expect([401, 403]).toContain(res.status());
  });

  test('billing usage requires auth', async ({ request }) => {
    const res = await request.get('/api/billing/usage');
    expect([401, 403]).toContain(res.status());
  });

  test('webhooks settings requires auth', async ({ request }) => {
    const res = await request.get('/api/webhooks');
    expect([401, 403]).toContain(res.status());
  });

  test('email suppressions requires auth', async ({ request }) => {
    const res = await request.get('/api/settings/email-suppressions');
    expect([401, 403]).toContain(res.status());
  });

  test('health reports db status', async ({ request }) => {
    const res = await request.get('/api/health');
    expect(res.ok()).toBeTruthy();
    const body = await res.json();
    expect(body.status === 'ok' || body.status === 'degraded').toBeTruthy();
    expect(body.db).toBeTruthy();
  });
});
