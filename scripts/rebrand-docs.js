#!/usr/bin/env node
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const files = [
  'hrms/DEPLOYMENT.md',
  'ats/docs/API.md',
  'ats/Documentation.md',
  'ats/CREDITS.md',
  'ats/CHANGELOG.md',
  'PRODUCTION_DEPLOY.md',
  'PLUG_AND_PLAY.md',
  'INSTALL_CHECKLIST.md',
  'DEPLOYMENT_CHECKLIST.md',
  'DATABASE_SETUP.md',
];

const reps = [
  [/Workflow\.mk HRMS/g, 'DevLumiq Suite HRMS'],
  [/Workflow\.mk ATS/g, 'DevLumiq Suite ATS'],
  [/Workflow\.mk Suite/g, 'DevLumiq Suite'],
  [/Workflow\.mk/g, 'DevLumiq Suite'],
  [/workflow\.mk/g, 'devlumiq-suite.vercel.app'],
  [/ats\.workflow\.mk/g, 'devlumiq-ats-suite.vercel.app'],
  [/hr\.workflow\.mk/g, 'devlumiq-hrms-suite.vercel.app'],
  [/hello@devlumiq-suite\.vercel\.app/g, 'support@devlumiq.com'],
  [/noreply@devlumiq-suite\.vercel\.app/g, 'noreply@yourdomain.com'],
  [/admin@workflow\.mk/g, 'admin@demo.devlumiq.com'],
  [/recruiter@workflow\.mk/g, 'recruiter@demo.devlumiq.com'],
  [/hiring@workflow\.mk/g, 'hiring@demo.devlumiq.com'],
  [/interviewer@workflow\.mk/g, 'interviewer@demo.devlumiq.com'],
  [/viewer@workflow\.mk/g, 'viewer@demo.devlumiq.com'],
  [/demo@workflow\.mk/g, 'recruiter@demo.devlumiq.com'],
  [/SESSION_COOKIE_DOMAIN="\.devlumiq-suite\.vercel\.app"/g, 'SESSION_COOKIE_DOMAIN=".yourdomain.com"'],
  [/"cookieDomain": "\.devlumiq-suite\.vercel\.app"/g, '"cookieDomain": ".yourdomain.com"'],
  [/ATSFlow\.mk on `devlumiq-suite\.vercel\.app`/g, 'DevLumiq Suite on your domain'],
];

for (const f of files) {
  const p = path.join(root, f);
  if (!fs.existsSync(p)) {
    console.log('skip', f);
    continue;
  }
  let t = fs.readFileSync(p, 'utf8');
  for (const [from, to] of reps) t = t.replace(from, to);
  fs.writeFileSync(p, t);
  console.log('updated', f);
}
