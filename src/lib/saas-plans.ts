/**
 * Canonical SaaS suite plans (ATS + HRMS bundle) — single source of truth
 * for landing pricing, portal billing display, and unified Stripe checkout.
 */

export type SaasPlanId = 'FREE' | 'STARTER' | 'PRO' | 'ENTERPRISE';

export interface SaasPlan {
  plan: SaasPlanId;
  name: string;
  description: string;
  /** Monthly list price in MKD */
  monthlyPrice: number;
  /** Yearly list price in MKD */
  yearlyPrice: number;
  currency: 'MKD';
  popular?: boolean;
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
  /** Optional Stripe Price IDs for suite bundle checkout (editable in Plan CMS). */
  stripePriceIdMonthly?: string;
  stripePriceIdYearly?: string;
}

/** Aligned with ATS plan-limits + HRMS plans for FREE/paid tiers. */
export const SAAS_PLANS: Record<SaasPlanId, SaasPlan> = {
  FREE: {
    plan: 'FREE',
    name: 'Free',
    description: 'Try ATS + HRMS with your team — upgrade anytime.',
    monthlyPrice: 0,
    yearlyPrice: 0,
    currency: 'MKD',
    features: {
      ats: ['Up to 3 active jobs', 'Basic candidate tracking', 'Email notifications'],
      hrms: ['Up to 10 employees', 'Basic leave management', 'Employee directory'],
      platform: ['One signup for ATS + HRMS', 'Portal app switcher', 'Email support'],
    },
    limits: {
      maxUsers: 3,
      maxJobs: 3,
      maxCandidates: 50,
      maxEmployees: 10,
      storageGb: 1,
      apiCallsPerMonth: 2000,
    },
  },
  STARTER: {
    plan: 'STARTER',
    name: 'Starter',
    description: 'For growing teams that need ATS and HR together.',
    monthlyPrice: 2990,
    yearlyPrice: 29900,
    currency: 'MKD',
    popular: true,
    features: {
      ats: ['Up to 10 active jobs', 'Kanban pipeline', 'Email templates', 'Basic AI assist'],
      hrms: ['Up to 25 employees', 'Leave & attendance', 'Onboarding', 'Document storage'],
      platform: ['Unified portal login', 'Hire → employee sync', 'Email support'],
    },
    limits: {
      maxUsers: 10,
      maxJobs: 10,
      maxCandidates: 500,
      maxEmployees: 25,
      storageGb: 10,
      apiCallsPerMonth: 20000,
    },
  },
  PRO: {
    plan: 'PRO',
    name: 'Pro',
    description: 'Full recruiting + people ops for established companies.',
    monthlyPrice: 7990,
    yearlyPrice: 79900,
    currency: 'MKD',
    features: {
      ats: ['Up to 50 jobs', 'AI screening & ranking', 'Advanced analytics', 'Integrations'],
      hrms: ['Up to 100 employees', 'Payroll', 'Performance', 'Training'],
      platform: ['Priority support', 'API access', 'Custom branding (careers)'],
    },
    limits: {
      maxUsers: 50,
      maxJobs: 50,
      maxCandidates: 5000,
      maxEmployees: 100,
      storageGb: 50,
      apiCallsPerMonth: 100000,
    },
  },
  ENTERPRISE: {
    plan: 'ENTERPRISE',
    name: 'Enterprise',
    description: 'Unlimited scale, SSO, and dedicated success support.',
    monthlyPrice: 19990,
    yearlyPrice: 199900,
    currency: 'MKD',
    features: {
      ats: ['Unlimited jobs & candidates', 'SSO / SAML', 'White-label careers', 'SLA'],
      hrms: ['Unlimited employees', 'Advanced compliance', 'Custom workflows'],
      platform: ['SAML/OIDC SSO', 'Audit logs', 'Dedicated success manager'],
    },
    limits: {
      maxUsers: -1,
      maxJobs: -1,
      maxCandidates: -1,
      maxEmployees: -1,
      storageGb: 500,
      apiCallsPerMonth: -1,
    },
  },
};

export const SAAS_PLAN_ORDER: SaasPlanId[] = ['FREE', 'STARTER', 'PRO', 'ENTERPRISE'];

export function formatMkd(amount: number): string {
  if (amount <= 0) return '0 ден';
  return `${amount.toLocaleString('mk-MK')} ден`;
}

export function isPaidSaasPlan(plan: string): plan is Exclude<SaasPlanId, 'FREE'> {
  return plan === 'STARTER' || plan === 'PRO' || plan === 'ENTERPRISE';
}

/**
 * Resolve Stripe Price IDs for suite bundle checkout.
 * Preference order: Plan CMS override → env STRIPE_BUNDLE_PRICE_*.
 */
export function getBundleStripePriceIds(
  plan: SaasPlanId,
  resolvedPlan?: SaasPlan,
): { monthly: string; yearly: string } | undefined {
  if (plan === 'FREE') return undefined;

  const fromCmsMonthly = resolvedPlan?.stripePriceIdMonthly?.trim() || '';
  const fromCmsYearly = resolvedPlan?.stripePriceIdYearly?.trim() || '';

  const monthly =
    fromCmsMonthly ||
    process.env[`STRIPE_BUNDLE_PRICE_${plan}`] ||
    process.env[`STRIPE_BUNDLE_PRICE_${plan}_MONTHLY`] ||
    '';
  const yearly =
    fromCmsYearly ||
    process.env[`STRIPE_BUNDLE_PRICE_${plan}_YEARLY`] ||
    process.env[`STRIPE_BUNDLE_PRICE_${plan}_ANNUAL`] ||
    '';

  if (!monthly) return undefined;
  return { monthly, yearly: yearly || monthly };
}

