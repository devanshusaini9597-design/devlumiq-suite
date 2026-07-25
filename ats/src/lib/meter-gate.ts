/**
 * Shared AI/SMS quota gate for route handlers.
 */
import { NextResponse } from 'next/server';
import { assertQuota, meterAndReport, type UsageMetric } from '@/lib/usage-meter';

export async function requireMeterQuota(
  organizationId: string | null | undefined,
  metric: UsageMetric,
): Promise<NextResponse | null> {
  if (!organizationId) return null;
  const quota = await assertQuota(organizationId, metric);
  if (!quota.ok) {
    return NextResponse.json(
      {
        error: quota.error,
        code: 'USAGE_QUOTA_EXCEEDED',
        used: quota.used,
        limit: quota.limit,
      },
      { status: quota.status },
    );
  }
  return null;
}

export async function recordMeteredSuccess(
  organizationId: string | null | undefined,
  metric: UsageMetric,
): Promise<void> {
  if (!organizationId) return;
  await meterAndReport(organizationId, metric, 1);
}
