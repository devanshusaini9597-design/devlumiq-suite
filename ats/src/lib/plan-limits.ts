/**
 * Plan-based feature gates and limits
 */

import { prisma } from './prisma';
import { getCatalogPlan } from './plan-catalog-runtime';

export type PlanId = 'FREE' | 'STARTER' | 'PRO' | 'ENTERPRISE';

export interface PlanLimits {
  seats: number;       // -1 = unlimited
  candidates: number;  // per month, -1 = unlimited
  jobs: number;        // active jobs, -1 = unlimited
  ai: boolean;
  api: boolean;
  customPipeline: boolean;
  advancedAnalytics: boolean;
  sso: boolean;
  whiteLabel: boolean;
  byok: boolean;
}

export const PLAN_LIMITS: Record<PlanId, PlanLimits> = {
  FREE: {
    seats: 3,
    candidates: 50,
    jobs: 3,
    ai: false,
    api: false,
    customPipeline: false,
    advancedAnalytics: false,
    sso: false,
    whiteLabel: false,
    byok: false,
  },
  STARTER: {
    seats: 5,
    candidates: 500,
    jobs: 10,
    ai: true,
    api: false,
    customPipeline: true,
    advancedAnalytics: false,
    sso: false,
    whiteLabel: false,
    byok: true,
  },
  PRO: {
    seats: 25,
    candidates: 5000,
    jobs: 50,
    ai: true,
    api: true,
    customPipeline: true,
    advancedAnalytics: true,
    sso: false,
    whiteLabel: false,
    byok: true,
  },
  ENTERPRISE: {
    seats: -1,
    candidates: -1,
    jobs: -1,
    ai: true,
    api: true,
    customPipeline: true,
    advancedAnalytics: true,
    sso: true,
    whiteLabel: true,
    byok: true,
  },
};

/** MKD list prices — create matching Stripe Price IDs in your dashboard. */
export const PLAN_DISPLAY: Record<
  PlanId,
  { name: string; priceMonthly: number; priceAnnual: number; currency: 'MKD' }
> = {
  FREE: { name: 'Free', priceMonthly: 0, priceAnnual: 0, currency: 'MKD' },
  STARTER: { name: 'Starter', priceMonthly: 1990, priceAnnual: 1590, currency: 'MKD' },
  PRO: { name: 'Professional', priceMonthly: 4990, priceAnnual: 3990, currency: 'MKD' },
  ENTERPRISE: { name: 'Enterprise', priceMonthly: 12990, priceAnnual: 10390, currency: 'MKD' },
};

/**
 * Check if a feature is available on a given plan
 */
export function hasFeature(plan: PlanId, feature: keyof PlanLimits): boolean {
  const limits = PLAN_LIMITS[plan];
  const value = limits[feature];
  if (typeof value === 'boolean') return value;
  return true; // numeric limits are checked separately
}

/**
 * Check if a numeric limit is exceeded
 */
export function isWithinLimit(plan: PlanId, resource: 'seats' | 'candidates' | 'jobs', current: number): boolean {
  const limit = getLimit(plan, resource);
  if (limit === -1) return true; // unlimited
  return current < limit;
}

/**
 * Get the current plan's limit for a resource
 */
export function getLimit(plan: PlanId, resource: 'seats' | 'candidates' | 'jobs'): number {
  const catalog = getCatalogPlan(plan);
  if (catalog) {
    if (resource === 'seats' && typeof catalog.maxUsers === 'number') return catalog.maxUsers;
    if (resource === 'jobs' && typeof catalog.maxJobs === 'number') return catalog.maxJobs;
    if (resource === 'candidates' && typeof catalog.maxCandidates === 'number') {
      return catalog.maxCandidates;
    }
  }
  return PLAN_LIMITS[plan][resource];
}

/**
 * Check if an organization is within its plan limit for a resource.
 * Queries current count from DB and compares to plan limit.
 * Returns { allowed, limit, current, plan } for use in route handlers.
 */
export async function checkOrgLimit(
  orgId: string,
  resource: 'seats' | 'candidates' | 'jobs'
): Promise<{ allowed: boolean; limit: number; current: number; plan: PlanId }> {
  let sub = await prisma.subscription.findUnique({ where: { organizationId: orgId } });
  if (!sub) {
    sub = await prisma.subscription.create({
      data: { organizationId: orgId, plan: 'FREE', status: 'ACTIVE', seats: 3 },
    });
  }
  const plan = sub.plan as PlanId;
  const limit = getLimit(plan, resource);

  let current = 0;
  if (resource === 'seats') {
    current = await prisma.user.count({ where: { organizationId: orgId, isActive: true } });
  } else if (resource === 'candidates') {
    // Candidate limits are metered per calendar month (see PLAN_LIMITS comment):
    // count candidates ADDED since the first of the current month, not the
    // lifetime total, so accumulated history never permanently blocks a tenant.
    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    current = await prisma.candidate.count({
      where: { organizationId: orgId, deletedAt: null, createdAt: { gte: monthStart } },
    });
  } else if (resource === 'jobs') {
    current = await prisma.job.count({
      where: { companyId: orgId, status: { not: 'Closed' }, deletedAt: null },
    });
  }

  const allowed = limit === -1 || current < limit;
  return { allowed, limit, current, plan };
}
