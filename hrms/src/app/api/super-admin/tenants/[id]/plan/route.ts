import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireSuperAdmin } from '@/lib/server-auth';
import { normalizePlan, planSeats, planMaxHrAdmins, planMaxStorageMb } from '@/lib/plans';
import { grantSelfHostedUnlimited, syncCompanyPlanLimits } from '@/lib/plan-gate';

/**
 * PATCH /api/super-admin/tenants/[id]/plan
 * Manual plan override for support cases (bypasses Stripe).
 * Body: {
 *   plan: 'FREE'|'STARTER'|'PRO'|'ENTERPRISE',
 *   reason?: string,
 *   grantUnlimited?: boolean  // SELF_HOSTED full access — use for Codester / legacy buyers
 * }
 */
export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const auth = await requireSuperAdmin(req);
  if (!auth) {
    return NextResponse.json({ error: 'Forbidden: Super Admin only' }, { status: 403 });
  }

  const { id } = await params;
  const body = await req.json().catch(() => ({}));
  const plan = normalizePlan(body.plan);
  const reason = typeof body.reason === 'string' ? body.reason.slice(0, 500) : null;
  const grantUnlimited = body.grantUnlimited === true;

  const company = await prisma.company.findUnique({ where: { id } });
  if (!company) {
    return NextResponse.json({ error: 'Tenant not found' }, { status: 404 });
  }

  if (grantUnlimited) {
    await grantSelfHostedUnlimited(id);
    await prisma.platformAuditLog.create({
      data: {
        action: 'plan_override_unlimited',
        performedBy: auth.authUser.id,
        targetCompanyId: id,
        metadata: JSON.stringify({ from: company.plan, reason }),
      },
    });
    return NextResponse.json({
      message: 'Tenant granted SELF_HOSTED unlimited entitlements',
      plan: 'ENTERPRISE',
      billingMode: 'SELF_HOSTED',
      entitlementsUnlocked: true,
    });
  }

  await prisma.company.update({
    where: { id },
    data: {
      billingMode: 'SAAS',
      subscriptionStatus: 'ACTIVE',
      gracePeriodEndsAt: null,
    },
  });

  const seats = planSeats(plan);

  await prisma.hRMSSubscription.upsert({
    where: { companyId: id },
    create: {
      companyId: id,
      plan: plan as any,
      status: 'ACTIVE',
      seats,
    },
    update: {
      plan: plan as any,
      status: 'ACTIVE',
      seats,
      gracePeriodEndsAt: null,
    },
  });

  await syncCompanyPlanLimits(id, plan);

  await prisma.platformAuditLog.create({
    data: {
      action: 'plan_override',
      performedBy: auth.authUser.id,
      targetCompanyId: id,
      metadata: JSON.stringify({
        from: company.plan,
        to: plan,
        billingMode: 'SAAS',
        reason,
      }),
    },
  });

  return NextResponse.json({
    message: `Plan overridden to ${plan} (SAAS)`,
    plan,
    seats,
    maxHrAdmins: planMaxHrAdmins(plan),
    maxStorageMb: planMaxStorageMb(plan),
    billingMode: 'SAAS',
  });
}
