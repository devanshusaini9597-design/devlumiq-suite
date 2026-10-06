/**
 * Central SaaS plan definitions — seats, storage, role caps, and module gates.
 * Keep billing UI, webhooks, and API gates in sync via this module.
 *
 * Do not import Node fs at the top of this file: the client pricing page
 * imports PLANS from here, and Turbopack will 500 API routes if fs is bundled.
 */

export type PlanKey = 'FREE' | 'STARTER' | 'PRO' | 'ENTERPRISE';

export type PlanFeature =
  | 'core'
  | 'payroll'
  | 'training'
  | 'assets'
  | 'onboarding'
  | 'performance'
  | 'compensation'
  | 'recruitment'
  | 'surveys'
  | 'analytics'
  | 'audit_logs'
  | 'doc_templates'
  | 'sso';

export interface PlanDefinition {
  key: PlanKey;
  name: string;
  /** Max active employees */
  seats: number;
  /** Max AuthUsers with HR_ADMIN role */
  maxHrAdmins: number;
  /** Document/asset storage quota in MB */
  maxStorageMb: number;
  /** Max metered API calls per calendar month (SAAS mode) */
  maxApiCallsPerMonth: number;
  /** Monthly list price (display currency) */
  price: number;
  features: PlanFeature[];
  description: string;
}

export const PLAN_ORDER: PlanKey[] = ['FREE', 'STARTER', 'PRO', 'ENTERPRISE'];

export const PLANS: Record<PlanKey, PlanDefinition> = {
  FREE: {
    key: 'FREE',
    name: 'Free',
    seats: 10,
    maxHrAdmins: 1,
    maxStorageMb: 100,
    maxApiCallsPerMonth: 2_000,
    price: 0,
    features: ['core'],
    description: 'Core HR for small teams getting started.',
  },
  STARTER: {
    key: 'STARTER',
    name: 'Starter',
    seats: 25,
    maxHrAdmins: 2,
    maxStorageMb: 1024,
    maxApiCallsPerMonth: 20_000,
    price: 1990,
    features: ['core', 'training', 'assets', 'onboarding'],
    description: 'People ops for growing teams.',
  },
  PRO: {
    key: 'PRO',
    name: 'Pro',
    seats: 100,
    maxHrAdmins: 5,
    maxStorageMb: 10240,
    maxApiCallsPerMonth: 100_000,
    price: 4990,
    features: [
      'core',
      'payroll',
      'training',
      'assets',
      'onboarding',
      'performance',
      'compensation',
      'recruitment',
      'surveys',
      'analytics',
      'audit_logs',
      'doc_templates',
    ],
    description: 'Full HR suite with payroll, performance, and talent.',
  },
  ENTERPRISE: {
    key: 'ENTERPRISE',
    name: 'Enterprise',
    seats: 999,
    maxHrAdmins: 50,
    maxStorageMb: 102400,
    maxApiCallsPerMonth: 1_000_000,
    price: 12990,
    features: [
      'core',
      'payroll',
      'training',
      'assets',
      'onboarding',
      'performance',
      'compensation',
      'recruitment',
      'surveys',
      'analytics',
      'audit_logs',
      'doc_templates',
      'sso',
    ],
    description: 'Unlimited scale with SSO and dedicated support.',
  },
};

/** Days of continued access after payment failure before access is locked */
export const PAST_DUE_GRACE_DAYS = 7;

export function normalizePlan(plan: string | null | undefined): PlanKey {
  const p = (plan ?? 'FREE').toUpperCase();
  if (p === 'STARTER' || p === 'PRO' || p === 'ENTERPRISE' || p === 'FREE') return p;
  return 'FREE';
}

export function planHasFeature(plan: string | null | undefined, feature: PlanFeature): boolean {
  const key = normalizePlan(plan);
  return PLANS[key].features.includes(feature);
}

function catalogPlan(key: PlanKey) {
  if (typeof window !== 'undefined') return undefined;
  try {
    // Lazy so the client bundle never traces fs in plan-catalog-runtime.
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { getCatalogPlan } = require('./plan-catalog-runtime') as typeof import('./plan-catalog-runtime');
    return getCatalogPlan(key);
  } catch {
    return undefined;
  }
}

export function planSeats(plan: string | null | undefined): number {
  const key = normalizePlan(plan);
  const catalog = catalogPlan(key);
  if (typeof catalog?.maxEmployees === 'number') return catalog.maxEmployees;
  if (typeof catalog?.maxUsers === 'number') return catalog.maxUsers;
  return PLANS[key].seats;
}

export function planMaxHrAdmins(plan: string | null | undefined): number {
  return PLANS[normalizePlan(plan)].maxHrAdmins;
}

