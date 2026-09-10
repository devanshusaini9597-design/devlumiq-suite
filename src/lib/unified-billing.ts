/**
 * Unified Bundle Billing - Single checkout for ATS + HRMS Suite
 * Enables one subscription that covers both applications
 */

import Stripe from 'stripe';

// ─────────────────────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────────────────────

export type BundlePlan = 'FREE' | 'STARTER' | 'PRO' | 'ENTERPRISE';

export interface BundlePricing {
  plan: BundlePlan;
  name: string;
  description: string;
  monthlyPrice: number; // in MKD
  yearlyPrice: number;  // in MKD (with discount)
  currency: 'MKD' | 'EUR' | 'USD';
  features: {
    ats: string[];
    hrms: string[];
    platform: string[];
  };
  limits: {
    maxUsers: number;
    maxJobs: number;
    maxCandidates: number;
    maxEmployees: number;
    storageGb: number;
    apiCallsPerMonth: number;
  };
  stripePriceId?: {
    monthly: string;
    yearly: string;
  };
}

export interface BundleSubscription {
  id: string;
  tenantId: string;
  plan: BundlePlan;
  status: 'ACTIVE' | 'PAST_DUE' | 'CANCELED' | 'TRIALING' | 'PAUSED';
  billingCycle: 'monthly' | 'yearly';
  currentPeriodStart: Date;
  currentPeriodEnd: Date;
  cancelAtPeriodEnd: boolean;
  stripeSubscriptionId?: string;
  stripeCustomerId?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface UsageMetrics {
  tenantId: string;
  period: string; // YYYY-MM
  atsUsers: number;
  hrmsUsers: number;
  totalUsers: number;
  activeJobs: number;
  totalCandidates: number;
  totalEmployees: number;
  storageUsedGb: number;
  apiCalls: number;
}

// ─────────────────────────────────────────────────────────────────────────────
// Bundle Plans Configuration
// ─────────────────────────────────────────────────────────────────────────────

export const BUNDLE_PLANS: Record<BundlePlan, BundlePricing> = {
  FREE: {
    plan: 'FREE',
    name: 'Free',
    description: 'For small teams getting started',
    monthlyPrice: 0,
    yearlyPrice: 0,
    currency: 'MKD',
    features: {
      ats: ['Up to 2 active jobs', 'Basic candidate tracking', 'Email notifications'],
      hrms: ['Up to 5 employees', 'Basic leave management', 'Employee directory'],
      platform: ['Unified login', 'Basic support'],
    },
    limits: {
      maxUsers: 3,
      maxJobs: 2,
      maxCandidates: 50,
      maxEmployees: 5,
      storageGb: 1,
      apiCallsPerMonth: 1000,
    },
  },
  STARTER: {
    plan: 'STARTER',
    name: 'Starter',
    description: 'For growing teams',
    monthlyPrice: 2990, // 2,990 MKD
    yearlyPrice: 29900, // 29,900 MKD (2 months free)
    currency: 'MKD',
    features: {
      ats: ['Up to 10 active jobs', 'Kanban board', 'Email templates', 'Basic analytics'],
      hrms: ['Up to 25 employees', 'Leave & attendance', 'Payroll basics', 'Document storage'],
      platform: ['Unified login', 'App switcher', 'Email support'],
    },
    limits: {
      maxUsers: 10,
      maxJobs: 10,
      maxCandidates: 500,
      maxEmployees: 25,
      storageGb: 10,
      apiCallsPerMonth: 10000,
    },
  },
  PRO: {
    plan: 'PRO',
    name: 'Pro',
    description: 'For established companies',
    monthlyPrice: 7990, // 7,990 MKD
    yearlyPrice: 79900, // 79,900 MKD
    currency: 'MKD',
    features: {
      ats: ['Unlimited jobs', 'AI screening', 'Advanced analytics', 'Custom pipelines', 'Integrations'],
      hrms: ['Up to 100 employees', 'Full payroll', 'Performance reviews', 'Training module', 'Reports'],
      platform: ['SSO support', 'API access', 'Priority support', 'Custom branding'],
    },
    limits: {
      maxUsers: 50,
      maxJobs: -1, // unlimited
      maxCandidates: 5000,
      maxEmployees: 100,
      storageGb: 50,
      apiCallsPerMonth: 100000,
    },
  },
  ENTERPRISE: {
    plan: 'ENTERPRISE',
    name: 'Enterprise',
    description: 'For large organizations',
    monthlyPrice: 19990, // 19,990 MKD
    yearlyPrice: 199900, // 199,900 MKD
    currency: 'MKD',
    features: {
      ats: ['Everything in Pro', 'Dedicated support', 'Custom integrations', 'SLA guarantee'],
      hrms: ['Unlimited employees', 'Multi-entity support', 'Advanced compliance', 'Custom workflows'],
      platform: ['SAML/OIDC SSO', 'Audit logs', 'Data residency options', 'Dedicated success manager'],
    },
    limits: {
      maxUsers: -1, // unlimited
      maxJobs: -1,
      maxCandidates: -1,
      maxEmployees: -1,
      storageGb: 500,
      apiCallsPerMonth: -1,
    },
  },
};

// ─────────────────────────────────────────────────────────────────────────────
// Unified Billing Manager
// ─────────────────────────────────────────────────────────────────────────────

export class UnifiedBillingManager {
  private stripe: Stripe | null = null;