export async function getBundleStripePriceIdsAsync(
  plan: SaasPlanId,
): Promise<{ monthly: string; yearly: string } | undefined> {
  const plans = await getResolvedSaasPlans();
  return getBundleStripePriceIds(plan, plans[plan]);
}

export async function isBundleStripeConfiguredAsync(): Promise<boolean> {
  if (!process.env.STRIPE_SECRET_KEY) return false;
  const [starter, pro] = await Promise.all([
    getBundleStripePriceIdsAsync('STARTER'),
    getBundleStripePriceIdsAsync('PRO'),
  ]);
  return Boolean(starter && pro);
}

export function isBundleStripeConfigured(): boolean {
  return Boolean(
    process.env.STRIPE_SECRET_KEY &&
      getBundleStripePriceIds('STARTER') &&
      getBundleStripePriceIds('PRO'),
  );
}

export type SaasPlanOverride = Partial<{
  name: string;
  description: string;
  monthlyPrice: number;
  yearlyPrice: number;
  features: Partial<SaasPlan['features']>;
  limits: Partial<SaasPlan['limits']>;
  popular: boolean;
  stripePriceIdMonthly: string;
  stripePriceIdYearly: string;
}>;

export type SaasPlanCatalogOverrides = Partial<Record<SaasPlanId, SaasPlanOverride>>;

const SAAS_PLANS_CONFIG_KEY = 'saas_plans';

function mergePlan(base: SaasPlan, override?: SaasPlanOverride): SaasPlan {
  if (!override) return { ...base, features: { ...base.features }, limits: { ...base.limits } };
  return {
    ...base,
    name: typeof override.name === 'string' ? override.name : base.name,
    description: typeof override.description === 'string' ? override.description : base.description,
    monthlyPrice:
      typeof override.monthlyPrice === 'number' && override.monthlyPrice >= 0
        ? override.monthlyPrice
        : base.monthlyPrice,
    yearlyPrice:
      typeof override.yearlyPrice === 'number' && override.yearlyPrice >= 0
        ? override.yearlyPrice
        : base.yearlyPrice,
    popular: typeof override.popular === 'boolean' ? override.popular : base.popular,
    features: {
      ats: override.features?.ats ?? base.features.ats,
      hrms: override.features?.hrms ?? base.features.hrms,
      platform: override.features?.platform ?? base.features.platform,
    },
    limits: {
      ...base.limits,
      ...(override.limits || {}),
    },
    stripePriceIdMonthly:
      typeof override.stripePriceIdMonthly === 'string'
        ? override.stripePriceIdMonthly.trim()
        : base.stripePriceIdMonthly,
    stripePriceIdYearly:
      typeof override.stripePriceIdYearly === 'string'
        ? override.stripePriceIdYearly.trim()
        : base.stripePriceIdYearly,
  };
}

/** Deep-merge DB overrides onto code defaults. Safe if DB/table missing. */
export async function getResolvedSaasPlans(): Promise<Record<SaasPlanId, SaasPlan>> {
  let overrides: SaasPlanCatalogOverrides = {};
  try {
    const { prisma } = await import('@/lib/blog-db');
    const row = await prisma.platformSiteConfig.findUnique({
      where: { key: SAAS_PLANS_CONFIG_KEY },
    });
    if (row?.value) {
      const parsed = JSON.parse(row.value) as SaasPlanCatalogOverrides;
      if (parsed && typeof parsed === 'object') overrides = parsed;
    }
  } catch {
    /* table missing or parse error — use code defaults */
  }

  const out = {} as Record<SaasPlanId, SaasPlan>;
  for (const id of SAAS_PLAN_ORDER) {
    out[id] = mergePlan(SAAS_PLANS[id], overrides[id]);
  }
  return out;
}

export async function getSaasPlanOverrides(): Promise<{
  overrides: SaasPlanCatalogOverrides;
  updatedAt: string | null;
  updatedBy: string | null;
}> {
  try {
    const { prisma } = await import('@/lib/blog-db');
    const row = await prisma.platformSiteConfig.findUnique({
      where: { key: SAAS_PLANS_CONFIG_KEY },
    });
    if (!row?.value) {
      return { overrides: {}, updatedAt: null, updatedBy: null };
    }
    return {
      overrides: JSON.parse(row.value) as SaasPlanCatalogOverrides,
      updatedAt: row.updatedAt?.toISOString?.() || null,
      updatedBy: row.updatedBy || null,
    };
  } catch {
    return { overrides: {}, updatedAt: null, updatedBy: null };
  }
}

export async function saveSaasPlanOverrides(
  overrides: SaasPlanCatalogOverrides,
  updatedBy?: string,
): Promise<Record<SaasPlanId, SaasPlan>> {
  const cleaned: SaasPlanCatalogOverrides = {};
  for (const id of SAAS_PLAN_ORDER) {
    if (overrides[id]) cleaned[id] = overrides[id];
  }
  const { prisma } = await import('@/lib/blog-db');
  await prisma.platformSiteConfig.upsert({
    where: { key: SAAS_PLANS_CONFIG_KEY },
    create: {
      key: SAAS_PLANS_CONFIG_KEY,
      value: JSON.stringify(cleaned),
      updatedBy: updatedBy || null,
    },
    update: {
      value: JSON.stringify(cleaned),
      updatedBy: updatedBy || null,
    },
  });
  return getResolvedSaasPlans();
}

export { SAAS_PLANS_CONFIG_KEY };
