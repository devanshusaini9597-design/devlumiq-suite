import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAuth } from '@/lib/server-auth';
import { getUsageSummary } from '@/lib/usage-meter';
import { getCompanyPlanContext } from '@/lib/plan-gate';

/**
 * GET /api/hrms/usage
 * Tenant usage metering summary (API calls this month + storage).
 */
export async function GET(req: Request) {
  const auth = await requireAuth(req, ['SUPER_ADMIN', 'HR_ADMIN', 'HR_MANAGER']);
  if (!auth) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const [usage, planCtx] = await Promise.all([
    getUsageSummary(auth.companyId),
    getCompanyPlanContext(auth.companyId),
  ]);

  return NextResponse.json({
    ...usage,
    subscriptionStatus: planCtx?.subscriptionStatus ?? 'ACTIVE',
    gracePeriodEndsAt: planCtx?.gracePeriodEndsAt ?? null,
    accessLocked: planCtx?.accessLocked ?? false,
  });
}
