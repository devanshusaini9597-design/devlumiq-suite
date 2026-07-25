import { test, expect } from '@playwright/test';

test.describe('ATS smoke', () => {
  test('health endpoint is ok', async ({ request }) => {
    const res = await request.get('/api/health');
    expect(res.ok()).toBeTruthy();
    const body = await res.json().catch(() => ({}));
    expect(body).toBeTruthy();
  });

  test('login page loads', async ({ page }) => {
    const res = await page.goto('/login');
    expect(res?.ok() || res?.status() === 200 || res?.status() === 304).toBeTruthy();
    await expect(page.locator('body')).toBeVisible();
  });
});
