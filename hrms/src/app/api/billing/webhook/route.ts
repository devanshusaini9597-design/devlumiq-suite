import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { constructWebhookEvent } from '@/lib/stripe';
import { planSeats, normalizePlan } from '@/lib/plans';
import { clearPastDue, markPastDueWithGrace, syncCompanyPlanLimits } from '@/lib/plan-gate';

/**
 * POST /api/billing/webhook
 * Handles Stripe webhook events for HRMS subscriptions.
 *
 * Required events:
 *   checkout.session.completed
 *   customer.subscription.updated
 *   customer.subscription.deleted
 *   invoice.payment_failed
 *   invoice.paid
 *
 * Set STRIPE_HRMS_WEBHOOK_SECRET in HRMS .env.local (different from ATS webhook secret).
 */
export async function POST(req: NextRequest) {
  const rawBody = await req.text();
  const sig = req.headers.get('stripe-signature') ?? '';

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

  const PLAN_SEATS: Record<string, number> = {
    FREE: planSeats('FREE'),
    STARTER: planSeats('STARTER'),
    PRO: planSeats('PRO'),
    ENTERPRISE: planSeats('ENTERPRISE'),
  };

  switch (type) {
    case 'checkout.session.completed': {
      const companyId = obj.metadata?.orgId;
      const stripeSubId = obj.subscription;
      if (companyId && stripeSubId) {
        // Paying via Stripe → SAAS mode (self-hosted Codester tenants never hit this unless they opt in)
        await prisma.company.update({
          where: { id: companyId },
          data: { billingMode: 'SAAS', subscriptionStatus: 'ACTIVE', gracePeriodEndsAt: null },
        });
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
        await clearPastDue(companyId);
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
        if (process.env.STRIPE_PRICE_STARTER) planMap[process.env.STRIPE_PRICE_STARTER] ??= 'STARTER';
        if (process.env.STRIPE_PRICE_PRO) planMap[process.env.STRIPE_PRICE_PRO] ??= 'PRO';
        if (process.env.STRIPE_PRICE_ENTERPRISE) planMap[process.env.STRIPE_PRICE_ENTERPRISE] ??= 'ENTERPRISE';

        const priceId = obj.items?.data?.[0]?.price?.id;
        const plan = normalizePlan(priceId ? (planMap[priceId] ?? sub.plan) : sub.plan);

        let status: 'ACTIVE' | 'PAST_DUE' | 'CANCELED' | 'TRIALING' = 'ACTIVE';
        if (obj.status === 'active') status = 'ACTIVE';
        else if (obj.status === 'past_due') status = 'PAST_DUE';
        else if (obj.status === 'canceled') status = 'CANCELED';
        else if (obj.status === 'trialing') status = 'TRIALING';

        await prisma.hRMSSubscription.update({
          where: { id: sub.id },
          data: {
            plan,
            status,
            seats: PLAN_SEATS[plan] ?? sub.seats,
            cancelAtPeriodEnd: obj.cancel_at_period_end ?? false,
            currentPeriodEnd: obj.current_period_end
              ? new Date(obj.current_period_end * 1000)
              : null,
          },
        });

        await syncCompanyPlanLimits(sub.companyId, plan);

        if (status === 'PAST_DUE') {
          await markPastDueWithGrace(sub.companyId);
        } else if (status === 'ACTIVE' || status === 'TRIALING') {
          await clearPastDue(sub.companyId, plan);
        } else {
          await prisma.company.update({
            where: { id: sub.companyId },
            data: { subscriptionStatus: status },
          });
        }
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
            gracePeriodEndsAt: null,
          },
        });
        await syncCompanyPlanLimits(sub.companyId, 'FREE');
        await prisma.company.update({
          where: { id: sub.companyId },
          data: { subscriptionStatus: 'CANCELED', gracePeriodEndsAt: null },
        });
      }
      break;
    }

    case 'invoice.payment_failed': {
      const customerId = obj.customer as string | undefined;
      if (customerId) {
        const sub = await prisma.hRMSSubscription.findUnique({
          where: { stripeCustomerId: customerId },
        });
        if (sub) {
          await markPastDueWithGrace(sub.companyId);
        }
      }
      break;
    }

    case 'invoice.paid': {
      const customerId = obj.customer as string | undefined;
      if (customerId) {
        const sub = await prisma.hRMSSubscription.findUnique({
          where: { stripeCustomerId: customerId },
        });
        if (sub) {
          await clearPastDue(sub.companyId, sub.plan);
        }
      }
      break;
    }

    default:
      break;
  }

  return NextResponse.json({ received: true });
}
