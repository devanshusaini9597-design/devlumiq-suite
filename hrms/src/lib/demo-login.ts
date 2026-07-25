import { prisma } from '@/lib/prisma';
import {
  DEMO_COMPANY_SLUG,
  DEMO_USERS_BY_ROLE,
  type HrmsDemoRole,
} from '@/lib/demo-users';
import { COMPANY_AUTH_SELECT, ensureAtsOrgIdColumn } from '@/lib/ensure-ats-org-id';

export type HrmsDemoUserRecord = {
  id: string;
  role: HrmsDemoRole;
  email: string;
  name: string;
};

export type DemoWorkforcePreview = {
  totalEmployees: number;
  presentToday: number;
  onLeave: number;
  openRoles: number;
  newHiresThisMonth: number;
};

/** Look up a seeded demo AuthUser in the database by role code. */
export async function findDemoAuthUserByRole(role: string) {
  const meta = DEMO_USERS_BY_ROLE[role as HrmsDemoRole];
  if (!meta) return null;

  await ensureAtsOrgIdColumn();

  return prisma.authUser.findFirst({
    where: {
      email: meta.email,
      isActive: true,
      company: {
        OR: [{ slug: DEMO_COMPANY_SLUG }, { isDemo: true }],
      },
    },
    include: { company: { select: COMPANY_AUTH_SELECT } },
  });
}

/** List canonical demo roles backed by real DB rows (for login page). */
export async function listDemoUsersFromDb(): Promise<HrmsDemoUserRecord[]> {
  await ensureAtsOrgIdColumn();
  const roles = Object.keys(DEMO_USERS_BY_ROLE) as HrmsDemoRole[];
  const company = await prisma.company.findFirst({
    where: { OR: [{ slug: DEMO_COMPANY_SLUG }, { isDemo: true }] },
    select: { id: true },
  });
  if (!company) return [];

  const dbUsers = await prisma.authUser.findMany({
    where: {
      companyId: company.id,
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

/** Real workforce snapshot from the seeded demo company (login page preview). */
export async function getDemoWorkforcePreview(): Promise<DemoWorkforcePreview | null> {
  await ensureAtsOrgIdColumn();
  const company = await prisma.company.findFirst({
    where: { OR: [{ slug: DEMO_COMPANY_SLUG }, { isDemo: true }] },
    select: { id: true },
  });
  if (!company) return null;

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const endOfToday = new Date(today);
  endOfToday.setHours(23, 59, 59, 999);
  const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);

  const [totalEmployees, presentToday, onLeave, openRoles, newHiresThisMonth] = await Promise.all([
    prisma.employee.count({
      where: { companyId: company.id, employmentStatus: 'ACTIVE' },
    }),
    prisma.attendance.count({
      where: {
        companyId: company.id,
        date: { gte: today, lte: endOfToday },
        status: { in: ['PRESENT', 'WORK_FROM_HOME', 'HALF_DAY'] },
      },
    }),
    prisma.leaveRequest.count({
      where: {
        companyId: company.id,
        status: 'APPROVED',
        startDate: { lte: endOfToday },
        endDate: { gte: today },
      },
    }),
    prisma.internalJobPosting.count({
      where: { companyId: company.id, status: 'ACTIVE' },
    }),
    prisma.employee.count({
      where: {
        companyId: company.id,
        employmentStatus: 'ACTIVE',
        dateOfJoining: { gte: startOfMonth },
      },
    }),
  ]);

  return { totalEmployees, presentToday, onLeave, openRoles, newHiresThisMonth };
}
