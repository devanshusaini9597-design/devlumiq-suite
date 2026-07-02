import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAuth } from '@/lib/server-auth';
import { isStripeConfigured } from '@/lib/stripe';

/**
 * GET /api/billing/status
 * Returns current subscription plan and limits for the authenticated company.
 */
export async function GET(req: NextRequest) {
  const auth = await requireAuth(req);
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const sub = await prisma.hRMSSubscription.findUnique({
    where: { companyId: auth.companyId },
    select: {
      plan: true,
      status: true,
      seats: true,
      currentPeriodEnd: true,
      cancelAtPeriodEnd: true,
    },
  });

  const employeeCount = await prisma.employee.count({
    where: { companyId: auth.companyId },
  });

  return NextResponse.json({
    plan: sub?.plan ?? 'FREE',
    status: sub?.status ?? 'ACTIVE',
    seats: sub?.seats ?? 10,
    usedSeats: employeeCount,
    currentPeriodEnd: sub?.currentPeriodEnd ?? null,
    cancelAtPeriodEnd: sub?.cancelAtPeriodEnd ?? false,
    stripeConfigured: isStripeConfigured(),
    prices: {
      starter: process.env.STRIPE_HRMS_PRICE_STARTER ?? process.env.STRIPE_PRICE_STARTER ?? null,
      pro: process.env.STRIPE_HRMS_PRICE_PRO ?? process.env.STRIPE_PRICE_PRO ?? null,
      enterprise: process.env.STRIPE_HRMS_PRICE_ENTERPRISE ?? process.env.STRIPE_PRICE_ENTERPRISE ?? null,
    },
  });
}
