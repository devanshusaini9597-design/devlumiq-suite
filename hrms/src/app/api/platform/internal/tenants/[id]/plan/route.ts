/**
 * POST /api/platform/internal/tenants/[id]/plan
 *   Body: { plan: 'FREE'|'STARTER'|'PRO'|'ENTERPRISE', grantUnlimited?: boolean }
 *
 * Service-secret protected. Manual plan override (bypasses Stripe). Flips the
 * tenant to SAAS billing and syncs seat/storage limits, OR grants SELF_HOSTED
 * unlimited entitlements. Used by the landing Platform Command Center.
 */
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { isPlatformServiceRequest } from '@/lib/platform-internal';
import { normalizePlan, planSeats, planMaxHrAdmins, planMaxStorageMb } from '@/lib/plans';
import { grantSelfHostedUnlimited, syncCompanyPlanLimits } from '@/lib/plan-gate';

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  if (!isPlatformServiceRequest(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const { id } = await params;

  const body = await request.json().catch(() => ({}));
  const grantUnlimited = body.grantUnlimited === true;
  const plan = normalizePlan(body.plan);

  const company = await prisma.company.findUnique({ where: { id }, select: { id: true, name: true, plan: true } });
  if (!company) return NextResponse.json({ error: 'Tenant not found' }, { status: 404 });

  if (grantUnlimited) {
    await grantSelfHostedUnlimited(id);
    return NextResponse.json({
      ok: true,
      companyId: id,
      companyName: company.name,
      plan: 'ENTERPRISE',
      billingMode: 'SELF_HOSTED',
      entitlementsUnlocked: true,
    });
  }

  await prisma.company.update({
    where: { id },
    data: { billingMode: 'SAAS', subscriptionStatus: 'ACTIVE', gracePeriodEndsAt: null },
  });

  const seats = planSeats(plan);
  await prisma.hRMSSubscription.upsert({
    where: { companyId: id },
    create: { companyId: id, plan: plan as any, status: 'ACTIVE', seats },
    update: { plan: plan as any, status: 'ACTIVE', seats, gracePeriodEndsAt: null },
  });

  await syncCompanyPlanLimits(id, plan);

  return NextResponse.json({
    ok: true,
    companyId: id,
    companyName: company.name,
    plan,
    billingMode: 'SAAS',
    seats,
    maxHrAdmins: planMaxHrAdmins(plan),
    maxStorageMb: planMaxStorageMb(plan),
  });
}
