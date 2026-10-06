/**
 * Fail if an ATS/HRMS module can be toggled in Super Admin but is not gated on its API.
 * Run: node scripts/test-modules.mjs
 */
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel) => readFileSync(join(root, rel), 'utf8');

function walkRouteFiles(dir, acc = []) {
  if (!existsSync(dir)) return acc;
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) walkRouteFiles(p, acc);
    else if (e.name === 'route.ts') acc.push(p);
  }
  return acc;
}

function extractQuotedList(src, exportName) {
  const start = src.indexOf(`export const ${exportName}`);
  assert.ok(start >= 0, `missing ${exportName}`);
  const slice = src.slice(start, src.indexOf(';', start) + 1);
  return [...slice.matchAll(/'([A-Z0-9_]+)'/g)].map((m) => m[1]);
}

function grepApiForModule(appRoot, moduleName) {
  const dir = join(appRoot, 'src/app/api');
  const hits = [];
  const stack = [dir];
  while (stack.length) {
    const cur = stack.pop();
    if (!existsSync(cur)) continue;
    for (const e of readdirSync(cur, { withFileTypes: true })) {
      const p = join(cur, e.name);
      if (e.isDirectory()) {
        stack.push(p);
      } else if (e.name === 'route.ts') {
        const text = readFileSync(p, 'utf8');
        if (text.includes('assertModuleEnabled') && text.includes(`'${moduleName}'`)) hits.push(p);
      }
    }
  }
  return hits;
}

const atsModules = extractQuotedList(read('ats/src/lib/modules.ts'), 'ALL_MODULES');
assert.ok(atsModules.includes('PREMIUM_AI'));
assert.ok(atsModules.includes('WHATSAPP'));

for (const mod of atsModules) {
  const hits = grepApiForModule(join(root, 'ats'), mod);
  assert.ok(hits.length > 0, `ATS module ${mod} is not gated by assertModuleEnabled in any API route`);
}

function isPublicAssessmentRoute(rel) {
  const n = rel.replace(/\\/g, '/');
  if (n.includes('/assessments/take/')) return true;
  if (n.includes('/assessments/[id]/submit/')) return true;
  if (n.includes('/assessments/[id]/answer/')) return true;
  if (n.includes('/assessments/[id]/run/')) return true;
  if (n.includes('/assessments/[id]/proctoring-event/')) return true;
  if (n.endsWith('/assessments/[id]/route.ts')) return true;
  return false;
}

const atsStaffTrees = [
  { module: 'PREMIUM_AI', dirs: ['ats/src/app/api/ai', 'ats/src/app/api/resume-parse'], skip: (rel) => rel.replace(/\\/g, '/').includes('/ai/status/') },
  { module: 'BACKGROUND_CHECKS', dirs: ['ats/src/app/api/background-checks'] },
  { module: 'ESIGNATURE', dirs: ['ats/src/app/api/esignature'] },
  { module: 'ASSESSMENTS', dirs: ['ats/src/app/api/assessments'], skip: isPublicAssessmentRoute },
  { module: 'REFERRALS', dirs: ['ats/src/app/api/referrals'] },
  { module: 'ANALYTICS', dirs: ['ats/src/app/api/analytics', 'ats/src/app/api/reports'] },
  { module: 'JOB_BOARDS', dirs: ['ats/src/app/api/jobboards'] },
  { module: 'WHATSAPP', dirs: ['ats/src/app/api/whatsapp', 'ats/src/app/api/messages/whatsapp'] },
];

for (const { module, dirs, skip } of atsStaffTrees) {
  for (const dir of dirs) {
    const routes = walkRouteFiles(join(root, dir));
    assert.ok(routes.length > 0, `no ATS routes under ${dir} for ${module}`);
    const ungated = routes.filter((p) => {
      if (skip && skip(p)) return false;
      const text = readFileSync(p, 'utf8');
      return !text.includes('assertModuleEnabled') || !text.includes(`'${module}'`);
    });
    assert.deepEqual(
      ungated.map((p) => p.replace(root, '').replace(/\\/g, '/')),
      [],
      `ungated ATS ${module} staff routes`,
    );
  }
}

const hrmsPlans = read('hrms/src/lib/plans.ts');
const toggleStart = hrmsPlans.indexOf('export const TOGGLEABLE_MODULES');
const toggleEnd = hrmsPlans.indexOf('];', toggleStart);
const toggleSlice = hrmsPlans.slice(toggleStart, toggleEnd + 2);
const toggle = [...toggleSlice.matchAll(/'([a-z_]+)'/g)].map((m) => m[1]);
assert.ok(toggle.includes('payroll'));
assert.ok(toggle.includes('sso'));

const apiMap = hrmsPlans.slice(
  hrmsPlans.indexOf('export const API_FEATURE_MAP'),
  hrmsPlans.indexOf('export function featureForPath'),
);
for (const feature of toggle) {
  if (feature === 'sso') {
    const ssoRoute = read('hrms/src/app/api/settings/sso/route.ts');
    assert.match(ssoRoute, /enforcePlanFeature/);
    assert.match(ssoRoute, /'sso'/);
    continue;
  }
  assert.match(apiMap, new RegExp(`'${feature}'`));
}

const featureToPrefix = {};
for (const m of apiMap.matchAll(/'(\/api\/hrms\/[^']+)':\s*'([a-z_]+)'/g)) {
  featureToPrefix[m[2]] ??= [];
  featureToPrefix[m[2]].push(m[1]);
}

for (const [feature, prefixes] of Object.entries(featureToPrefix)) {
  for (const prefix of prefixes) {
    const rel = prefix.replace(/^\/api\//, '');
    const dir = join(root, 'hrms/src/app/api', rel);
    const routes = walkRouteFiles(dir);
    assert.ok(routes.length > 0, `no route files under ${prefix} for ${feature}`);
    const ungated = routes.filter((p) => {
      const t = readFileSync(p, 'utf8');
      return !t.includes('enforceModuleForRequest') && !t.includes('enforcePlanFeature');
    });
    assert.deepEqual(
      ungated.map((p) => p.replace(root, '')),
      [],
      `ungated ${feature} routes`,
    );
  }
}

assert.match(read('src/app/api/platform/super-admin/tenants/[id]/modules/route.ts'), /SUPER_ADMIN/);
assert.match(read('src/app/api/platform/super-admin/tenants/[id]/modules/route.ts'), /callAppInternal/);
assert.match(read('ats/src/app/api/platform/internal/tenants/[id]/modules/route.ts'), /ALL_MODULES/);
assert.match(read('hrms/src/app/api/platform/internal/tenants/[id]/modules/route.ts'), /TOGGLEABLE_MODULES/);

console.log(
  `module contract checks passed (ATS ${atsModules.length} modules, HRMS ${toggle.length} toggleable features)`,
);