  constructor() {
    const secretKey = process.env.STRIPE_SECRET_KEY;
    if (secretKey) {
      this.stripe = new Stripe(secretKey, { apiVersion: '2026-06-24.dahlia' });
    }
  }

  /**
   * Create a unified checkout session for the suite
   */
  async createCheckoutSession(opts: {
    tenantId: string;
    tenantName: string;
    email: string;
    plan: BundlePlan;
    billingCycle: 'monthly' | 'yearly';
    successUrl: string;
    cancelUrl: string;
  }): Promise<{ sessionId: string; url: string }> {
    if (!this.stripe) {
      throw new Error('Stripe not configured');
    }

    const pricing = BUNDLE_PLANS[opts.plan];
    if (!pricing.stripePriceId) {
      throw new Error(`No Stripe price configured for plan: ${opts.plan}`);
    }

    const priceId = opts.billingCycle === 'yearly' 
      ? pricing.stripePriceId.yearly 
      : pricing.stripePriceId.monthly;

    // Find or create customer
    let customerId: string;
    const existingCustomers = await this.stripe.customers.list({ email: opts.email, limit: 1 });
    
    if (existingCustomers.data.length > 0) {
      customerId = existingCustomers.data[0].id;
    } else {
      const customer = await this.stripe.customers.create({
        email: opts.email,
        name: opts.tenantName,
        metadata: { tenantId: opts.tenantId },
      });
      customerId = customer.id;
    }

    // Create checkout session
    const session = await this.stripe.checkout.sessions.create({
      customer: customerId,
      mode: 'subscription',
      payment_method_types: ['card'],
      line_items: [{ price: priceId, quantity: 1 }],
      success_url: opts.successUrl,
      cancel_url: opts.cancelUrl,
      metadata: {
        tenantId: opts.tenantId,
        plan: opts.plan,
        billingCycle: opts.billingCycle,
        type: 'bundle_subscription',
      },
      subscription_data: {
        metadata: {
          tenantId: opts.tenantId,
          plan: opts.plan,
          type: 'bundle_subscription',
        },
      },
      allow_promotion_codes: true,
      billing_address_collection: 'required',
      tax_id_collection: { enabled: true },
    });

    return { sessionId: session.id, url: session.url || '' };
  }

  /**
   * Create customer portal session for subscription management
   */
  async createPortalSession(opts: {
    stripeCustomerId: string;
    returnUrl: string;
  }): Promise<{ url: string }> {
    if (!this.stripe) {
      throw new Error('Stripe not configured');
    }

    const session = await this.stripe.billingPortal.sessions.create({
      customer: opts.stripeCustomerId,
      return_url: opts.returnUrl,
    });

    return { url: session.url };
  }

