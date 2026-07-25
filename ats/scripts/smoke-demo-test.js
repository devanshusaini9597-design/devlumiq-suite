#!/usr/bin/env node
/**
 * Smoke tests for demo tenant isolation (checklist G).
 * Run against a seeded DB: npm run test:demo
 *
 * Uses DATABASE_URL from .env — for isolated run:
 *   DATABASE_URL="file:./prisma/smoke-test.db" npm run prod:setup && npm run test:demo
 */
require('dotenv').config({ path: require('path').resolve(__dirname, '../.env') });
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();
let passed = 0;
let failed = 0;

function ok(name) {
  passed++;
  console.log(`  ✓ ${name}`);
}

function fail(name, detail) {
  failed++;
  console.error(`  ✗ ${name}${detail ? `: ${detail}` : ''}`);
}

async function main() {
  console.log('\n🧪 ATS demo isolation smoke tests\n');

  const demoCompany = await prisma.company.findUnique({
    where: { slug: 'devlumiq-demo' },
    select: { id: true, isDemo: true },
  });
  if (!demoCompany) {
    fail('Demo company devlumiq-demo exists');
    console.error('\nRun: npm run prod:setup (or npm run seed on empty DB)\n');
    process.exit(1);
  }
  ok('Demo company devlumiq-demo exists');

  if (!demoCompany.isDemo) {
    fail('Demo company has isDemo: true', `got ${demoCompany.isDemo}`);
  } else {
    ok('Demo company has isDemo: true');
  }

  const demoRecruiter = await prisma.user.findUnique({
    where: { email: 'recruiter@demo.devlumiq.com' },
    select: { id: true, organizationId: true, isEmailVerified: true, password: true },
  });
  if (!demoRecruiter?.password) {
    fail('Demo recruiter user exists with password');
  } else {
    ok('Demo recruiter user exists with password');
  }

  if (demoRecruiter?.organizationId !== demoCompany.id) {
    fail('Demo recruiter belongs to demo company');
  } else {
    ok('Demo recruiter belongs to demo company');
  }

  const demoCandidates = await prisma.candidate.count({
    where: { organizationId: demoCompany.id },
  });
  if (demoCandidates < 1) {
    fail('Demo org has seeded candidates', `count=${demoCandidates}`);
  } else {
    ok(`Demo org has ${demoCandidates} seeded candidate(s)`);
  }

  const demoJobs = await prisma.job.count({ where: { companyId: demoCompany.id } });
  if (demoJobs < 1) {
    fail('Demo org has seeded jobs', `count=${demoJobs}`);
  } else {
    ok(`Demo org has ${demoJobs} seeded job(s)`);
  }

  const otherOrgs = await prisma.company.findMany({
    where: { id: { not: demoCompany.id } },
    select: { id: true, slug: true },
  });

  for (const org of otherOrgs) {
    const leak = await prisma.candidate.count({
      where: { organizationId: org.id },
    });
    const demoScoped = await prisma.candidate.findFirst({
      where: {
        organizationId: org.id,
        email: { contains: '@demo.devlumiq.com' },
      },
    });
    if (demoScoped) {
      fail(`No demo candidate emails in non-demo org ${org.slug}`);
    }
  }
  if (otherOrgs.length === 0) {
    ok('No other orgs in DB (isolation N/A until signup)');
  } else {
    ok(`Non-demo org(s) have no demo-scoped candidate leak (${otherOrgs.length} other orgs)`);
  }

  const nonDemoUsers = await prisma.user.findMany({
    where: {
      organizationId: { not: demoCompany.id },
      NOT: { organizationId: null },
    },
    select: { email: true },
  });

  const demoEmailsInOtherOrgs = nonDemoUsers.filter((u) =>
    u.email?.endsWith('@demo.devlumiq.com'),
  );
  if (demoEmailsInOtherOrgs.length > 0) {
    fail('Demo emails only in demo org');
  } else {
    ok('Demo @demo.devlumiq.com users scoped to demo org only');
  }

  console.log(`\n${passed} passed, ${failed} failed\n`);
  process.exit(failed > 0 ? 1 : 0);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
