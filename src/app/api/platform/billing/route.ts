/**
 * Unified bundle billing — reads live tenant plans from PlatformTenant + ATS/HRMS.
 */
import { NextRequest, NextResponse } from 'next/server';
import { getPlatformSession } from '@/lib/platform-auth';
import { prisma } from '@/lib/blog-db';
import { getBundlePlansAsync, type BundlePlan } from '@/lib/unified-billing';
import UnifiedBillingManager from '@/lib/unified-billing';
import { callAppInternal } from '@/lib/platform-app-client';
import { formatMkd, isBundleStripeConfiguredAsync } from '@/lib/saas-plans';

const billingManager = new UnifiedBillingManager();

async function assertTenantAccess(tenantId: string) {
  const user = await getPlatformSession();
  if (!user) return { error: NextResponse.json({ error: 'Unauthorized' }, { status: 401 }) };
  if (user.role === 'SUPER_ADMIN') return { user, tenantId };
  if (user.platformTenantId !== tenantId) {
    return { error: NextResponse.json({ error: 'Forbidden' }, { status: 403 }) };
  }
  return { user, tenantId };
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const tenantId = searchParams.get('tenantId');
  const action = searchParams.get('action');

  if (action === 'plans') {
    const plans = await getBundlePlansAsync();
    const checkoutConfigured = await isBundleStripeConfiguredAsync();
    return NextResponse.json({
      checkoutConfigured,
      currency: 'MKD',
      plans: Object.values(plans).map((plan) => ({
        plan: plan.plan,
        name: plan.name,
        description: plan.description,
        monthlyPrice: plan.monthlyPrice,
        yearlyPrice: plan.yearlyPrice,
        currency: plan.currency,
        features: plan.features,
        limits: plan.limits,
        checkoutReady: Boolean(plan.stripePriceId?.monthly),
        priceLabel: formatMkd(plan.monthlyPrice),
      })),
    });
  }

  if (!tenantId) {
    return NextResponse.json({ error: 'tenantId required' }, { status: 400 });
  }

  const access = await assertTenantAccess(tenantId);
  if ('error' in access && access.error) return access.error;

  const tenant = await prisma.platformTenant.findUnique({ where: { id: tenantId } });
  if (!tenant) {
    return NextResponse.json({ error: 'Tenant not found' }, { status: 404 });
  }

  const [ats, hrms] = await Promise.all([
    tenant.atsOrgId
      ? callAppInternal('ATS', `/api/platform/internal/tenants/${tenant.atsOrgId}`)
      : Promise.resolve(null),
    tenant.hrmsCompanyId
      ? callAppInternal('HRMS', `/api/platform/internal/tenants/${tenant.hrmsCompanyId}`)
      : Promise.resolve(null),
  ]);

  const plans = await getBundlePlansAsync();
  const atsPlan = (ats?.ok && ats.data?.plan) || tenant.atsPlan || 'FREE';
  const hrmsPlan = (hrms?.ok && hrms.data?.plan) || tenant.hrmsPlan || 'FREE';
  const displayPlan =
    atsPlan === hrmsPlan ? atsPlan : ([atsPlan, hrmsPlan].includes('ENTERPRISE') ? 'ENTERPRISE' : atsPlan);
  const planKey = (plans[displayPlan as BundlePlan] ? displayPlan : 'FREE') as BundlePlan;
  const limits = plans[planKey].limits;

  const seatsUsed =
    (ats?.ok && ats.data?.usage?.activeUsers) ??
    (ats?.ok && ats.data?.usage?.users) ??
    null;
  const rawSeatLimit =
    ats?.ok && ats.data?.subscription?.seats != null
      ? ats.data.subscription.seats
      : limits.maxUsers;
  const seatLimit =
    typeof rawSeatLimit === 'number' && (rawSeatLimit < 0 || rawSeatLimit >= 99999)
      ? null
      : typeof rawSeatLimit === 'number'
        ? rawSeatLimit
        : limits.maxUsers < 0
          ? null
          : limits.maxUsers;

  const hasPaid = planKey !== 'FREE';
  const status =
    (ats?.ok && ats.data?.subscription?.status) ||
    (hrms?.ok && hrms.data?.subscriptionStatus) ||
    (hasPaid ? 'ACTIVE' : 'active');

  return NextResponse.json({
    hasSubscription: hasPaid,
    plan: planKey,
    atsPlan,
    hrmsPlan,
    status: String(status).toLowerCase(),
    limits,
    seatsUsed,
    seatLimit,
    renewsAt:
      ats?.ok && ats.data?.subscription?.currentPeriodEnd
        ? ats.data.subscription.currentPeriodEnd
        : null,
    billing: {
      plan: planKey,
      status: String(status).toLowerCase(),
      seatLimit,
      seatsUsed,
      renewsAt:
        ats?.ok && ats.data?.subscription?.currentPeriodEnd
          ? ats.data.subscription.currentPeriodEnd
          : null,
      invoices: [],
    },
    apps: {
      ats: ats?.ok
        ? { plan: atsPlan, status: 'healthy', usage: ats.data?.usage }
        : { plan: tenant.atsPlan, status: tenant.atsOrgId ? 'degraded' : 'unlinked' },
      hrms: hrms?.ok
        ? { plan: hrmsPlan, status: 'healthy', usage: hrms.data?.usage }
        : { plan: tenant.hrmsPlan, status: tenant.hrmsCompanyId ? 'degraded' : 'unlinked' },
    },
  });
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { action, tenantId } = body;

    if (!tenantId) {
      return NextResponse.json({ error: 'tenantId required' }, { status: 400 });
    }

    const access = await assertTenantAccess(tenantId);
    if ('error' in access && access.error) return access.error;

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
            successUrl: `${baseUrl}/portal/settings/enterprise?tab=billing&billing=success`,
            cancelUrl: `${baseUrl}/portal/settings/enterprise?tab=billing&billing=cancelled`,
          });
          return NextResponse.json({
            checkoutUrl: session.url,
            sessionId: session.sessionId,
          });
        } catch (err) {
          const contact =
            process.env.BILLING_CONTACT_EMAIL ||
            process.env.SMTP_FROM ||
            'billing@yourdomain.com';
          return NextResponse.json({
            checkoutUrl: null,
            manualUpgrade: true,
            contactEmail: contact,
            message:
              err instanceof Error && err.message.includes('No Stripe price')
                ? 'Suite Stripe Price IDs are not configured yet. Ask your platform operator to set STRIPE_BUNDLE_PRICE_* env vars, or request a manual upgrade.'
                : 'Self-serve checkout is not configured on this install. Contact your platform operator to upgrade.',
          });
        }
      }

      case 'request-upgrade': {
        // Durable audit-style note: store intent on tenant via audit log if available
        try {
          await prisma.platformAuditLog.create({
            data: {
              action: 'BILLING_UPGRADE_REQUEST',
              app: 'PLATFORM',
              performedBy: access.user!.id,
              performedByEmail: access.user!.email,
              targetTenantId: tenantId,
              metadata: JSON.stringify({ plan: body.plan || null }),
            },
          });
        } catch {
          /* optional */
        }
        return NextResponse.json({
          success: true,
          message: 'Upgrade request recorded. Your platform operator will follow up.',
        });
      }

      default:
        return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
    }
  } catch (error) {
    console.error('Billing error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Billing operation failed' },
      { status: 500 },
    );
  }
}
