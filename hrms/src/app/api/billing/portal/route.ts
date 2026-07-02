import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAuth } from '@/lib/server-auth';
import { createPortalSession, isStripeConfigured } from '@/lib/stripe';

/**
 * POST /api/billing/portal
 * Returns a Stripe Customer Portal URL for managing HRMS subscription.
 */
export async function POST(req: NextRequest) {
  if (!isStripeConfigured()) {
    return NextResponse.json({ error: 'Stripe is not configured' }, { status: 503 });
  }

  const auth = await requireAuth(req, ['HR_ADMIN', 'SUPER_ADMIN']);
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const sub = await prisma.hRMSSubscription.findUnique({
    where: { companyId: auth.companyId },
  });
  if (!sub?.stripeCustomerId) {
    return NextResponse.json(
      { error: 'No Stripe customer found. Please subscribe first.' },
      { status: 400 },
    );
  }

  const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:4000';
  const { url } = await createPortalSession(
    sub.stripeCustomerId,
    `${appUrl}/hrms/settings/billing`,
  );

  return NextResponse.json({ url });
}
