/**
 * GET /api/super-admin/stats
 *
 * Platform-level usage statistics for the HRMS Super Admin dashboard.
 * Returns tenant counts, plan distribution, recent signups, and activity.
 */
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireSuperAdmin } from '@/lib/server-auth';

export async function GET(req: Request) {
  const auth = await requireSuperAdmin(req);
  if (!auth) {
    return NextResponse.json({ error: 'Forbidden: Super Admin only' }, { status: 403 });
  }

  const now = new Date();
  const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
  const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

  const [
    totalTenants,
    activeTenants,
    suspendedTenants,
    newTenantsLast30d,
    newTenantsLast7d,
    totalUsers,
    totalEmployees,
    planDistribution,
    recentTenants,
  ] = await Promise.all([
    prisma.company.count(),
    prisma.company.count({ where: { isSuspended: false } }),
    prisma.company.count({ where: { isSuspended: true } }),
    prisma.company.count({ where: { createdAt: { gte: thirtyDaysAgo } } }),
    prisma.company.count({ where: { createdAt: { gte: sevenDaysAgo } } }),
    prisma.authUser.count(),
    prisma.employee.count(),
    prisma.hRMSSubscription.groupBy({
      by: ['plan'],
      _count: { plan: true },
    }),
    prisma.company.findMany({
      take: 5,
      orderBy: { createdAt: 'desc' },
      include: {
        Subscription: { select: { plan: true } },
        _count: { select: { users: true } },
      },
    }),
  ]);

  const planCounts = planDistribution.reduce(
    (acc: Record<string, number>, row) => {
      acc[String(row.plan)] = row._count.plan;
      return acc;
    },
    {} as Record<string, number>,
  );

  // Tenants without an HRMSSubscription record default to FREE
  const tenantsWithSub = (Object.values(planCounts) as number[]).reduce((a, b) => a + b, 0);
  planCounts['FREE'] = ((planCounts['FREE'] as number) ?? 0) + (totalTenants - (tenantsWithSub as number));

  return NextResponse.json({
    overview: {
      totalTenants,
      activeTenants,
      suspendedTenants,
      newTenantsLast30d,
      newTenantsLast7d,
      totalUsers,
      totalEmployees,
    },
    planDistribution: {
      FREE: planCounts['FREE'] ?? 0,
      STARTER: planCounts['STARTER'] ?? 0,
      PRO: planCounts['PRO'] ?? 0,
      ENTERPRISE: planCounts['ENTERPRISE'] ?? 0,
    },
    recentTenants: recentTenants.map((c) => ({
      id: c.id,
      name: c.name,
      slug: c.slug,
      plan: c.Subscription?.plan ?? c.plan ?? 'FREE',
      users: c._count.users,
      createdAt: c.createdAt,
      isSuspended: c.isSuspended,
    })),
  });
}
