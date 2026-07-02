import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { constructWebhookEvent } from '@/lib/stripe';

/**
 * POST /api/billing/webhook
 * Handles Stripe webhook events for HRMS subscriptions.
 *
 * Add this endpoint in your Stripe dashboard under:
 *   Developers → Webhooks → Add endpoint → /api/billing/webhook
 *
 * Required events:
 *   checkout.session.completed
 *   customer.subscription.updated
 *   customer.subscription.deleted
 *
 * Set STRIPE_HRMS_WEBHOOK_SECRET in HRMS .env.local (different from ATS webhook secret).
 */
export async function POST(req: NextRequest) {
  const rawBody = await req.text();
  const sig = req.headers.get('stripe-signature') ?? '';

  // Use STRIPE_HRMS_WEBHOOK_SECRET if set, fall back to STRIPE_WEBHOOK_SECRET
  const webhookSecret =
    process.env.STRIPE_HRMS_WEBHOOK_SECRET ?? process.env.STRIPE_WEBHOOK_SECRET ?? '';
  if (!webhookSecret) {
    return NextResponse.json({ error: 'Webhook secret not configured' }, { status: 503 });
  }

  const event = await constructWebhookEvent(rawBody, sig, webhookSecret);
  if (!event) {
    return NextResponse.json({ error: 'Invalid signature' }, { status: 400 });
  }

  const { type, data } = event;
  const obj = data.object;

  // Seats per plan — adjust to match your pricing
  const PLAN_SEATS: Record<string, number> = {
    FREE: 10,
    STARTER: 25,
    PRO: 100,
    ENTERPRISE: 999,
  };

  switch (type) {
    case 'checkout.session.completed': {
      const companyId = obj.metadata?.orgId;
      const stripeSubId = obj.subscription;
      if (companyId && stripeSubId) {
        await prisma.hRMSSubscription.upsert({
          where: { companyId },
          create: {
            companyId,
            stripeSubId,
            stripeCustomerId: obj.customer,
            plan: 'FREE',
            status: 'ACTIVE',
            seats: PLAN_SEATS['FREE'],
          },
          update: {
            stripeSubId,
            stripeCustomerId: obj.customer,
            status: 'ACTIVE',
          },
        });
      }
      break;
    }

    case 'customer.subscription.updated': {
      const stripeSubId = obj.id;
      const sub = await prisma.hRMSSubscription.findUnique({ where: { stripeSubId } });
      if (sub) {
        const planMap: Record<string, string> = {};
        if (process.env.STRIPE_HRMS_PRICE_STARTER) planMap[process.env.STRIPE_HRMS_PRICE_STARTER] = 'STARTER';
        if (process.env.STRIPE_HRMS_PRICE_PRO) planMap[process.env.STRIPE_HRMS_PRICE_PRO] = 'PRO';
        if (process.env.STRIPE_HRMS_PRICE_ENTERPRISE) planMap[process.env.STRIPE_HRMS_PRICE_ENTERPRISE] = 'ENTERPRISE';
        // Fallback to ATS price env vars if HRMS-specific ones not set
        if (process.env.STRIPE_PRICE_STARTER) planMap[process.env.STRIPE_PRICE_STARTER] ??= 'STARTER';
        if (process.env.STRIPE_PRICE_PRO) planMap[process.env.STRIPE_PRICE_PRO] ??= 'PRO';
        if (process.env.STRIPE_PRICE_ENTERPRISE) planMap[process.env.STRIPE_PRICE_ENTERPRISE] ??= 'ENTERPRISE';

        const priceId = obj.items?.data?.[0]?.price?.id;
        const plan = (priceId ? (planMap[priceId] ?? sub.plan) : sub.plan) as any;

        let status: any = sub.status;
        if (obj.status === 'active') status = 'ACTIVE';
        else if (obj.status === 'past_due') status = 'PAST_DUE';
        else if (obj.status === 'canceled') status = 'CANCELED';
        else if (obj.status === 'trialing') status = 'TRIALING';

        await prisma.hRMSSubscription.update({
          where: { id: sub.id },
          data: {
            plan,
            status,
            seats: PLAN_SEATS[plan as string] ?? sub.seats,
            cancelAtPeriodEnd: obj.cancel_at_period_end ?? false,
            currentPeriodEnd: obj.current_period_end
              ? new Date(obj.current_period_end * 1000)
              : null,
          },
        });

        // Sync plan string back to Company.plan field
        await prisma.company.update({
          where: { id: sub.companyId },
          data: {
            plan: plan as string,
            subscriptionStatus: status as string,
            maxEmployees: PLAN_SEATS[plan as string] ?? 10,
          },
        });
      }
      break;
    }

    case 'customer.subscription.deleted': {
      const stripeSubId = obj.id;
      const sub = await prisma.hRMSSubscription.findUnique({ where: { stripeSubId } });
      if (sub) {
        await prisma.hRMSSubscription.update({
          where: { id: sub.id },
          data: {
            plan: 'FREE',
            status: 'CANCELED',
            stripeSubId: null,
            cancelAtPeriodEnd: false,
            seats: PLAN_SEATS['FREE'],
          },
        });
        await prisma.company.update({
          where: { id: sub.companyId },
          data: { plan: 'FREE', subscriptionStatus: 'CANCELED', maxEmployees: PLAN_SEATS['FREE'] },
        });
      }
      break;
    }

    default:
      break;
  }

  return NextResponse.json({ received: true });
}
