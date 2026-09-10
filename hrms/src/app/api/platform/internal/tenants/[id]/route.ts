/**
 * GET /api/platform/internal/tenants/[id]
 *
 * Service-secret protected. Full HRMS tenant detail for the Platform Command
 * Center: plan/subscription, billing mode, usage counts, storage, and
 * per-tenant module kill-switch state.
 */
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { isPlatformServiceRequest } from '@/lib/platform-internal';
import { TOGGLEABLE_MODULES, parseDisabledModules, planHasFeature, normalizePlan } from '@/lib/plans';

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
      atsOrgId: true,
      isSuspended: true,
      suspendedAt: true,
      plan: true,
      billingMode: true,
      subscriptionStatus: true,
      maxEmployees: true,
      maxHrAdmins: true,
      maxStorageMb: true,
      storageUsedMb: true,
      gracePeriodEndsAt: true,
      disabledModulesJson: true,
      createdAt: true,
      Subscription: true,
    },
  });
  if (!company) return NextResponse.json({ error: 'Tenant not found' }, { status: 404 });

  const [users, activeUsers, employees] = await Promise.all([
    prisma.authUser.count({ where: { companyId: id } }),
    prisma.authUser.count({ where: { companyId: id, isActive: true } }),
    prisma.employee.count({ where: { companyId: id } }),
  ]);

  const disabled = parseDisabledModules(company.disabledModulesJson);
  const planKey = normalizePlan(company.plan);

  const modules = TOGGLEABLE_MODULES.map((feature) => ({
    module: feature,
    inPlan: planHasFeature(planKey, feature),
    enabled: !disabled.includes(feature),
  }));

  return NextResponse.json({
    app: 'HRMS',
    companyId: company.id,
    name: company.name,
    slug: company.slug,
    atsOrgId: company.atsOrgId,
    isSuspended: company.isSuspended,
    suspendedAt: company.suspendedAt?.toISOString() ?? null,
    createdAt: company.createdAt.toISOString(),
    plan: company.plan,
    billingMode: company.billingMode,
    subscriptionStatus: company.subscriptionStatus,
    limits: {
      maxEmployees: company.maxEmployees,
      maxHrAdmins: company.maxHrAdmins,
      maxStorageMb: company.maxStorageMb,
      maxUsers: company.maxHrAdmins,
      storageUsedMb: company.storageUsedMb,
    },
    gracePeriodEndsAt: company.gracePeriodEndsAt?.toISOString() ?? null,
    subscription: company.Subscription
      ? {
          plan: company.Subscription.plan,
          status: company.Subscription.status,
          seats: company.Subscription.seats,
          stripeCustomerId: company.Subscription.stripeCustomerId,
          stripeSubId: company.Subscription.stripeSubId,
          currentPeriodEnd: company.Subscription.currentPeriodEnd?.toISOString() ?? null,
          cancelAtPeriodEnd: company.Subscription.cancelAtPeriodEnd,
        }
      : null,
    usage: { users, activeUsers, employees },
    modules,
  });
}
