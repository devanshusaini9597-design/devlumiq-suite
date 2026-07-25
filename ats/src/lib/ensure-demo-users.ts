import bcrypt from 'bcryptjs';
import { prisma } from '@/lib/prisma';
import {
  DEMO_COMPANY_SLUG,
  DEMO_PASSWORD,
  DEMO_EMAILS,
  DEMO_USERS_BY_ROLE,
  type DemoRole,
} from '@/lib/demo-users';

function demoPassword(): string {
  return process.env.DEMO_PASSWORD?.trim() || DEMO_PASSWORD;
}

/** True when email + password match canonical demo credentials. */
export function isDemoCredential(email: string, password: string): boolean {
  return DEMO_EMAILS.has(email.toLowerCase()) && password === demoPassword();
}

/**
 * Upsert devlumiq-demo org + all demo users. Safe on production — never deletes buyer data.
 * Returns company id after upsert.
 */
export async function ensureDemoUsers(): Promise<string> {
  const hash = await bcrypt.hash(demoPassword(), 12);

  const company = await prisma.company.upsert({
    where: { slug: DEMO_COMPANY_SLUG },
    update: { isDemo: true },
    create: {
      name: 'DevLumiq',
      slug: DEMO_COMPANY_SLUG,
      isDemo: true,
      isPublished: true,
    },
  });

  for (const role of Object.keys(DEMO_USERS_BY_ROLE) as DemoRole[]) {
    const meta = DEMO_USERS_BY_ROLE[role];
    await prisma.user.upsert({
      where: { email: meta.email },
      update: {
        name: meta.name,
        role,
        password: hash,
        organizationId: company.id,
        isActive: true,
        isEmailVerified: true,
      },
      create: {
        name: meta.name,
        email: meta.email,
        role,
        password: hash,
        organizationId: company.id,
        isActive: true,
        isEmailVerified: true,
      },
    });
  }

  return company.id;
}
