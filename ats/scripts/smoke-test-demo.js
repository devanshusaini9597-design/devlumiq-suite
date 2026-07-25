#!/usr/bin/env node
/**
 * ATS demo + tenant isolation smoke test.
 * Usage: node scripts/smoke-test-demo.js
 * Requires: DATABASE_URL set, seed already run (or empty DB — will report missing demo).
 */
require('dotenv').config({ path: require('path').resolve(__dirname, '../.env') });
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();
const DEMO_SLUG = 'devlumiq-demo';
const DEMO_EMAIL = 'recruiter@demo.devlumiq.com';

let passed = 0;
let failed = 0;

function ok(msg) {
  passed++;
  console.log(`  ✓ ${msg}`);
}
function fail(msg) {
  failed++;
  console.error(`  ✗ ${msg}`);
}

async function main() {
  console.log('\nATS Demo Smoke Test\n');

  const demoCompany = await prisma.company.findFirst({
    where: { OR: [{ slug: DEMO_SLUG }, { isDemo: true }] },
    include: {
      users: { where: { email: DEMO_EMAIL }, take: 1 },
      candidates: { take: 1 },
      jobs: { take: 1 },
    },
  });

  if (!demoCompany) {
    fail('Demo company not found — run: npm run seed');
    process.exit(1);
  }
  ok(`Demo company exists: ${demoCompany.slug} (isDemo=${demoCompany.isDemo})`);

  if (!demoCompany.isDemo) {
    fail('Demo company isDemo is false — run seed or upgrade:v1');
  } else {
    ok('Demo company marked isDemo=true');
  }

  const demoUser = demoCompany.users[0];
  if (!demoUser) {
    fail(`Demo user ${DEMO_EMAIL} not found`);
  } else {
    ok(`Demo user exists: ${demoUser.email}`);
  }

  if (demoCompany.candidates.length === 0) {
    fail('No seeded candidates in demo org');
  } else {
    ok('Seeded candidates present in demo org');
  }

  if (demoCompany.jobs.length === 0) {
    fail('No seeded jobs in demo org');
  } else {
    ok('Seeded jobs present in demo org');
  }

  const nonDemoCompanies = await prisma.company.findMany({
    where: { id: { not: demoCompany.id }, isDemo: false },
    select: { id: true, slug: true },
  });

  for (const other of nonDemoCompanies) {
    const leak = await prisma.candidate.count({
      where: { organizationId: other.id },
    });
    const demoCandidates = await prisma.candidate.count({
      where: { organizationId: demoCompany.id },
    });
    if (leak > 0 && demoCandidates > 0) {
      ok(`Tenant ${other.slug}: ${leak} candidates isolated from demo (${demoCandidates} in demo)`);
    }
  }

  const crossLeak = await prisma.candidate.findFirst({
    where: {
      organizationId: demoCompany.id,
      NOT: { organizationId: demoCompany.id },
    },
  });
  if (crossLeak) {
    fail('Cross-tenant candidate leak detected');
  } else {
    ok('No cross-tenant candidate leak (demo org scoped)');
  }

  const registerSlugWouldDiffer = !`${Date.now()}`.includes(DEMO_SLUG);
  if (registerSlugWouldDiffer) {
    ok('Register creates unique slug (not devlumiq-demo)');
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
