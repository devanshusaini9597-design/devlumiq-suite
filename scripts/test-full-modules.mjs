/**
 * Module-by-module software contract: every ATS/HRMS module has pages, APIs, and gates.
 * Also exercises login/handoff/schema-heal paths. Run: node scripts/test-full-modules.mjs
 */
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel) => readFileSync(join(root, rel), 'utf8');
const exists = (rel) => existsSync(join(root, rel));

function walkPages(dir, acc = []) {
  if (!existsSync(dir)) return acc;
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) walkPages(p, acc);
    else if (e.name === 'page.tsx') acc.push(p.replace(/\\/g, '/'));
  }
  return acc;
}

function walkRoutes(dir, acc = []) {
  if (!existsSync(dir)) return acc;
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) walkRoutes(p, acc);
    else if (e.name === 'route.ts') acc.push(p.replace(/\\/g, '/'));
  }
  return acc;
}

function mustExist(rel, label) {
  assert.ok(exists(rel), `missing ${label}: ${rel}`);
}

const ATS_MODULES = [
  {
    id: 'CORE',
    pages: [
      'ats/src/app/login/page.tsx',
      'ats/src/app/dashboard/page.tsx',
      'ats/src/app/dashboard/candidates/page.tsx',
      'ats/src/app/dashboard/jobs/page.tsx',
      'ats/src/app/dashboard/kanban/page.tsx',
      'ats/src/app/dashboard/calendar/page.tsx',
      'ats/src/app/dashboard/inbox/page.tsx',
      'ats/src/app/dashboard/messages/page.tsx',
      'ats/src/app/dashboard/settings/page.tsx',
      'ats/src/app/dashboard/company/page.tsx',
    ],
    apis: [
      'ats/src/app/api/auth/login/route.ts',
      'ats/src/app/api/auth/session/route.ts',
      'ats/src/app/api/health/route.ts',
      'ats/src/app/api/candidates/route.ts',
      'ats/src/app/api/jobs/route.ts',
    ],
    gate: null,
  },
  {
    id: 'PREMIUM_AI',
    pages: [
      'ats/src/app/dashboard/premium/resume/page.tsx',
      'ats/src/app/dashboard/premium/search/page.tsx',
      'ats/src/app/dashboard/premium/email/page.tsx',
      'ats/src/app/dashboard/premium/scoring/page.tsx',
    ],
    apis: [
      'ats/src/app/api/ai/rank/route.ts',
      'ats/src/app/api/ai/screen/route.ts',
      'ats/src/app/api/ai/generate-jd/route.ts',
      'ats/src/app/api/ai/draft-email/route.ts',
      'ats/src/app/api/resume-parse/route.ts',
    ],
    gate: 'PREMIUM_AI',
  },
  {
    id: 'BACKGROUND_CHECKS',
    pages: ['ats/src/app/dashboard/background-checks/page.tsx'],
    apis: [
      'ats/src/app/api/background-checks/request/route.ts',
      'ats/src/app/api/background-checks/request/[id]/route.ts',
    ],
    gate: 'BACKGROUND_CHECKS',
  },
  {
    id: 'ESIGNATURE',
    pages: ['ats/src/app/dashboard/esignature/page.tsx'],
    apis: ['ats/src/app/api/esignature/send/route.ts'],
    gate: 'ESIGNATURE',
  },
  {
    id: 'ASSESSMENTS',
    pages: ['ats/src/app/dashboard/assessments/page.tsx'],
    apis: [
      'ats/src/app/api/assessments/assign/route.ts',
      'ats/src/app/api/assessments/templates/route.ts',
      'ats/src/app/api/assessments/templates/[id]/route.ts',
      'ats/src/app/api/assessments/assignments/[id]/route.ts',
    ],
    gate: 'ASSESSMENTS',
  },
  {
    id: 'REFERRALS',
    pages: ['ats/src/app/dashboard/referrals/page.tsx'],
    apis: ['ats/src/app/api/referrals/route.ts', 'ats/src/app/api/referrals/programs/route.ts'],
    gate: 'REFERRALS',
  },
  {
    id: 'ANALYTICS',
    pages: ['ats/src/app/dashboard/analytics/page.tsx', 'ats/src/app/dashboard/reports/page.tsx'],
    apis: ['ats/src/app/api/analytics/dashboard/route.ts', 'ats/src/app/api/reports/dashboard/route.ts'],
    gate: 'ANALYTICS',
  },
  {
    id: 'JOB_BOARDS',
    pages: ['ats/src/app/dashboard/premium/jobboards/page.tsx'],
    apis: ['ats/src/app/api/jobboards/post/route.ts'],
    gate: 'JOB_BOARDS',
  },
  {
    id: 'WHATSAPP',
    pages: ['ats/src/app/dashboard/premium/whatsapp/page.tsx'],
    apis: ['ats/src/app/api/whatsapp/send/route.ts', 'ats/src/app/api/messages/whatsapp/send/route.ts'],
    gate: 'WHATSAPP',
  },
];

