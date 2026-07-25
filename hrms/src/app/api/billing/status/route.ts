import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAuth } from '@/lib/server-auth';
import { isStripeConfigured } from '@/lib/stripe';
import { getCompanyPlanContext } from '@/lib/plan-gate';
import { planSeats, planMaxHrAdmins, planMaxStorageMb, normalizePlan } from '@/lib/plans';

/**
 * GET /api/billing/status
 * Returns current subscription plan and limits for the authenticated company.
 */
export async function GET(req: NextRequest) {
  const auth = await requireAuth(req);
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const [sub, ctx, employeeCount, hrAdminCount, company] = await Promise.all([
    prisma.hRMSSubscription.findUnique({
      where: { companyId: auth.companyId },
      select: {
        plan: true,
        status: true,
        seats: true,
        currentPeriodEnd: true,
        cancelAtPeriodEnd: true,
        gracePeriodEndsAt: true,
      },
    }),
    getCompanyPlanContext(auth.companyId),
    prisma.employee.count({ where: { companyId: auth.companyId } }),
    prisma.authUser.count({
      where: { companyId: auth.companyId, role: 'HR_ADMIN', isActive: true },
    }),
    prisma.company.findUnique({
      where: { id: auth.companyId },
      select: { isDemo: true },
    }),
  ]);

  const plan = ctx?.plan ?? normalizePlan(sub?.plan ?? 'FREE');
  const unlocked = ctx?.entitlementsUnlocked ?? true;

  return NextResponse.json({
    plan,
    billingMode: ctx?.billingMode ?? 'SELF_HOSTED',
    entitlementsUnlocked: unlocked,
    status: unlocked ? 'ACTIVE' : (sub?.status ?? ctx?.subscriptionStatus ?? 'ACTIVE'),
    seats: unlocked ? (ctx?.maxEmployees ?? 9999) : (sub?.seats ?? companyMax(ctx?.maxEmployees, plan)),
    usedSeats: employeeCount,
    maxHrAdmins: ctx?.maxHrAdmins ?? planMaxHrAdmins(plan),
    usedHrAdmins: hrAdminCount,
    maxStorageMb: ctx?.maxStorageMb ?? planMaxStorageMb(plan),
    storageUsedMb: ctx?.storageUsedMb ?? 0,
    gracePeriodEndsAt: unlocked ? null : (sub?.gracePeriodEndsAt ?? ctx?.gracePeriodEndsAt ?? null),
    currentPeriodEnd: sub?.currentPeriodEnd ?? null,
    cancelAtPeriodEnd: sub?.cancelAtPeriodEnd ?? false,
    isDemo: company?.isDemo ?? false,
    stripeConfigured: isStripeConfigured(),
    prices: {
      starter: process.env.STRIPE_HRMS_PRICE_STARTER ?? process.env.STRIPE_PRICE_STARTER ?? null,
      pro: process.env.STRIPE_HRMS_PRICE_PRO ?? process.env.STRIPE_PRICE_PRO ?? null,
      enterprise: process.env.STRIPE_HRMS_PRICE_ENTERPRISE ?? process.env.STRIPE_PRICE_ENTERPRISE ?? null,
    },
  });
}

function companyMax(max: number | undefined, plan: string) {
  if (max && max > 0) return max;
  return planSeats(plan);
}
