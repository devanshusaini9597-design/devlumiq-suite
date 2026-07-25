/**
 * Safe grandfathering for existing buyers after SaaS update.
 *
 * - NEVER deletes tenant data
 * - Sets every existing company to SELF_HOSTED + ENTERPRISE-class limits
 * - Clears PAST_DUE / grace locks so nobody is locked out after upgrade
 *
 * Usage (from hrms/):
 *   npx tsx scripts/safe-grandfather-tenants.ts
 *
 * Safe to re-run.
 */
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const LIMITS = {
  plan: 'ENTERPRISE',
  maxEmployees: 9999,
  maxHrAdmins: 100,
  maxStorageMb: 1_048_576,
  seats: 9999,
} as const;

async function main() {
  const companies = await prisma.company.findMany({
    select: { id: true, name: true, slug: true, billingMode: true },
  });

  console.log(`Found ${companies.length} companies — applying SELF_HOSTED unlimited entitlements…`);

  let updated = 0;
  for (const c of companies) {
    await prisma.company.update({
      where: { id: c.id },
      data: {
        billingMode: 'SELF_HOSTED',
        plan: LIMITS.plan,
        maxEmployees: LIMITS.maxEmployees,
        maxHrAdmins: LIMITS.maxHrAdmins,
        maxStorageMb: LIMITS.maxStorageMb,
        subscriptionStatus: 'ACTIVE',
        gracePeriodEndsAt: null,
        // Do NOT touch isSuspended — respect intentional suspensions
      },
    });

    await prisma.hRMSSubscription.upsert({
      where: { companyId: c.id },
      create: {
        companyId: c.id,
        plan: 'ENTERPRISE',
        status: 'ACTIVE',
        seats: LIMITS.seats,
        gracePeriodEndsAt: null,
      },
      update: {
        plan: 'ENTERPRISE',
        status: 'ACTIVE',
        seats: LIMITS.seats,
        gracePeriodEndsAt: null,
      },
    });

    updated++;
    console.log(`  ✓ ${c.slug} (${c.name})`);
  }

  console.log(`\nDone. ${updated} tenants grandfathered as SELF_HOSTED.`);
  console.log('Employee / payroll / documents data was not modified.');
  console.log('To enable SaaS gating for NEW signups only, set HRMS_DEFAULT_BILLING_MODE=SAAS');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