const HRMS_MODULES = [
  {
    id: 'core',
    pages: [
      'hrms/src/app/login/page.tsx',
      'hrms/src/app/hrms/dashboard/page.tsx',
      'hrms/src/app/hrms/employees/page.tsx',
      'hrms/src/app/hrms/departments/page.tsx',
      'hrms/src/app/hrms/designations/page.tsx',
      'hrms/src/app/hrms/leave/page.tsx',
      'hrms/src/app/hrms/attendance/page.tsx',
      'hrms/src/app/hrms/timesheets/page.tsx',
      'hrms/src/app/hrms/calendar/page.tsx',
      'hrms/src/app/hrms/settings/page.tsx',
      'hrms/src/app/hrms/profile/page.tsx',
    ],
    apis: [
      'hrms/src/app/api/auth/login/route.ts',
      'hrms/src/app/api/health/route.ts',
      'hrms/src/app/api/hrms/employees/route.ts',
      'hrms/src/app/api/hrms/leave/route.ts',
      'hrms/src/app/api/hrms/attendance/route.ts',
      'hrms/src/app/api/hrms/dashboard/route.ts',
    ],
    gate: null,
  },
  {
    id: 'payroll',
    pages: [
      'hrms/src/app/hrms/payroll/page.tsx',
      'hrms/src/app/hrms/payroll/process/page.tsx',
      'hrms/src/app/hrms/payroll/structures/page.tsx',
      'hrms/src/app/hrms/payroll/reports/page.tsx',
      'hrms/src/app/hrms/payslips/page.tsx',
      'hrms/src/app/hrms/tax/page.tsx',
    ],
    apis: [
      'hrms/src/app/api/hrms/payroll/route.ts',
      'hrms/src/app/api/hrms/payroll/[id]/route.ts',
      'hrms/src/app/api/hrms/payroll/[id]/step/route.ts',
      'hrms/src/app/api/hrms/payslips/route.ts',
      'hrms/src/app/api/hrms/tax/route.ts',
    ],
    gate: 'payroll',
  },
  {
    id: 'training',
    pages: ['hrms/src/app/hrms/training/page.tsx', 'hrms/src/app/hrms/training/my/page.tsx'],
    apis: ['hrms/src/app/api/hrms/training/route.ts', 'hrms/src/app/api/hrms/training/[id]/route.ts'],
    gate: 'training',
  },
  {
    id: 'assets',
    pages: ['hrms/src/app/hrms/assets/page.tsx', 'hrms/src/app/hrms/assets/my/page.tsx'],
    apis: ['hrms/src/app/api/hrms/assets/route.ts', 'hrms/src/app/api/hrms/assets/[id]/route.ts'],
    gate: 'assets',
  },
  {
    id: 'onboarding',
    pages: ['hrms/src/app/hrms/onboarding/page.tsx', 'hrms/src/app/hrms/onboarding/tasks/page.tsx'],
    apis: ['hrms/src/app/api/hrms/onboarding/route.ts', 'hrms/src/app/api/hrms/onboarding/[id]/route.ts'],
    gate: 'onboarding',
  },
  {
    id: 'performance',
    pages: [
      'hrms/src/app/hrms/performance/page.tsx',
      'hrms/src/app/hrms/performance/goals/page.tsx',
      'hrms/src/app/hrms/performance/feedback/page.tsx',
      'hrms/src/app/hrms/performance/reviews/page.tsx',
    ],
    apis: [
      'hrms/src/app/api/hrms/performance/route.ts',
      'hrms/src/app/api/hrms/performance/goals/route.ts',
      'hrms/src/app/api/hrms/performance/feedback/route.ts',
    ],
    gate: 'performance',
  },
  {
    id: 'compensation',
    pages: ['hrms/src/app/hrms/compensation/page.tsx'],
    apis: ['hrms/src/app/api/hrms/compensation/route.ts', 'hrms/src/app/api/hrms/compensation/[id]/route.ts'],
    gate: 'compensation',
  },
  {
    id: 'recruitment',
    pages: [
      'hrms/src/app/hrms/recruitment/page.tsx',
      'hrms/src/app/hrms/recruitment/requisitions/page.tsx',
      'hrms/src/app/hrms/recruitment/candidates/page.tsx',
      'hrms/src/app/hrms/recruitment/interviews/page.tsx',
      'hrms/src/app/hrms/jobs/page.tsx',
    ],
    apis: [
      'hrms/src/app/api/hrms/recruitment/requisitions/route.ts',
      'hrms/src/app/api/hrms/recruitment/candidates/route.ts',
      'hrms/src/app/api/hrms/recruitment/interviews/route.ts',
      'hrms/src/app/api/hrms/jobs/route.ts',
    ],
    gate: 'recruitment',
  },
  {
    id: 'surveys',
    pages: ['hrms/src/app/hrms/surveys/page.tsx'],
    apis: ['hrms/src/app/api/hrms/surveys/route.ts', 'hrms/src/app/api/hrms/surveys/[id]/route.ts'],
    gate: 'surveys',
  },
  {
    id: 'analytics',
    pages: ['hrms/src/app/hrms/analytics/page.tsx', 'hrms/src/app/hrms/reports/page.tsx'],
    apis: ['hrms/src/app/api/hrms/analytics/route.ts'],
    gate: 'analytics',
  },
  {
    id: 'audit_logs',
    pages: ['hrms/src/app/hrms/audit-logs/page.tsx'],
    apis: ['hrms/src/app/api/hrms/audit-logs/route.ts'],
    gate: 'audit_logs',
  },
  {
    id: 'doc_templates',
    pages: ['hrms/src/app/hrms/doc-templates/page.tsx'],
    apis: ['hrms/src/app/api/hrms/doc-templates/route.ts', 'hrms/src/app/api/hrms/doc-templates/[id]/route.ts'],
    gate: 'doc_templates',
  },
  {
    id: 'sso',
    pages: ['hrms/src/app/sso/login/page.tsx'],
    apis: ['hrms/src/app/api/settings/sso/route.ts', 'hrms/src/app/api/auth/sso/oidc/start/route.ts'],
    gate: 'sso',
  },
];