export function planMaxStorageMb(plan: string | null | undefined): number {
  const key = normalizePlan(plan);
  const catalog = catalogPlan(key);
  if (typeof catalog?.storageGb === 'number') {
    return catalog.storageGb < 0 ? 999999 : catalog.storageGb * 1024;
  }
  return PLANS[key].maxStorageMb;
}

export function planMaxApiCalls(plan: string | null | undefined): number {
  return PLANS[normalizePlan(plan)].maxApiCallsPerMonth;
}

/** Map URL path prefixes → required plan feature */
export const MODULE_FEATURE_MAP: Record<string, PlanFeature> = {
  '/hrms/payroll': 'payroll',
  '/hrms/payslips': 'payroll',
  '/hrms/tax': 'payroll',
  '/hrms/performance': 'performance',
  '/hrms/compensation': 'compensation',
  '/hrms/recruitment': 'recruitment',
  '/hrms/jobs': 'recruitment',
  '/hrms/surveys': 'surveys',
  '/hrms/analytics': 'analytics',
  '/hrms/audit-logs': 'audit_logs',
  '/hrms/doc-templates': 'doc_templates',
  '/hrms/training': 'training',
  '/hrms/assets': 'assets',
  '/hrms/onboarding': 'onboarding',
};

export const API_FEATURE_MAP: Record<string, PlanFeature> = {
  '/api/hrms/payroll': 'payroll',
  '/api/hrms/payslips': 'payroll',
  '/api/hrms/tax': 'payroll',
  '/api/hrms/performance': 'performance',
  '/api/hrms/compensation': 'compensation',
  '/api/hrms/recruitment': 'recruitment',
  '/api/hrms/jobs': 'recruitment',
  '/api/hrms/surveys': 'surveys',
  '/api/hrms/analytics': 'analytics',
  '/api/hrms/audit-logs': 'audit_logs',
  '/api/hrms/doc-templates': 'doc_templates',
  '/api/hrms/training': 'training',
  '/api/hrms/assets': 'assets',
  '/api/hrms/onboarding': 'onboarding',
};

export function featureForPath(pathname: string, map: Record<string, PlanFeature>): PlanFeature | null {
  const entries = Object.entries(map).sort((a, b) => b[0].length - a[0].length);
  for (const [prefix, feature] of entries) {
    if (pathname === prefix || pathname.startsWith(prefix + '/')) return feature;
  }
  return null;
}

export function minimumPlanForFeature(feature: PlanFeature): PlanKey {
  for (const key of PLAN_ORDER) {
    if (PLANS[key].features.includes(feature)) return key;
  }
  return 'ENTERPRISE';
}

/** Features an operator can enable/disable per tenant from the Command Center. */
export const TOGGLEABLE_MODULES: PlanFeature[] = [
  'payroll',
  'training',
  'assets',
  'onboarding',
  'performance',
  'compensation',
  'recruitment',
  'surveys',
  'analytics',
  'audit_logs',
  'doc_templates',
  'sso',
];

/** Parse the Company.disabledModulesJson kill-switch into a feature set. */
export function parseDisabledModules(json: string | null | undefined): PlanFeature[] {
  if (!json) return [];
  try {
    const arr = JSON.parse(json);
    if (!Array.isArray(arr)) return [];
    return arr.filter((f): f is PlanFeature => TOGGLEABLE_MODULES.includes(f as PlanFeature));
  } catch {
    return [];
  }
}

/** Tenant commercial mode */
export type BillingMode = 'SELF_HOSTED' | 'SAAS';

/**
 * SELF_HOSTED (default): Codester / single-tenant / legacy buyers — full product, no hard gates.
 * SAAS: multi-tenant metered billing — plan feature + seat + dunning gates apply.
 *
 * Override default for new tenants with env HRMS_DEFAULT_BILLING_MODE=SAAS|SELF_HOSTED.
 */
export function normalizeBillingMode(mode: string | null | undefined): BillingMode {
  const m = (mode ?? '').toUpperCase();
  if (m === 'SAAS') return 'SAAS';
  return 'SELF_HOSTED';
}

export function isUnlimitedEntitlement(billingMode: string | null | undefined): boolean {
  return normalizeBillingMode(billingMode) === 'SELF_HOSTED';
}

/** Default for newly created companies (provision, demo, bootstrap). */
export function defaultBillingModeForNewTenant(): BillingMode {
  return normalizeBillingMode(process.env.HRMS_DEFAULT_BILLING_MODE || 'SELF_HOSTED');
}

/** Generous limits applied to SELF_HOSTED / grandfathered tenants (never shrinks buyer data). */
export const UNLIMITED_TENANT_LIMITS = {
  plan: 'ENTERPRISE' as PlanKey,
  maxEmployees: 9999,
  maxHrAdmins: 100,
  maxStorageMb: 1_048_576, // 1 TB
  seats: 9999,
} as const;