  /**
   * Handle Stripe webhook events
   */
  async handleWebhook(payload: Buffer, signature: string): Promise<{
    event: string;
    tenantId?: string;
    subscription?: Partial<BundleSubscription>;
  }> {
    if (!this.stripe) {
      throw new Error('Stripe not configured');
    }

    const webhookSecret = process.env.STRIPE_BUNDLE_WEBHOOK_SECRET;
    if (!webhookSecret) {
      throw new Error('Webhook secret not configured');
    }

    const event = this.stripe.webhooks.constructEvent(payload, signature, webhookSecret);

    switch (event.type) {
      case 'checkout.session.completed': {
        const session = event.data.object as Stripe.Checkout.Session;
        if (session.metadata?.type === 'bundle_subscription') {
          return {
            event: 'subscription_created',
            tenantId: session.metadata.tenantId,
            subscription: {
              plan: session.metadata.plan as BundlePlan,
              billingCycle: session.metadata.billingCycle as 'monthly' | 'yearly',
              status: 'ACTIVE',
              stripeSubscriptionId: session.subscription as string,
              stripeCustomerId: session.customer as string,
            },
          };
        }
        break;
      }

      case 'customer.subscription.updated': {
        const subscription = event.data.object as any;
        if (subscription.metadata?.type === 'bundle_subscription') {
          return {
            event: 'subscription_updated',
            tenantId: subscription.metadata.tenantId,
            subscription: {
              status: this.mapStripeStatus(subscription.status),
              currentPeriodStart: new Date((subscription.current_period_start || 0) * 1000),
              currentPeriodEnd: new Date((subscription.current_period_end || 0) * 1000),
              cancelAtPeriodEnd: subscription.cancel_at_period_end,
            },
          };
        }
        break;
      }

      case 'customer.subscription.deleted': {
        const subscription = event.data.object as Stripe.Subscription;
        if (subscription.metadata?.type === 'bundle_subscription') {
          return {
            event: 'subscription_canceled',
            tenantId: subscription.metadata.tenantId,
            subscription: { status: 'CANCELED' },
          };
        }
        break;
      }

      case 'invoice.payment_failed': {
        const invoice = event.data.object as any;
        const subscriptionId = invoice.subscription as string;
        if (subscriptionId) {
          // Fetch subscription to get tenant ID
          const sub = await this.stripe!.subscriptions.retrieve(subscriptionId);
          if ((sub as any).metadata?.type === 'bundle_subscription') {
            return {
              event: 'payment_failed',
              tenantId: (sub as any).metadata.tenantId,
              subscription: { status: 'PAST_DUE' },
            };
          }
        }
        break;
      }
    }

    return { event: event.type };
  }

  private mapStripeStatus(status: Stripe.Subscription.Status): BundleSubscription['status'] {
    switch (status) {
      case 'active': return 'ACTIVE';
      case 'past_due': return 'PAST_DUE';
      case 'canceled': return 'CANCELED';
      case 'trialing': return 'TRIALING';
      case 'paused': return 'PAUSED';
      default: return 'ACTIVE';
    }
  }

  /**
   * Check if tenant is within plan limits
   */
  checkLimits(plan: BundlePlan, usage: UsageMetrics): {
    withinLimits: boolean;
    violations: string[];
  } {
    const limits = BUNDLE_PLANS[plan].limits;
    const violations: string[] = [];

    if (limits.maxUsers !== -1 && usage.totalUsers > limits.maxUsers) {
      violations.push(`Users limit exceeded: ${usage.totalUsers}/${limits.maxUsers}`);
    }
    if (limits.maxJobs !== -1 && usage.activeJobs > limits.maxJobs) {
      violations.push(`Jobs limit exceeded: ${usage.activeJobs}/${limits.maxJobs}`);
    }
    if (limits.maxCandidates !== -1 && usage.totalCandidates > limits.maxCandidates) {
      violations.push(`Candidates limit exceeded: ${usage.totalCandidates}/${limits.maxCandidates}`);
    }
    if (limits.maxEmployees !== -1 && usage.totalEmployees > limits.maxEmployees) {
      violations.push(`Employees limit exceeded: ${usage.totalEmployees}/${limits.maxEmployees}`);
    }
    if (limits.storageGb !== -1 && usage.storageUsedGb > limits.storageGb) {
      violations.push(`Storage limit exceeded: ${usage.storageUsedGb}GB/${limits.storageGb}GB`);
    }
    if (limits.apiCallsPerMonth !== -1 && usage.apiCalls > limits.apiCallsPerMonth) {
      violations.push(`API calls limit exceeded: ${usage.apiCalls}/${limits.apiCallsPerMonth}`);
    }

    return { withinLimits: violations.length === 0, violations };
  }