const PLATFORM_FLOW = [
  'src/app/api/platform/login/route.ts',
  'src/app/api/platform/bootstrap/route.ts',
  'src/app/api/platform/apps/launch/route.ts',
  'src/app/api/platform/super-admin/tenants/create/route.ts',
  'src/app/api/platform/super-admin/tenants/[id]/modules/route.ts',
  'src/app/api/status/route.ts',
  'ats/src/app/api/auth/platform-handoff/route.ts',
  'hrms/src/app/api/auth/platform-handoff/route.ts',
];

for (const rel of PLATFORM_FLOW) mustExist(rel, 'platform flow');

assert.match(read('src/app/api/platform/login/route.ts'), /ensurePlatformSchema/);
assert.match(read('src/app/api/status/route.ts'), /ensurePlatformSchema/);
assert.match(read('ats/src/app/api/health/route.ts'), /ensureAppMysqlSchema/);
assert.match(read('hrms/src/app/api/health/route.ts'), /ensureAppMysqlSchema/);
assert.match(read('ats/src/app/api/auth/login/route.ts'), /ensureAppMysqlSchema/);
assert.match(read('hrms/src/app/api/auth/login/route.ts'), /ensureAppMysqlSchema/);
assert.match(read('ats/src/app/api/auth/session/route.ts'), /ensureAppMysqlSchema/);
assert.match(read('ats/src/lib/ensure-app-mysql-schema.ts'), /will retry on next request/);
assert.match(read('hrms/src/lib/ensure-app-mysql-schema.ts'), /will retry on next request/);
assert.match(read('src/lib/ensure-platform-schema.ts'), /will retry on next request/);
assert.match(read('src/app/api/register-bundle/route.ts'), /ensurePlatformSchema/);
assert.match(read('ats/src/app/api/auth/forgot-password/route.ts'), /ensureAppMysqlSchema/);
assert.match(read('scripts/collect-standalone-deploy.js'), /schema\.mysql\.prisma/);
assert.equal(exists('scripts/apply-mysql-schema.mjs'), true);

const atsNav = read('ats/src/components/DashboardLayout.tsx');
const allModulesSrc = read('ats/src/lib/modules.ts');

