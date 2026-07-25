/**
 * Per-tenant usage metering — AI calls, SMS, API — with optional Stripe usage reports.
 */
import { prisma } from '@/lib/prisma';
import type { PlanId } from '@/lib/plan-limits';
import { logger } from '@/lib/logger';

export type UsageMetric = 'ai_calls' | 'sms_sends' | 'api_calls';

/** Monthly included quotas. -1 = unlimited. Soft overage allowed on PRO+ when Stripe meters configured. */
export const METER_QUOTAS: Record<PlanId, Record<UsageMetric, number>> = {
  FREE: { ai_calls: 0, sms_sends: 0, api_calls: 100 },
  STARTER: { ai_calls: 100, sms_sends: 50, api_calls: 1000 },
  PRO: { ai_calls: 1000, sms_sends: 500, api_calls: 10000 },
  ENTERPRISE: { ai_calls: -1, sms_sends: -1, api_calls: -1 },
};

export function currentPeriodKey(d = new Date()): string {
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
}

async function getOrgPlan(organizationId: string): Promise<PlanId> {
  const sub = await prisma.subscription.findUnique({
    where: { organizationId },
    select: { plan: true },
  });
  return (sub?.plan as PlanId) || 'FREE';
}

export async function recordUsage(
  organizationId: string,
  metric: UsageMetric,
  increment = 1,
): Promise<void> {
  const periodKey = currentPeriodKey();
  try {
    await prisma.usageMeter.upsert({
      where: {
        organizationId_metric_periodKey: { organizationId, metric, periodKey },
      },
      create: { organizationId, metric, periodKey, count: increment },
      update: { count: { increment } },
    });
  } catch (err) {
    logger.error('usage-meter.record_failed', {
      organizationId,
      metric,
      error: err instanceof Error ? err.message : String(err),
    });
  }
}

export async function getMetricCount(
  organizationId: string,
  metric: UsageMetric,
): Promise<number> {
  const periodKey = currentPeriodKey();
  const row = await prisma.usageMeter.findUnique({
    where: {
      organizationId_metric_periodKey: { organizationId, metric, periodKey },
    },
  });
  return row?.count ?? 0;
}

/**
 * Assert quota before consuming. FREE/STARTER hard-block at limit.
 * PRO/ENTERPRISE: ENTERPRISE unlimited; PRO allows overage (report to Stripe) but still tracks.
 */
export async function assertQuota(
  organizationId: string,
  metric: UsageMetric,
): Promise<
  | { ok: true; plan: PlanId; used: number; limit: number }
  | { ok: false; status: number; error: string; plan: PlanId; used: number; limit: number }
> {
  const plan = await getOrgPlan(organizationId);
  const limit = METER_QUOTAS[plan][metric];
  const used = await getMetricCount(organizationId, metric);

  if (limit === -1) {
    return { ok: true, plan, used, limit };
  }

  // Hard block FREE always; STARTER hard block; PRO soft-allow overage for metered billing
  const hardBlock = plan === 'FREE' || plan === 'STARTER';
  if (used >= limit && hardBlock) {
    return {
      ok: false,
      status: 429,
      error: `Monthly ${metric.replace('_', ' ')} quota exceeded (${used}/${limit}). Upgrade your plan.`,
      plan,
      used,
      limit,
    };
  }

  return { ok: true, plan, used, limit };
}

