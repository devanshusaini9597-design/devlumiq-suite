/**
 * Seed additional demo tenants for multi-tenant SaaS demos.
 * Safe to re-run — upserts by company slug.
 *
 * Usage (from hrms/):
 *   npx tsx scripts/seed-multi-tenant.ts
 */
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { planSeats, planMaxHrAdmins, planMaxStorageMb, type PlanKey } from '../src/lib/plans';

const prisma = new PrismaClient();

const TENANTS: Array<{
  slug: string;
  name: string;
  plan: PlanKey;
  adminEmail: string;
  adminName: string;
}> = [
  {
    slug: 'acme-starter',
    name: 'Acme Starter Co',
    plan: 'STARTER',
    adminEmail: 'admin@acme-starter.demo',
    adminName: 'Acme Admin',
  },
  {
    slug: 'globex-pro',
    name: 'Globex Pro Ltd',
    plan: 'PRO',
    adminEmail: 'admin@globex-pro.demo',
    adminName: 'Globex Admin',
  },
  {
    slug: 'initech-enterprise',
    name: 'Initech Enterprise',
    plan: 'ENTERPRISE',
    adminEmail: 'admin@initech-enterprise.demo',
    adminName: 'Initech Admin',
  },
];

const DEMO_PASSWORD = process.env.DEMO_PASSWORD || 'Demo@1234';

async function main() {
  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);

  for (const t of TENANTS) {
    const company = await prisma.company.upsert({
      where: { slug: t.slug },
      create: {
        name: t.name,
        slug: t.slug,
        isDemo: true,
        plan: t.plan,
        subscriptionStatus: 'ACTIVE',
        maxEmployees: planSeats(t.plan),
        maxHrAdmins: planMaxHrAdmins(t.plan),
        maxStorageMb: planMaxStorageMb(t.plan),
      },
      update: {
        name: t.name,
        plan: t.plan,
        maxEmployees: planSeats(t.plan),
        maxHrAdmins: planMaxHrAdmins(t.plan),
        maxStorageMb: planMaxStorageMb(t.plan),
        isSuspended: false,
      },
    });

    await prisma.hRMSSubscription.upsert({
      where: { companyId: company.id },
      create: {
        companyId: company.id,
        plan: t.plan as any,
        status: 'ACTIVE',
        seats: planSeats(t.plan),
      },
      update: {
        plan: t.plan as any,
        status: 'ACTIVE',
        seats: planSeats(t.plan),
      },
    });

    await prisma.authUser.upsert({
      where: {
        email_companyId: { email: t.adminEmail, companyId: company.id },
      },
      create: {
        email: t.adminEmail,
        name: t.adminName,
        passwordHash,
        role: 'HR_ADMIN',
        companyId: company.id,
        isActive: true,
      },
      update: {
        name: t.adminName,
        passwordHash,
        role: 'HR_ADMIN',
        isActive: true,
      },
    });

    console.log(`✓ ${t.slug} (${t.plan}) — login ${t.adminEmail} / ${DEMO_PASSWORD}`);
  }

  console.log('\nMulti-tenant demo seed complete.');
  console.log('Open /super-admin to see plan mix, MRR, and impersonate tenants.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