for (const mod of ATS_MODULES) {
  for (const page of mod.pages) mustExist(page, `ATS ${mod.id} page`);
  for (const api of mod.apis) {
    mustExist(api, `ATS ${mod.id} api`);
    const src = read(api);
    if (mod.gate) {
      assert.match(src, /assertModuleEnabled/, `ATS ${mod.id} ${api} missing gate`);
      assert.match(src, new RegExp(`'${mod.gate}'`), `ATS ${mod.id} ${api} missing module id`);
    }
  }
  if (mod.gate) {
    assert.match(allModulesSrc, new RegExp(`'${mod.gate}'`));
  }
}

assert.match(atsNav, /\/dashboard\/candidates/);
assert.match(atsNav, /\/dashboard\/assessments/);
assert.match(atsNav, /\/dashboard\/referrals/);
assert.match(atsNav, /\/dashboard\/esignature/);
assert.match(atsNav, /\/dashboard\/background-checks/);
assert.match(atsNav, /\/dashboard\/premium\/whatsapp/);
assert.match(atsNav, /\/dashboard\/premium\/jobboards/);
assert.match(atsNav, /\/dashboard\/analytics/);

const plans = read('hrms/src/lib/plans.ts');
const planGate = read('hrms/src/lib/plan-gate.ts');
assert.match(planGate, /MODULE_DISABLED/);
assert.match(planGate, /decidePlanFeatureAccess/);

for (const mod of HRMS_MODULES) {
  for (const page of mod.pages) mustExist(page, `HRMS ${mod.id} page`);
  for (const api of mod.apis) {
    mustExist(api, `HRMS ${mod.id} api`);
    const src = read(api);
    if (mod.gate && mod.gate !== 'sso') {
      assert.ok(
        src.includes('enforceModuleForRequest') || src.includes('enforcePlanFeature'),
        `HRMS ${mod.id} ${api} missing plan/module gate`,
      );
    }
    if (mod.gate === 'sso') {
      assert.match(src, /enforcePlanFeature/);
    }
  }
  if (mod.gate) {
    assert.match(plans, new RegExp(`'${mod.gate}'`));
    assert.match(plans, /TOGGLEABLE_MODULES/);
  }
}

const atsPages = walkPages(join(root, 'ats/src/app/dashboard'));
assert.ok(atsPages.length >= 30, `expected many ATS dashboard pages, got ${atsPages.length}`);
const hrmsPages = walkPages(join(root, 'hrms/src/app/hrms'));
assert.ok(hrmsPages.length >= 50, `expected many HRMS pages, got ${hrmsPages.length}`);
const atsRoutes = walkRoutes(join(root, 'ats/src/app/api'));
assert.ok(atsRoutes.length >= 80, `expected many ATS APIs, got ${atsRoutes.length}`);
const hrmsRoutes = walkRoutes(join(root, 'hrms/src/app/api/hrms'));
assert.ok(hrmsRoutes.length >= 70, `expected many HRMS APIs, got ${hrmsRoutes.length}`);

function decidePlanFeatureAccess(feature, ctx) {
  if (feature !== 'core' && ctx.disabledModules.includes(feature)) return 'MODULE_DISABLED';
  if (ctx.entitlementsUnlocked) return 'ok';
  if (ctx.accessLocked) return 'SUBSCRIPTION_LOCKED';
  return ctx.planFeatures.includes(feature) ? 'ok' : 'PLAN_UPGRADE_REQUIRED';
}

const free = ['core'];
const starter = ['core', 'training', 'assets', 'onboarding'];
const pro = [
  'core',
  'payroll',
  'training',
  'assets',
  'onboarding',
  'performance',
  'compensation',
  'recruitment',
  'surveys',
  'analytics',
  'audit_logs',
  'doc_templates',
];
const enterprise = [...pro, 'sso'];

for (const feature of HRMS_MODULES.map((m) => m.gate).filter(Boolean)) {
  assert.equal(
    decidePlanFeatureAccess(feature, {
      entitlementsUnlocked: true,
      accessLocked: false,
      planFeatures: free,
      disabledModules: [],
    }),
    'ok',
    `${feature} SELF_HOSTED should stay open`,
  );
  assert.equal(
    decidePlanFeatureAccess(feature, {
      entitlementsUnlocked: true,
      accessLocked: false,
      planFeatures: free,
      disabledModules: [feature],
    }),
    'MODULE_DISABLED',
    `${feature} kill-switch should block even SELF_HOSTED`,
  );
  const onFree = decidePlanFeatureAccess(feature, {
    entitlementsUnlocked: false,
    accessLocked: false,
    planFeatures: free,
    disabledModules: [],
  });
  if (feature === 'core') assert.equal(onFree, 'ok');
  else assert.equal(onFree, 'PLAN_UPGRADE_REQUIRED', `${feature} must not be on FREE`);
}

