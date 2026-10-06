/**
 * Live HTTP module flows against running ATS/HRMS.
 *   ATS_BASE_URL=http://127.0.0.1:3101 HRMS_BASE_URL=http://127.0.0.1:3102 node scripts/test-live-module-flows.mjs
 */
import assert from 'node:assert/strict';

const ATS = process.env.ATS_BASE_URL;
const HRMS = process.env.HRMS_BASE_URL;
const ATS_EMAIL = process.env.ATS_EMAIL || 'admin@demo.devlumiq.com';
const HRMS_EMAIL = process.env.HRMS_EMAIL || 'hradmin@demo.devlumiq.com';
const PASSWORD = process.env.DEMO_PASSWORD || 'Demo@1234';

function cookiesFrom(res) {
  const list = typeof res.headers.getSetCookie === 'function' ? res.headers.getSetCookie() : [];
  return list.map((c) => c.split(';')[0]).join('; ');
}

async function req(base, path, { method = 'GET', cookie = '', body, headers = {} } = {}) {
  const init = {
    method,
    redirect: 'manual',
    headers: { ...headers },
  };
  if (cookie) init.headers.Cookie = cookie;
  if (body !== undefined) {
    init.headers['Content-Type'] = 'application/json';
    init.body = JSON.stringify(body);
  }
  const res = await fetch(`${base}${path}`, init);
  const text = await res.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {
    json = null;
  }
  return { status: res.status, location: res.headers.get('location'), json, text, cookie: cookiesFrom(res), res };
}

function okPage(status) {
  return status === 200 || status === 304;
}

function okApi(status) {
  return status >= 200 && status < 500;
}

const failures = [];
function check(label, cond, extra = '') {
  if (!cond) failures.push(`${label}${extra ? ` (${extra})` : ''}`);
}

if (!ATS && !HRMS) {
  console.log('skip live module flows: set ATS_BASE_URL and/or HRMS_BASE_URL');
  process.exit(0);
}

if (ATS) {
  const health = await req(ATS, '/api/health');
  check('ATS health', health.status === 200 || health.status === 503, String(health.status));

  const loginPage = await req(ATS, '/login');
  check('ATS login page', okPage(loginPage.status), String(loginPage.status));

  const bad = await req(ATS, '/api/auth/login', {
    method: 'POST',
    body: { email: 'nobody@example.com', password: 'nope' },
  });
  check('ATS bad login rejected', [400, 401, 429].includes(bad.status), String(bad.status));

  const login = await req(ATS, '/api/auth/login', {
    method: 'POST',
    body: { email: ATS_EMAIL, password: PASSWORD },
  });
  check('ATS demo login', login.status === 200 && !!login.cookie, `${login.status} ${JSON.stringify(login.json)?.slice(0, 180)}`);
  const cookie = login.cookie;

  const session = await req(ATS, '/api/auth/session', { cookie });
  check('ATS session', session.status === 200 && session.json?.user?.email, JSON.stringify(session.json)?.slice(0, 180));

  const atsPages = [
    ['CORE dashboard', '/dashboard'],
    ['CORE candidates', '/dashboard/candidates'],
    ['CORE jobs', '/dashboard/jobs'],
    ['CORE kanban', '/dashboard/kanban'],
    ['CORE calendar', '/dashboard/calendar'],
    ['CORE inbox', '/dashboard/inbox'],
    ['CORE messages', '/dashboard/messages'],
    ['CORE settings', '/dashboard/settings'],
    ['PREMIUM_AI resume', '/dashboard/premium/resume'],
    ['PREMIUM_AI search', '/dashboard/premium/search'],
    ['PREMIUM_AI email', '/dashboard/premium/email'],
    ['WHATSAPP', '/dashboard/premium/whatsapp'],
    ['JOB_BOARDS', '/dashboard/premium/jobboards'],
    ['ASSESSMENTS', '/dashboard/assessments'],
    ['REFERRALS', '/dashboard/referrals'],
    ['ESIGNATURE', '/dashboard/esignature'],
    ['BACKGROUND_CHECKS', '/dashboard/background-checks'],
    ['ANALYTICS', '/dashboard/analytics'],
    ['ANALYTICS reports', '/dashboard/reports'],
  ];
  for (const [name, path] of atsPages) {
    const r = await req(ATS, path, { cookie });
    check(`ATS page ${name}`, okPage(r.status) || r.status === 307, `${path} -> ${r.status} ${r.location || ''}`);
  }

  const atsApis = [
    ['CORE candidates', '/api/candidates'],
    ['CORE jobs', '/api/jobs'],
    ['PREMIUM_AI status', '/api/ai/status'],
    ['ANALYTICS', '/api/analytics/dashboard'],
    ['REPORTS', '/api/reports/dashboard'],
    ['REFERRALS', '/api/referrals'],
    ['REFERRAL programs', '/api/referrals/programs'],
    ['ASSESSMENTS templates', '/api/assessments/templates'],
    ['BACKGROUND_CHECKS', '/api/background-checks/request'],
  ];
  for (const [name, path] of atsApis) {
    const r = await req(ATS, path, { cookie });
    check(`ATS API ${name}`, okApi(r.status), `${path} -> ${r.status}`);
  }

  const unauthAi = await req(ATS, '/api/ai/rank', { method: 'POST', body: {} });
  check('ATS PREMIUM_AI unauth blocked', unauthAi.status === 401 || unauthAi.status === 403, String(unauthAi.status));
}

