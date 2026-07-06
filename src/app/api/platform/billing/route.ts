/**
 * Unified Bundle Billing API
 * Single checkout for the entire ATS + HRMS suite
 */

import { NextRequest, NextResponse } from 'next/server';
import UnifiedBillingManager, { BUNDLE_PLANS, BundlePlan, BundleSubscription } from '@/lib/unified-billing';

const billingManager = new UnifiedBillingManager();

// In-memory subscriptions store (use database in production)
const subscriptions: Map<string, BundleSubscription> = new Map();

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const tenantId = searchParams.get('tenantId');
  const action = searchParams.get('action');

  if (action === 'plans') {
    // Return available plans
    return NextResponse.json({ 
      plans: Object.values(BUNDLE_PLANS).map(plan => ({
        ...plan,
        // Remove internal Stripe IDs
        stripePriceId: undefined,
      }))
    });
  }

  if (!tenantId) {
    return NextResponse.json({ error: 'tenantId required' }, { status: 400 });
  }

  // Get tenant's subscription
  const subscription = subscriptions.get(tenantId);
  if (!subscription) {
    return NextResponse.json({ 
      hasSubscription: false,
      plan: 'FREE',
      limits: BUNDLE_PLANS.FREE.limits,
    });
  }

  return NextResponse.json({
    hasSubscription: true,
    subscription: {
      plan: subscription.plan,
      status: subscription.status,
      billingCycle: subscription.billingCycle,
      currentPeriodEnd: subscription.currentPeriodEnd,
      cancelAtPeriodEnd: subscription.cancelAtPeriodEnd,
    },
    limits: BUNDLE_PLANS[subscription.plan].limits,
  });
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { action, tenantId } = body;

    if (!tenantId) {
      return NextResponse.json({ error: 'tenantId required' }, { status: 400 });
    }

    switch (action) {
      case 'create-checkout': {
        const { plan, billingCycle, email, tenantName } = body;
        
        if (!plan || !['STARTER', 'PRO', 'ENTERPRISE'].includes(plan)) {
          return NextResponse.json({ error: 'Valid plan required' }, { status: 400 });
        }

        const baseUrl = process.env.NEXT_PUBLIC_LANDING_URL || 'http://localhost:3000';
        
        try {
          const session = await billingManager.createCheckoutSession({
            tenantId,
            tenantName: tenantName || 'Organization',
            email: email || '',
            plan: plan as BundlePlan,
            billingCycle: billingCycle || 'monthly',
            successUrl: `${baseUrl}/portal?billing=success`,
            cancelUrl: `${baseUrl}/portal?billing=cancelled`,
          });

          return NextResponse.json({ 
            checkoutUrl: session.url,
            sessionId: session.sessionId,
          });
        } catch (error) {
          // If Stripe not configured, return manual upgrade flow
          return NextResponse.json({
            checkoutUrl: null,
            manualUpgrade: true,
            contactEmail: 'billing@devlumiq.com',
            message: 'Please contact us to upgrade your plan',
          });
        }
      }

      case 'create-portal': {
        const subscription = subscriptions.get(tenantId);
        if (!subscription?.stripeCustomerId) {
          return NextResponse.json({ error: 'No subscription found' }, { status: 404 });
        }

        const baseUrl = process.env.NEXT_PUBLIC_LANDING_URL || 'http://localhost:3000';
        const session = await billingManager.createPortalSession({
          stripeCustomerId: subscription.stripeCustomerId,
          returnUrl: `${baseUrl}/portal`,
        });

        return NextResponse.json({ portalUrl: session.url });
      }

      case 'check-limits': {
        const { usage } = body;
        const subscription = subscriptions.get(tenantId);
        const plan = subscription?.plan || 'FREE';
        
        const result = billingManager.checkLimits(plan, usage);
        const recommendation = billingManager.getUpgradeRecommendation(plan, usage);

        return NextResponse.json({
          ...result,
          recommendation: recommendation.shouldUpgrade ? recommendation : null,
        });
      }

      case 'sync-subscription': {
        // Called after successful checkout to sync subscription to apps
        const subscription = subscriptions.get(tenantId);
        if (subscription) {
          await billingManager.syncToApps(tenantId, subscription.plan);
        }
        return NextResponse.json({ success: true });
      }

      // Internal: Update subscription (called by webhook)
      case '_update-subscription': {
        const { plan, status, stripeSubscriptionId, stripeCustomerId, currentPeriodStart, currentPeriodEnd } = body;
        
        const existing = subscriptions.get(tenantId);
        const subscription: BundleSubscription = {
          id: existing?.id || crypto.randomUUID(),
          tenantId,
          plan: plan || existing?.plan || 'FREE',
          status: status || existing?.status || 'ACTIVE',
          billingCycle: existing?.billingCycle || 'monthly',
          currentPeriodStart: currentPeriodStart ? new Date(currentPeriodStart) : existing?.currentPeriodStart || new Date(),
          currentPeriodEnd: currentPeriodEnd ? new Date(currentPeriodEnd) : existing?.currentPeriodEnd || new Date(),
          cancelAtPeriodEnd: existing?.cancelAtPeriodEnd || false,
          stripeSubscriptionId: stripeSubscriptionId || existing?.stripeSubscriptionId,
          stripeCustomerId: stripeCustomerId || existing?.stripeCustomerId,
          createdAt: existing?.createdAt || new Date(),
          updatedAt: new Date(),
        };

        subscriptions.set(tenantId, subscription);
        
        // Sync to apps
        await billingManager.syncToApps(tenantId, subscription.plan);

        return NextResponse.json({ success: true });
      }

      default:
        return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
    }
  } catch (error) {
    console.error('Billing error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Billing operation failed' },
      { status: 500 }
    );
  }
}
