import bcrypt from 'bcryptjs';
import { prisma } from '@/lib/prisma';
import {
  DEMO_COMPANY_SLUG,
  DEMO_PASSWORD,
  DEMO_EMAILS,
  DEMO_USERS_BY_ROLE,
} from '@/lib/demo-users';
import { ensureAtsOrgIdColumn } from '@/lib/ensure-ats-org-id';

function demoPassword(): string {
  return process.env.DEMO_PASSWORD?.trim() || DEMO_PASSWORD;
}

/** True when email + password match canonical demo credentials. */
export function isDemoCredential(email: string, password: string): boolean {
  return DEMO_EMAILS.has(email.toLowerCase()) && password === demoPassword();
}

/**
 * Upsert devlumiq-demo company + all demo auth users. Safe on production — never deletes buyer data.
 */
export async function ensureDemoUsers(): Promise<string> {
  await ensureAtsOrgIdColumn();
  const hash = await bcrypt.hash(demoPassword(), 10);

  let company = await prisma.company.findFirst({
    where: { OR: [{ slug: DEMO_COMPANY_SLUG }, { isDemo: true }] },
  });

  if (!company) {
    const { defaultBillingModeForNewTenant, UNLIMITED_TENANT_LIMITS } = await import('@/lib/plans');
    const billingMode = defaultBillingModeForNewTenant();
    const unlimited = billingMode === 'SELF_HOSTED';
    company = await prisma.company.create({
      data: {
        name: 'Demo Company',
        slug: DEMO_COMPANY_SLUG,
        isDemo: true,
        billingMode,
        plan: unlimited ? UNLIMITED_TENANT_LIMITS.plan : 'FREE',
        maxEmployees: unlimited ? UNLIMITED_TENANT_LIMITS.maxEmployees : 50,
        maxHrAdmins: unlimited ? UNLIMITED_TENANT_LIMITS.maxHrAdmins : 2,
        maxStorageMb: unlimited ? UNLIMITED_TENANT_LIMITS.maxStorageMb : 1024,
        subscriptionStatus: 'ACTIVE',
      },
    });
  } else {
    company = await prisma.company.update({
      where: { id: company.id },
      data: { isDemo: true },
    });
  }

  for (const [role, meta] of Object.entries(DEMO_USERS_BY_ROLE)) {
    await prisma.authUser.upsert({
      where: { email_companyId: { email: meta.email, companyId: company.id } },
      update: {
        name: meta.name,
        role,
        passwordHash: hash,
        isActive: true,
      },
      create: {
        email: meta.email,
        name: meta.name,
        role,
        passwordHash: hash,
        companyId: company.id,
        isActive: true,
      },
    });
  }

  return company.id;
}