  /**
   * Get upgrade recommendations based on usage
   */
  getUpgradeRecommendation(currentPlan: BundlePlan, usage: UsageMetrics): {
    shouldUpgrade: boolean;
    recommendedPlan: BundlePlan;
    reasons: string[];
  } {
    const limits = BUNDLE_PLANS[currentPlan].limits;
    const reasons: string[] = [];

    // Check if approaching limits (>80%)
    if (limits.maxUsers !== -1 && usage.totalUsers / limits.maxUsers > 0.8) {
      reasons.push('Approaching user limit');
    }
    if (limits.maxEmployees !== -1 && usage.totalEmployees / limits.maxEmployees > 0.8) {
      reasons.push('Approaching employee limit');
    }
    if (limits.storageGb !== -1 && usage.storageUsedGb / limits.storageGb > 0.8) {
      reasons.push('Approaching storage limit');
    }

    if (reasons.length === 0) {
      return { shouldUpgrade: false, recommendedPlan: currentPlan, reasons: [] };
    }

    // Recommend next tier
    const planOrder: BundlePlan[] = ['FREE', 'STARTER', 'PRO', 'ENTERPRISE'];
    const currentIndex = planOrder.indexOf(currentPlan);
    const recommendedPlan = currentIndex < planOrder.length - 1 
      ? planOrder[currentIndex + 1] 
      : currentPlan;

    return { shouldUpgrade: true, recommendedPlan, reasons };
  }

  /**
   * Apply a bundle plan to the tenant's real ATS + HRMS subscriptions.
   *
   * Resolves the platform tenant to each app's org id and calls the
   * service-secret internal plan endpoints (the authoritative, DB-backed
   * per-app billing state). Also mirrors the plan onto the platform registry.
   *
   * `tenantId` is the PlatformTenant id.
   */
  async syncToApps(tenantId: string, plan: BundlePlan): Promise<void> {
    const secret = process.env.PLATFORM_SERVICE_SECRET;
    if (!secret) {
      console.warn('PLATFORM_SERVICE_SECRET not set, skipping app sync');
      return;
    }

    // Lazy imports keep this class usable in edge/webhook contexts.
    const { prisma } = await import('./blog-db');
    const { getAtsUrl, getHrmsUrl } = await import('./platform-urls');

    const tenant = await prisma.platformTenant.findUnique({ where: { id: tenantId } });
    if (!tenant) {
      console.warn(`[unified-billing] tenant ${tenantId} not found, skipping sync`);
      return;
    }

    const headers = {
      'Content-Type': 'application/json',
      'x-platform-service-secret': secret,
    };

    const calls: Promise<unknown>[] = [];
    if (tenant.atsOrgId) {
      calls.push(
        fetch(`${getAtsUrl()}/api/platform/internal/tenants/${tenant.atsOrgId}/plan`, {
          method: 'POST',
          headers,
          body: JSON.stringify({ plan }),
        }).catch((err) => console.error('ATS sync failed:', err)),
      );
    }
    if (tenant.hrmsCompanyId) {
      calls.push(
        fetch(`${getHrmsUrl()}/api/platform/internal/tenants/${tenant.hrmsCompanyId}/plan`, {
          method: 'POST',
          headers,
          body: JSON.stringify({ plan }),
        }).catch((err) => console.error('HRMS sync failed:', err)),
      );
    }
    await Promise.all(calls);

    await prisma.platformTenant
      .update({ where: { id: tenantId }, data: { atsPlan: plan, hrmsPlan: plan } })
      .catch(() => {});
  }
}

export default UnifiedBillingManager;
