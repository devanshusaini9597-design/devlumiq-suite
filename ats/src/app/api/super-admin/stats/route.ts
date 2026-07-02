/**
 * GET /api/super-admin/stats
 *
 * Platform-level usage statistics for the Super Admin dashboard.
 * Returns tenant counts, plan distribution, recent signups, and activity.
 */
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { withSuperAdmin } from '@/lib/with-permission';

export const GET = withSuperAdmin(async () => {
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
    totalJobs,
    totalCandidates,
    planDistribution,
    recentTenants,
  ] = await Promise.all([
    prisma.company.count(),
    prisma.company.count({ where: { isSuspended: false } }),
    prisma.company.count({ where: { isSuspended: true } }),
    prisma.company.count({ where: { createdAt: { gte: thirtyDaysAgo } } }),
    prisma.company.count({ where: { createdAt: { gte: sevenDaysAgo } } }),
    prisma.user.count(),
    prisma.job.count(),
    prisma.candidate.count(),
    prisma.subscription.groupBy({
      by: ['plan'],
      _count: { plan: true },
    }),
    prisma.company.findMany({
      take: 5,
      orderBy: { createdAt: 'desc' },
      include: {
        subscription: { select: { plan: true } },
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

  // Tenants without a Subscription record default to FREE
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
      totalJobs,
      totalCandidates,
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
      plan: c.subscription?.plan ?? 'FREE',
      users: c._count.users,
      createdAt: c.createdAt,
      isSuspended: c.isSuspended,
    })),
  });
});
