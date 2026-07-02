import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAuth } from '@/lib/server-auth';
import { createCustomer, createCheckoutSession, isStripeConfigured } from '@/lib/stripe';

/**
 * POST /api/billing/checkout
 * Body: { priceId: string }
 * Creates a Stripe Checkout session for HRMS subscription upgrade.
 */
export async function POST(req: NextRequest) {
  if (!isStripeConfigured()) {
    return NextResponse.json(
      { error: 'Stripe is not configured. Add STRIPE_SECRET_KEY to .env' },
      { status: 503 },
    );
  }

  const auth = await requireAuth(req, ['HR_ADMIN', 'SUPER_ADMIN']);
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { companyId } = auth;

  const body = await req.json().catch(() => null);
  const priceId = body?.priceId;
  if (!priceId) return NextResponse.json({ error: 'priceId is required' }, { status: 400 });

  // Get or create HRMSSubscription record
  let sub = await prisma.hRMSSubscription.findUnique({ where: { companyId } });
  if (!sub) {
    sub = await prisma.hRMSSubscription.create({
      data: { companyId, plan: 'FREE', status: 'ACTIVE', seats: 10 },
    });
  }

  // Get or create Stripe customer
  let customerId = sub.stripeCustomerId;
  if (!customerId) {
    const company = await prisma.company.findUnique({ where: { id: companyId } });
    customerId = await createCustomer(auth.authUser.email, company?.name ?? 'Company', companyId);
    await prisma.hRMSSubscription.update({
      where: { id: sub.id },
      data: { stripeCustomerId: customerId },
    });
  }

  const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:4000';
  const { url } = await createCheckoutSession({
    customerId,
    priceId,
    orgId: companyId,
    successUrl: `${appUrl}/hrms/settings/billing?success=true`,
    cancelUrl: `${appUrl}/hrms/settings/billing?canceled=true`,
  });

  return NextResponse.json({ url });
}
