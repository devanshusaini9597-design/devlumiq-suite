/**
 * Stripe webhook for suite (ATS + HRMS) bundle subscriptions.
 * Point Stripe to: https://workflow.mk/api/platform/billing/webhook
 */
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/blog-db';
import UnifiedBillingManager, { type BundlePlan } from '@/lib/unified-billing';

export const runtime = 'nodejs';

const billingManager = new UnifiedBillingManager();

export async function POST(request: NextRequest) {
  const signature = request.headers.get('stripe-signature');
  if (!signature) {
    return NextResponse.json({ error: 'Missing stripe-signature' }, { status: 400 });
  }

  const payload = Buffer.from(await request.arrayBuffer());

  try {
    const result = await billingManager.handleWebhook(payload, signature);
    const tenantId = result.tenantId;
    const plan = result.subscription?.plan as BundlePlan | undefined;

    if (tenantId && result.event === 'subscription_created' && plan) {
      await prisma.platformTenant
        .update({
          where: { id: tenantId },
          data: {
            atsPlan: plan,
            hrmsPlan: plan,
          },
        })
        .catch((err) => console.error('[bundle-webhook] tenant update failed', err));

      await billingManager.syncToApps(tenantId, plan);

      await prisma.platformAuditLog
        .create({
          data: {
            action: 'BUNDLE_SUBSCRIPTION_CREATED',
            app: 'PLATFORM',
            performedBy: 'stripe-webhook',
            performedByEmail: 'stripe@system',
            targetTenantId: tenantId,
            metadata: JSON.stringify({
              plan,
              stripeSubscriptionId: result.subscription?.stripeSubscriptionId,
              stripeCustomerId: result.subscription?.stripeCustomerId,
            }),
          },
        })
        .catch(() => {});
    }

    if (tenantId && result.event === 'subscription_canceled') {
      await prisma.platformTenant
        .update({
          where: { id: tenantId },
          data: { atsPlan: 'FREE', hrmsPlan: 'FREE' },
        })
        .catch(() => {});
      await billingManager.syncToApps(tenantId, 'FREE');
    }

    if (tenantId && result.event === 'payment_failed') {
      await prisma.platformAuditLog
        .create({
          data: {
            action: 'BUNDLE_PAYMENT_FAILED',
            app: 'PLATFORM',
            performedBy: 'stripe-webhook',
            performedByEmail: 'stripe@system',
            targetTenantId: tenantId,
            metadata: JSON.stringify({ status: 'PAST_DUE' }),
          },
        })
        .catch(() => {});
    }

    return NextResponse.json({ received: true, event: result.event });
  } catch (error) {
    console.error('[bundle-webhook]', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Webhook failed' },
      { status: 400 },
    );
  }
}
