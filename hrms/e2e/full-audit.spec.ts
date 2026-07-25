// =============================================================================
// WORKFLOW HRMS — Full Role E2E Audit
// Runs against the live production demo: https://devlumiq-hrms-suite.vercel.app
// Demo is READ-ONLY (DEMO_READONLY middleware blocks all mutations).
// =============================================================================
import { test, expect, type Page } from 'playwright/test';

// ─── Role definitions ────────────────────────────────────────────────────────

const DEMO_ROLES = [
  {
    roleKey: 'SUPER_ADMIN',
    btnTitle: 'Super Admin',       // matches HRMS_ROLES['SUPER_ADMIN'].name
    pages: [
      '/hrms/dashboard',
      '/hrms/employees',
      '/hrms/departments',
      '/hrms/designations',
      '/hrms/payroll',
      '/hrms/recruitment',
      '/hrms/recruitment/requisitions',
      '/hrms/recruitment/candidates',
      '/hrms/recruitment/interviews',
      '/hrms/settings',
      '/hrms/audit-logs',
      '/hrms/announcements',
      '/hrms/surveys',
      '/hrms/helpdesk',
      '/hrms/expenses',
      '/hrms/benefits',
      '/hrms/calendar',
      '/hrms/holidays',
      '/hrms/shifts',
      '/hrms/compensation',
    ],
  },
  {
    roleKey: 'HR_ADMIN',
    btnTitle: 'HR Administrator',
    pages: [
      '/hrms/dashboard',
      '/hrms/employees',
      '/hrms/departments',
      '/hrms/leave',
      '/hrms/attendance',
      '/hrms/payroll',
      '/hrms/recruitment',
      '/hrms/onboarding',
      '/hrms/training',
      '/hrms/assets',
      '/hrms/announcements',
      '/hrms/surveys',
      '/hrms/doc-templates',
      '/hrms/offboarding',
    ],
  },
  {
    roleKey: 'HR_MANAGER',
    btnTitle: 'HR Manager',
    pages: [
      '/hrms/dashboard',
      '/hrms/employees',
      '/hrms/leave',
      '/hrms/attendance',
      '/hrms/recruitment',
      '/hrms/performance',
      '/hrms/announcements',
      '/hrms/onboarding',
      '/hrms/training',
    ],
  },
  {
    roleKey: 'PAYROLL_ADMIN',
    btnTitle: 'Payroll Administrator',
    pages: [
      '/hrms/dashboard',
      '/hrms/payroll',
      '/hrms/payroll/process',
      '/hrms/payroll/structures',
      '/hrms/payroll/reports',
      '/hrms/tax',
      '/hrms/compensation',
      '/hrms/payslips',
    ],
  },
  {
    roleKey: 'MANAGER',
    btnTitle: 'Manager',
    pages: [
      '/hrms/dashboard',
      '/hrms/team-dashboard',
      '/hrms/employees',
      '/hrms/leave',
      '/hrms/attendance',
      '/hrms/timesheets',
      '/hrms/performance',
      '/hrms/expenses',
      '/hrms/calendar',
    ],
  },
  {
    roleKey: 'RECRUITER',
    btnTitle: 'Recruiter',
    pages: [
      '/hrms/dashboard',
      '/hrms/recruitment',
      '/hrms/recruitment/requisitions',
      '/hrms/recruitment/candidates',
      '/hrms/recruitment/interviews',
      '/hrms/jobs',
      '/hrms/employees',
      '/hrms/calendar',
      '/hrms/announcements',
      '/hrms/leave',
      '/hrms/payslips',
    ],
  },
  {
    roleKey: 'EMPLOYEE',
    btnTitle: 'Employee',
    pages: [
      '/hrms/dashboard',
      '/hrms/leave',
      '/hrms/attendance',
      '/hrms/timesheets',
      '/hrms/payslips',
      '/hrms/tax',
      '/hrms/performance',
      '/hrms/training',
      '/hrms/benefits',
      '/hrms/announcements',
      '/hrms/surveys',
      '/hrms/helpdesk',
      '/hrms/jobs',
    ],
  },
];

// ─── Helpers ─────────────────────────────────────────────────────────────────

async function loginAsDemo(page: Page, roleName: string) {
  await page.goto('/login');
  await page.waitForLoadState('domcontentloaded');
  // Demo buttons have title="Sign in as {HRMS_ROLES[role].name} — ..."
  const selector = 'button[title*="Sign in as ' + roleName + '"]';
  const btn = page.locator(selector);
  await btn.waitFor({ state: 'visible', timeout: 15000 });
  await btn.click();
  await page.waitForURL('**/hrms/dashboard', { timeout: 30000 });
  await page.waitForLoadState('domcontentloaded');
}