/** Report a single usage unit to Stripe when meter price / sub configured. Fail-open. */
export async function reportStripeUsage(
  organizationId: string,
  metric: UsageMetric,
  quantity = 1,
): Promise<void> {
  try {
    const secret = process.env.STRIPE_SECRET_KEY ?? '';
    const meterPriceEnv =
      metric === 'ai_calls'
        ? process.env.STRIPE_METER_AI_PRICE_ID
        : metric === 'sms_sends'
          ? process.env.STRIPE_METER_SMS_PRICE_ID
          : process.env.STRIPE_METER_API_PRICE_ID;

    if (!secret || !meterPriceEnv) return;

    const sub = await prisma.subscription.findUnique({
      where: { organizationId },
      select: { stripeSubId: true },
    });
    if (!sub?.stripeSubId) return;

    const subRes = await fetch(
      `https://api.stripe.com/v1/subscriptions/${sub.stripeSubId}?expand[]=items.data.price`,
      { headers: { Authorization: `Bearer ${secret}` } },
    );
    const stripeSub = await subRes.json();
    if (!subRes.ok) {
      logger.info('usage-meter.stripe_sub_error', { organizationId, error: stripeSub?.error?.message });
      return;
    }

    const item = (stripeSub.items?.data || []).find(
      (i: { price?: { id?: string; lookup_key?: string } }) =>
        i.price?.id === meterPriceEnv || i.price?.lookup_key === meterPriceEnv,
    );
    if (!item?.id) {
      logger.info('usage-meter.stripe_item_missing', { organizationId, metric, meterPriceEnv });
      return;
    }

    const body = new URLSearchParams({
      quantity: String(quantity),
      timestamp: String(Math.floor(Date.now() / 1000)),
      action: 'increment',
    });
    const usageRes = await fetch(
      `https://api.stripe.com/v1/subscription_items/${item.id}/usage_records`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${secret}`,
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: body.toString(),
      },
    );
    if (!usageRes.ok) {
      const err = await usageRes.json().catch(() => ({}));
      logger.error('usage-meter.stripe_usage_failed', {
        organizationId,
        metric,
        error: err?.error?.message || usageRes.status,
      });
    }
  } catch (err) {
    logger.error('usage-meter.stripe_report_failed', {
      organizationId,
      metric,
      error: err instanceof Error ? err.message : String(err),
    });
  }
}

function meterPriceId(metric: UsageMetric): string {
  if (metric === 'ai_calls') return process.env.STRIPE_METER_AI_PRICE_ID || '';
  if (metric === 'sms_sends') return process.env.STRIPE_METER_SMS_PRICE_ID || '';
  return process.env.STRIPE_METER_API_PRICE_ID || '';
}

/** Record + report to Stripe when metered prices are attached (PRO+ always; overage otherwise). */
export async function meterAndReport(
  organizationId: string,
  metric: UsageMetric,
  increment = 1,
): Promise<void> {
  await recordUsage(organizationId, metric, increment);
  const plan = await getOrgPlan(organizationId);
  const limit = METER_QUOTAS[plan][metric];
  const used = await getMetricCount(organizationId, metric);
  const priceId = meterPriceId(metric);
  const reportAll = process.env.STRIPE_METER_REPORT_ALL === 'true';
  const proMeter = Boolean(priceId) && (plan === 'PRO' || plan === 'ENTERPRISE');
  const overage = limit !== -1 && used > limit;

  if (priceId && (reportAll || proMeter || overage)) {
    await reportStripeUsage(organizationId, metric, increment);
  }
}

export async function getUsageSummary(organizationId: string) {
  const periodKey = currentPeriodKey();
  const plan = await getOrgPlan(organizationId);
  const rows = await prisma.usageMeter.findMany({
    where: { organizationId, periodKey },
  });
  const byMetric: Record<string, number> = {};
  for (const r of rows) byMetric[r.metric] = r.count;

  const sub = await prisma.subscription.findUnique({
    where: { organizationId },
    select: { stripeSubId: true },
  });

  return {
    periodKey,
    plan,
    quotas: METER_QUOTAS[plan],
    usage: {
      ai_calls: byMetric.ai_calls ?? 0,
      sms_sends: byMetric.sms_sends ?? 0,
      api_calls: byMetric.api_calls ?? 0,
    },
    stripe: {
      hasSubscription: Boolean(sub?.stripeSubId),
      metersConfigured: {
        ai_calls: Boolean(process.env.STRIPE_METER_AI_PRICE_ID),
        sms_sends: Boolean(process.env.STRIPE_METER_SMS_PRICE_ID),
        api_calls: Boolean(process.env.STRIPE_METER_API_PRICE_ID),
      },
      reportAll: process.env.STRIPE_METER_REPORT_ALL === 'true',
    },
  };
}
