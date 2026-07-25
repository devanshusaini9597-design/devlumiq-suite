import { test, expect } from '@playwright/test';
import { createHmac } from 'crypto';

/**
 * Live ATS↔HRMS bridge checks + SSO HMAC shape.
 * Skipped unless E2E_HRMS_URL is set so default CI stays green.
 */
const hrmsUrl = (process.env.E2E_HRMS_URL || '').replace(/\/$/, '');
const syncSecret = process.env.E2E_SYNC_SECRET || process.env.HRMS_SYNC_SECRET || '';
const ssoSecret = process.env.SSO_SHARED_SECRET || '';

test.describe('Enterprise bridges (secrets-gated)', () => {
  test('HRMS health reachable when configured', async ({ request }) => {
    test.skip(!hrmsUrl, 'Set E2E_HRMS_URL to run live bridge smoke');
    const res = await request.get(`${hrmsUrl}/api/health`);
    expect(res.ok()).toBeTruthy();
  });

  test('bridge secrets present when live HRMS enabled', async () => {
    test.skip(!hrmsUrl, 'Set E2E_HRMS_URL to assert bridge secrets');
    expect(syncSecret.length).toBeGreaterThan(8);
    expect(ssoSecret.length).toBeGreaterThan(8);
  });

  test('HRMS sync endpoint rejects missing secret', async ({ request }) => {
    test.skip(!hrmsUrl, 'Set E2E_HRMS_URL to probe sync auth');
    const res = await request.post(`${hrmsUrl}/api/hrms/sync/employee`, {
      data: { email: 'e2e@example.com', name: 'E2E' },
      headers: { 'Content-Type': 'application/json' },
    });
    // Must not create employees without sync secret
    expect([401, 403, 400]).toContain(res.status());
  });

  test('SSO HMAC signature shape is stable', async () => {
    // Always runs — pure crypto contract used by cross-app SSO
    const payload = JSON.stringify({ email: 'a@b.c', exp: Date.now() + 60_000 });
    const secret = ssoSecret || 'test-sso-shared-secret-for-shape';
    const sig = createHmac('sha256', secret).update(payload).digest('hex');
    expect(sig).toMatch(/^[a-f0-9]{64}$/);
  });
});
