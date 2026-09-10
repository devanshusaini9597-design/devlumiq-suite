/**
 * GET /api/platform/internal/tenants/[id]
 *
 * Service-secret protected. Full ATS tenant detail for the Platform Command
 * Center drawer: plan/subscription, usage counts, seat/billing status, and
 * per-module enablement state.
 */
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { isPlatformServiceRequest } from '@/lib/platform-internal';
import { ALL_MODULES } from '@/lib/modules';
import { PLAN_LIMITS, PlanId } from '@/lib/plan-limits';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  if (!isPlatformServiceRequest(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { id } = await params;

  const company = await prisma.company.findUnique({
    where: { id },
    select: {
      id: true,
      name: true,
      slug: true,
      isSuspended: true,
      suspendedAt: true,
      createdAt: true,
      subscription: true,
    },
  });

  if (!company) {
    return NextResponse.json({ error: 'Tenant not found' }, { status: 404 });
  }

  const [users, activeUsers, jobs, candidates, moduleRows] = await Promise.all([
    prisma.user.count({ where: { organizationId: id } }),
    prisma.user.count({ where: { organizationId: id, isActive: true } }),
    prisma.job.count({ where: { companyId: id, deletedAt: null } }),
    prisma.candidate.count({ where: { organizationId: id, deletedAt: null } }),
    prisma.tenantModule.findMany({ where: { companyId: id }, select: { module: true, enabled: true } }),
  ]);

  const moduleMap = Object.fromEntries(moduleRows.map((r) => [r.module, r.enabled]));
  const modules = ALL_MODULES.map((m) => ({ module: m, enabled: moduleMap[m] ?? true }));

  const plan = (company.subscription?.plan ?? 'FREE') as PlanId;

  return NextResponse.json({
    app: 'ATS',
    orgId: company.id,
    name: company.name,
    slug: company.slug,
    isSuspended: company.isSuspended,
    suspendedAt: company.suspendedAt?.toISOString() ?? null,
    createdAt: company.createdAt.toISOString(),
    plan,
    limits: PLAN_LIMITS[plan] ?? null,
    subscription: company.subscription
      ? {
          plan: company.subscription.plan,
          status: company.subscription.status,
          seats: company.subscription.seats,
          stripeCustomerId: company.subscription.stripeCustomerId,
          stripeSubId: company.subscription.stripeSubId,
          currentPeriodEnd: company.subscription.currentPeriodEnd?.toISOString() ?? null,
          cancelAtPeriodEnd: company.subscription.cancelAtPeriodEnd,
        }
      : null,
    usage: { users, activeUsers, jobs, candidates },
    modules,
  });
}
