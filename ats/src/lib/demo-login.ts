import { prisma } from '@/lib/prisma';
import {
  DEMO_COMPANY_SLUG,
  DEMO_USERS_BY_ROLE,
  type DemoRole,
} from '@/lib/demo-users';

export type DemoUserRecord = {
  id: string;
  role: DemoRole;
  email: string;
  name: string;
};

/** Look up a seeded demo user in the database by role code. */
export async function findDemoUserByRole(role: string) {
  const meta = DEMO_USERS_BY_ROLE[role as DemoRole];
  if (!meta) return null;

  return prisma.user.findFirst({
    where: {
      email: meta.email,
      isActive: true,
      organization: {
        OR: [{ slug: DEMO_COMPANY_SLUG }, { isDemo: true }],
      },
    },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      tokenVersion: true,
      organizationId: true,
      organization: { select: { id: true, isDemo: true, name: true } },
    },
  });
}

/** List canonical demo roles backed by real DB rows (for login page). */
export async function listDemoUsersFromDb(): Promise<DemoUserRecord[]> {
  const roles = Object.keys(DEMO_USERS_BY_ROLE) as DemoRole[];
  const company = await prisma.company.findFirst({
    where: { OR: [{ slug: DEMO_COMPANY_SLUG }, { isDemo: true }] },
    select: { id: true },
  });
  if (!company) return [];

  const dbUsers = await prisma.user.findMany({
    where: {
      organizationId: company.id,
      isActive: true,
      role: { in: roles },
    },
    select: { id: true, name: true, email: true, role: true },
  });

  return roles.flatMap((role) => {
    const meta = DEMO_USERS_BY_ROLE[role];
    const match =
      dbUsers.find((u) => u.email.toLowerCase() === meta.email.toLowerCase()) ??
      dbUsers.find((u) => u.role === role);
    if (!match) return [];
    return [{ id: match.id, role, email: match.email, name: match.name }];
  });
}
