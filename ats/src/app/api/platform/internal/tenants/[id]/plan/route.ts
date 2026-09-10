/**
 * POST /api/platform/internal/tenants/[id]/plan
 *   Body: { plan: 'FREE'|'STARTER'|'PRO'|'ENTERPRISE' }
 *
 * Service-secret protected. Manual plan override for support/sales cases
 * (bypasses Stripe checkout). Updates the tenant Subscription and seat count
 * to match the chosen plan. Used by the landing Platform Command Center.
 */
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { isPlatformServiceRequest } from '@/lib/platform-internal';
import { PLAN_LIMITS, PlanId } from '@/lib/plan-limits';

const VALID: PlanId[] = ['FREE', 'STARTER', 'PRO', 'ENTERPRISE'];

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  if (!isPlatformServiceRequest(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const { id } = await params;

  const body = await request.json().catch(() => ({}));
  const plan = String(body.plan || '').toUpperCase() as PlanId;
  if (!VALID.includes(plan)) {
    return NextResponse.json({ error: `Invalid plan. Valid: ${VALID.join(', ')}` }, { status: 400 });
  }

  const company = await prisma.company.findUnique({ where: { id }, select: { id: true, name: true } });
  if (!company) return NextResponse.json({ error: 'Tenant not found' }, { status: 404 });

  const seatsLimit = PLAN_LIMITS[plan].seats;
  const seats = seatsLimit === -1 ? 999999 : seatsLimit;

  const sub = await prisma.subscription.upsert({
    where: { organizationId: id },
    update: { plan, status: 'ACTIVE', seats },
    create: { organizationId: id, plan, status: 'ACTIVE', seats },
    select: { plan: true, status: true, seats: true },
  });

  return NextResponse.json({ ok: true, companyId: id, companyName: company.name, ...sub });
}
