/**
 * GET /api/super-admin/stats
 *
 * Platform-level usage statistics including MRR and churn overview.
 */
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireSuperAdmin } from '@/lib/server-auth';
import { PLANS, type PlanKey } from '@/lib/plans';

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
    activeSubs,
    canceledLast30d,
    pastDueCount,
    payingAtStartOfPeriod,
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
    prisma.hRMSSubscription.findMany({
      where: { status: { in: ['ACTIVE', 'TRIALING', 'PAST_DUE'] }, plan: { not: 'FREE' } },
      select: { plan: true, status: true },
    }),
    prisma.hRMSSubscription.count({
      where: {
        status: 'CANCELED',
        updatedAt: { gte: thirtyDaysAgo },
        plan: { not: 'FREE' },
      },
    }),
    prisma.hRMSSubscription.count({ where: { status: 'PAST_DUE' } }),
    // Approximate "paying base" 30d ago: current paying + canceled in last 30d
    prisma.hRMSSubscription.count({
      where: {
        OR: [
          { status: { in: ['ACTIVE', 'TRIALING', 'PAST_DUE'] }, plan: { not: 'FREE' } },
          { status: 'CANCELED', updatedAt: { gte: thirtyDaysAgo }, plan: { not: 'FREE' } },
        ],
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

  const tenantsWithSub = (Object.values(planCounts) as number[]).reduce((a, b) => a + b, 0);
  planCounts['FREE'] = ((planCounts['FREE'] as number) ?? 0) + (totalTenants - (tenantsWithSub as number));

  // MRR from active (non-free) subscriptions using list prices
  let mrr = 0;
  const mrrByPlan: Record<string, number> = { STARTER: 0, PRO: 0, ENTERPRISE: 0 };
  for (const sub of activeSubs) {
    const key = sub.plan as PlanKey;
    if (key === 'FREE') continue;
    const price = PLANS[key]?.price ?? 0;
    mrr += price;
    if (key in mrrByPlan) mrrByPlan[key] += price;
  }

  const churnRate =
    payingAtStartOfPeriod > 0
      ? Math.round((canceledLast30d / payingAtStartOfPeriod) * 1000) / 10
      : 0;

  return NextResponse.json({
    overview: {
      totalTenants,
      activeTenants,
      suspendedTenants,
      newTenantsLast30d,
      newTenantsLast7d,
      totalUsers,
      totalEmployees,
      mrr,
      arr: mrr * 12,
      churnRate30d: churnRate,
      canceledLast30d,
      pastDueCount,
      payingTenants: activeSubs.length,
    },
    mrrByPlan,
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
