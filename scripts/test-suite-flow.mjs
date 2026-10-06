/**
 * Suite flow contracts: login repair, create-org, SMTP, ATS/HRMS handoff.
 * Run: node scripts/test-platform-login.mjs && node scripts/test-suite-flow.mjs
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel) => readFileSync(join(root, rel), 'utf8');

const sql = read('src/lib/platform-schema-sql.ts');
assert.match(sql, /PlatformAuditLog/);
assert.match(sql, /mustChangePassword/);
assert.match(sql, /lastLoginAt/);
assert.match(sql, /PlatformUser/);
assert.match(sql, /CREATE TABLE IF NOT EXISTS/);

const create = read('src/app/api/platform/super-admin/tenants/create/route.ts');
assert.match(create, /provisionUnifiedTenant/);
assert.match(create, /ensurePlatformSchema/);
assert.match(create, /allowOperatorEmail: false/);

const provision = read('src/lib/platform-provision.ts');
assert.match(provision, /ensurePlatformSchema/);
assert.match(provision, /\/api\/platform\/internal\/provision/);
assert.match(provision, /PLATFORM_SERVICE_SECRET/);
assert.match(provision, /atsOrgId/);
assert.match(provision, /hrmsCompanyId/);

const email = read('src/lib/platform-email.ts');
assert.match(email, /SMTP_HOST && process\.env\.SMTP_USER && process\.env\.SMTP_PASS/);
assert.match(email, /SMTP_SECURE === 'true' \|\| port === 465/);
assert.match(email, /nodemailer/);

const launch = read('src/app/api/platform/apps/launch/route.ts');
assert.match(launch, /signPlatformHandoff/);
assert.match(launch, /\/api\/auth\/platform-handoff/);
assert.match(launch, /WORKSPACE_REQUIRED/);

const atsHandoff = read('ats/src/app/api/auth/platform-handoff/route.ts');
assert.match(atsHandoff, /platform_app_handoff/);
const hrmsHandoff = read('hrms/src/app/api/auth/platform-handoff/route.ts');
assert.match(hrmsHandoff, /platform_app_handoff/);

const atsSso = read('ats/src/app/api/sso/generate/route.ts');
assert.match(atsSso, /SSO_SHARED_SECRET/);
const hrmsSso = read('hrms/src/app/api/sso/generate/route.ts');
assert.match(hrmsSso, /SSO_SHARED_SECRET/);

const login = read('src/app/api/platform/login/route.ts');
assert.match(login, /ensurePlatformSchema/);
assert.match(login, /SUPER_ADMIN/);
assert.match(read('ats/src/app/api/auth/login/route.ts'), /ensureAppMysqlSchema/);
assert.match(read('hrms/src/app/api/auth/login/route.ts'), /ensureAppMysqlSchema/);
assert.match(read('ats/src/instrumentation.ts'), /ensureAppMysqlSchema/);
assert.match(read('hrms/src/instrumentation.ts'), /ensureAppMysqlSchema/);

function isSmtpConfigured(env) {
  return !!(env.SMTP_HOST && env.SMTP_USER && env.SMTP_PASS);
}
assert.equal(isSmtpConfigured({ SMTP_HOST: 'mail.workflow.mk', SMTP_USER: 'a@b.c', SMTP_PASS: 'x' }), true);
assert.equal(isSmtpConfigured({ SMTP_HOST: 'mail.workflow.mk', SMTP_USER: 'a@b.c', SMTP_PASS: '' }), false);

function normalizePlan(raw) {
  const p = String(raw || 'FREE').toUpperCase();
  return ['FREE', 'STARTER', 'PRO', 'ENTERPRISE'].includes(p) ? p : 'FREE';
}
assert.equal(normalizePlan('starter'), 'STARTER');
assert.equal(normalizePlan('nope'), 'FREE');

function safeAppNextPath(app, raw) {
  const fallback = app === 'ats' ? '/dashboard' : '/hrms/dashboard';
  if (!raw || typeof raw !== 'string') return fallback;
  const path = raw.trim();
  if (!path.startsWith('/') || path.startsWith('//') || path.includes('\\') || path.includes('://')) {
    return fallback;
  }
  if (app === 'ats') {
    if (path === '/dashboard' || path.startsWith('/dashboard/')) return path;
    return fallback;
  }
  if (path === '/hrms/dashboard' || path.startsWith('/hrms/')) return path;
  return fallback;
}
assert.equal(safeAppNextPath('ats', 'https://evil.com'), '/dashboard');
assert.equal(safeAppNextPath('ats', '/dashboard/jobs'), '/dashboard/jobs');
assert.equal(safeAppNextPath('hrms', '/hrms/employees'), '/hrms/employees');
assert.equal(safeAppNextPath('hrms', '//ats.workflow.mk'), '/hrms/dashboard');

console.log('suite flow contract checks passed');