async function clearSession(page: Page) {
  await page.context().clearCookies();
}

// ─── SUITE 1: Role-by-role page audit ────────────────────────────────────────
// Login ONCE per role, then walk every page in steps — avoids re-login overhead.

for (const roleData of DEMO_ROLES) {
  test('Role audit: ' + roleData.roleKey, async ({ page }) => {
    // ── Step 1: Login ──────────────────────────────────────────────────────
    await test.step('login as ' + roleData.roleKey, async () => {
      await loginAsDemo(page, roleData.btnTitle);
      await expect(page).toHaveURL(/\/hrms\/dashboard/);
      // Wait for React hydration & API data — sidebar or main heading must appear
      await page.waitForSelector('nav, main, h1, h2', { timeout: 15000 });
      // Demo banner renders after API fetch; wait up to 12s for it
      const demoBanner = page.locator('text=/demo/i').first();
      await demoBanner.waitFor({ state: 'visible', timeout: 12000 });
    });

    // ── Step 2: Check every page ───────────────────────────────────────────
    for (const pagePath of roleData.pages) {
      await test.step('page: ' + pagePath, async () => {
        await page.goto(pagePath, { waitUntil: 'domcontentloaded' });
        // Must NOT be redirected to login
        expect(page.url()).not.toContain('/login');
        // Must NOT be a 404
        const body = (await page.textContent('body')) ?? '';
        expect(body.toLowerCase()).not.toMatch(/page not found|404 not found/);
        // Must have real content (not blank)
        expect(body.length).toBeGreaterThan(200);
      });
    }

    // ── Step 3: Cleanup ────────────────────────────────────────────────────
    await clearSession(page);
  });
}

// ─── SUITE 2: Middleware — unauthenticated blocked ────────────────────────────

test.describe('Middleware: unauthenticated access blocked', () => {
  const protectedRoutes = [
    '/hrms/dashboard',
    '/hrms/employees',
    '/hrms/payroll',
    '/hrms/expenses',
    '/hrms/benefits',
    '/hrms/announcements',
    '/hrms/surveys',
    '/hrms/helpdesk',
    '/hrms/calendar',
    '/hrms/shifts',
    '/hrms/holidays',
    '/hrms/recruitment',
    '/hrms/settings',
  ];

  for (const route of protectedRoutes) {
    test('redirects to /login: ' + route, async ({ page }) => {
      await page.context().clearCookies();
      await page.goto(route);
      await page.waitForLoadState('domcontentloaded');
      expect(page.url()).toContain('/login');
    });
  }
});

// ─── SUITE 3: Demo readonly — write operations blocked ────────────────────────

test.describe('Demo readonly: write operations return 403', () => {
  test.beforeEach(async ({ page }) => {
    await loginAsDemo(page, 'Super Admin');
  });

  test.afterEach(async ({ page }) => {
    await clearSession(page);
  });

  test('POST /api/hrms/employees → 403 DEMO_READONLY', async ({ page }) => {
    const resp = await page.request.post('/api/hrms/employees', {
      data: { firstName: 'Hack', lastName: 'Attempt', email: 'x@x.com' },
    });
    expect(resp.status()).toBe(403);
    const body = await resp.json();
    expect(body.code).toBe('DEMO_READONLY');
  });

  test('DELETE /api/hrms/employees/fake-id → 403 DEMO_READONLY', async ({ page }) => {
    const resp = await page.request.delete('/api/hrms/employees/fake-id-00000');
    expect(resp.status()).toBe(403);
    const body = await resp.json();
    expect(body.code).toBe('DEMO_READONLY');
  });

  test('PATCH /api/hrms/me → 403 DEMO_READONLY', async ({ page }) => {
    const resp = await page.request.patch('/api/hrms/me', {
      data: { name: 'Tampered' },
    });
    expect(resp.status()).toBe(403);
    const body = await resp.json();
    expect(body.code).toBe('DEMO_READONLY');
  });
});

// ─── SUITE 4: Public API — unauthenticated API calls blocked ─────────────────

test.describe('API auth: unauthenticated API calls return 401', () => {
  test.beforeEach(async ({ page }) => {
    await page.context().clearCookies();
  });

  const apiRoutes = [
    '/api/hrms/dashboard',
    '/api/hrms/employees',
    '/api/hrms/leave',
    '/api/hrms/payroll',
    '/api/hrms/recruitment/requisitions',
  ];

  for (const route of apiRoutes) {
    test('returns 401: GET ' + route, async ({ page }) => {
      const resp = await page.request.get(route);
      expect(resp.status()).toBe(401);
    });
  }
});