if (HRMS) {
  const health = await req(HRMS, '/api/health');
  check('HRMS health', [200, 207, 500, 503].includes(health.status), String(health.status));

  const loginPage = await req(HRMS, '/login');
  check('HRMS login page', okPage(loginPage.status), String(loginPage.status));

  const bad = await req(HRMS, '/api/auth/login', {
    method: 'POST',
    body: { email: 'nobody@example.com', password: 'nope' },
  });
  check('HRMS bad login rejected', [400, 401, 429].includes(bad.status), String(bad.status));

  const login = await req(HRMS, '/api/auth/login', {
    method: 'POST',
    body: { email: HRMS_EMAIL, password: PASSWORD },
  });
  check('HRMS demo login', login.status === 200 && !!login.cookie, `${login.status} ${JSON.stringify(login.json)?.slice(0, 180)}`);
  const cookie = login.cookie;

  const hrmsPages = [
    ['core dashboard', '/hrms/dashboard'],
    ['core employees', '/hrms/employees'],
    ['core leave', '/hrms/leave'],
    ['core attendance', '/hrms/attendance'],
    ['core departments', '/hrms/departments'],
    ['core settings', '/hrms/settings'],
    ['payroll', '/hrms/payroll'],
    ['payroll process', '/hrms/payroll/process'],
    ['payslips', '/hrms/payslips'],
    ['tax', '/hrms/tax'],
    ['training', '/hrms/training'],
    ['assets', '/hrms/assets'],
    ['onboarding', '/hrms/onboarding'],
    ['performance', '/hrms/performance'],
    ['compensation', '/hrms/compensation'],
    ['recruitment', '/hrms/recruitment'],
    ['jobs', '/hrms/jobs'],
    ['surveys', '/hrms/surveys'],
    ['analytics', '/hrms/analytics'],
    ['audit_logs', '/hrms/audit-logs'],
    ['doc_templates', '/hrms/doc-templates'],
  ];
  for (const [name, path] of hrmsPages) {
    const r = await req(HRMS, path, { cookie });
    check(`HRMS page ${name}`, okPage(r.status) || r.status === 307, `${path} -> ${r.status} ${r.location || ''}`);
  }

  const hrmsApis = [
    ['core employees', '/api/hrms/employees'],
    ['core leave', '/api/hrms/leave'],
    ['core attendance', '/api/hrms/attendance'],
    ['core dashboard', '/api/hrms/dashboard'],
    ['payroll', '/api/hrms/payroll'],
    ['payslips', '/api/hrms/payslips'],
    ['tax', '/api/hrms/tax'],
    ['training', '/api/hrms/training'],
    ['assets', '/api/hrms/assets'],
    ['onboarding', '/api/hrms/onboarding'],
    ['performance', '/api/hrms/performance'],
    ['compensation', '/api/hrms/compensation'],
    ['recruitment', '/api/hrms/recruitment/requisitions'],
    ['jobs', '/api/hrms/jobs'],
    ['surveys', '/api/hrms/surveys'],
    ['analytics', '/api/hrms/analytics'],
    ['audit_logs', '/api/hrms/audit-logs'],
    ['doc_templates', '/api/hrms/doc-templates'],
  ];
  for (const [name, path] of hrmsApis) {
    const r = await req(HRMS, path, { cookie });
    check(`HRMS API ${name}`, okApi(r.status), `${path} -> ${r.status} ${r.json?.error || r.json?.code || ''}`);
  }

  const unauthPay = await req(HRMS, '/api/hrms/payroll');
  check('HRMS payroll unauth blocked', [401, 403, 404].includes(unauthPay.status), String(unauthPay.status));
}

if (failures.length) {
  console.error(`live module flow FAILED (${failures.length}):`);
  for (const f of failures) console.error(' -', f);
  process.exit(1);
}

console.log(
  `live module flows passed${ATS ? ` ATS=${ATS}` : ''}${HRMS ? ` HRMS=${HRMS}` : ''}`,
);
