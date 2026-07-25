/**
 * Per-tenant usage metering — API calls and storage snapshots.
 */
import { prisma } from './prisma';
import { planMaxApiCalls } from './plans';

function currentPeriodKey(d = new Date()): string {
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
}

export async function recordUsage(
  companyId: string,
  metric: 'api_calls' | 'storage_mb',
  increment = 1,
): Promise<void> {
  const periodKey = currentPeriodKey();
  try {
    await prisma.usageMeter.upsert({
      where: {
        companyId_metric_periodKey: { companyId, metric, periodKey },
      },
      create: { companyId, metric, periodKey, count: increment },
      update: { count: { increment } },
    });
  } catch (err) {
    // Metering must never break the request path
    console.error('[usage-meter]', err);
  }
}

/**
 * Enforce plan-tier API call quotas for SAAS tenants.
 * SELF_HOSTED / grandfathered tenants skip hard limits.
 */
export async function assertApiQuotaAvailable(
  companyId: string,
): Promise<{ ok: true } | { ok: false; status: number; error: string; limit: number; used: number }> {
  const company = await prisma.company.findUnique({
    where: { id: companyId },
    select: { plan: true, billingMode: true },
  });
  if (!company || company.billingMode !== 'SAAS') {
    return { ok: true };
  }

  const limit = planMaxApiCalls(company.plan);
  const periodKey = currentPeriodKey();
  const row = await prisma.usageMeter.findUnique({
    where: {
      companyId_metric_periodKey: { companyId, metric: 'api_calls', periodKey },
    },
  });
  const used = row?.count ?? 0;
  if (used >= limit) {
    return {
      ok: false,
      status: 429,
      error: `Monthly API quota exceeded (${used}/${limit}). Upgrade your plan or wait until next month.`,
      limit,
      used,
    };
  }
  return { ok: true };
}

/** Record usage after a successful authenticated API call (SAAS). */
export async function meterApiCall(companyId: string): Promise<void> {
  await recordUsage(companyId, 'api_calls', 1);
}

export async function getUsageSummary(companyId: string) {
  const periodKey = currentPeriodKey();
  const rows = await prisma.usageMeter.findMany({
    where: { companyId, periodKey },
  });
  const byMetric: Record<string, number> = {};
  for (const r of rows) byMetric[r.metric] = r.count;

  const company = await prisma.company.findUnique({
    where: { id: companyId },
    select: { storageUsedMb: true, maxStorageMb: true, plan: true },
  });

  const plan = company?.plan ?? 'FREE';
  return {
    periodKey,
    apiCalls: byMetric.api_calls ?? 0,
    maxApiCalls: planMaxApiCalls(plan),
    storageUsedMb: company?.storageUsedMb ?? 0,
    maxStorageMb: company?.maxStorageMb ?? 100,
    plan,
  };
}