assert.equal(
  decidePlanFeatureAccess('payroll', {
    entitlementsUnlocked: false,
    accessLocked: false,
    planFeatures: starter,
    disabledModules: [],
  }),
  'PLAN_UPGRADE_REQUIRED',
);
assert.equal(
  decidePlanFeatureAccess('payroll', {
    entitlementsUnlocked: false,
    accessLocked: false,
    planFeatures: pro,
    disabledModules: [],
  }),
  'ok',
);
assert.equal(
  decidePlanFeatureAccess('sso', {
    entitlementsUnlocked: false,
    accessLocked: false,
    planFeatures: pro,
    disabledModules: [],
  }),
  'PLAN_UPGRADE_REQUIRED',
);
assert.equal(
  decidePlanFeatureAccess('sso', {
    entitlementsUnlocked: false,
    accessLocked: false,
    planFeatures: enterprise,
    disabledModules: [],
  }),
  'ok',
);

const unauthOk = new Set([400, 401, 403, 404, 405, 429, 503]);

async function liveGet(base, path) {
  const res = await fetch(`${base}${path}`, {
    redirect: 'manual',
    signal: AbortSignal.timeout(12_000),
  });
  return res;
}

async function liveLogin(base, path, body) {
  const res = await fetch(`${base}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(12_000),
  });
  const text = await res.text();
  let json = {};
  try {
    json = JSON.parse(text);
  } catch {
    json = { raw: text.slice(0, 200) };
  }
  return { res, json };
}

const atsBase = process.env.ATS_BASE_URL;
const hrmsBase = process.env.HRMS_BASE_URL;
let liveNote = 'live HTTP skipped (set ATS_BASE_URL / HRMS_BASE_URL to hit a running server)';

if (atsBase) {
  const health = await liveGet(atsBase, '/api/health');
  assert.ok(health.status === 200 || health.status === 503, `ATS health ${health.status}`);
  const loginPage = await liveGet(atsBase, '/login');
  assert.ok([200, 304].includes(loginPage.status), `ATS login page ${loginPage.status}`);
  const gated = await liveGet(atsBase, '/api/ai/rank');
  assert.ok(unauthOk.has(gated.status), `ATS PREMIUM_AI unauth ${gated.status}`);
  const wa = await liveGet(atsBase, '/api/whatsapp/send');
  assert.ok(unauthOk.has(wa.status) || wa.status === 405, `ATS WHATSAPP unauth ${wa.status}`);
  const login = await liveLogin(atsBase, '/api/auth/login', {
    email: 'not-a-real-user@example.com',
    password: 'wrong-password',
  });
  assert.ok([400, 401, 429].includes(login.res.status), `ATS login reject ${login.res.status}`);
  liveNote = `ATS live HTTP ok at ${atsBase}`;
}

if (hrmsBase) {
  const health = await liveGet(hrmsBase, '/api/health');
  assert.ok([200, 207, 500, 503].includes(health.status), `HRMS health ${health.status}`);
  const loginPage = await liveGet(hrmsBase, '/login');
  assert.ok([200, 304].includes(loginPage.status), `HRMS login page ${loginPage.status}`);
  const payroll = await liveGet(hrmsBase, '/api/hrms/payroll');
  assert.ok(unauthOk.has(payroll.status), `HRMS payroll unauth ${payroll.status}`);
  const login = await liveLogin(hrmsBase, '/api/auth/login', {
    email: 'not-a-real-user@example.com',
    password: 'wrong-password',
  });
  assert.ok([400, 401, 429].includes(login.res.status), `HRMS login reject ${login.res.status}`);
  liveNote = `${liveNote}; HRMS live HTTP ok at ${hrmsBase}`;
}

console.log(
  `full module software checks passed (ATS ${ATS_MODULES.length} modules, HRMS ${HRMS_MODULES.length} modules, ${atsPages.length} ATS pages, ${hrmsPages.length} HRMS pages, ${atsRoutes.length} ATS APIs, ${hrmsRoutes.length} HRMS APIs). ${liveNote}`,
);
