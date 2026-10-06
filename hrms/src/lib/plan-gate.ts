/**
 * Plan gating helpers — enforce module access, storage, and HR admin seat caps.
 *
 * Enterprise rule:
 * - SELF_HOSTED / grandfathered tenants → full product access (Codester buyers stay happy)
 * - SAAS tenants → plan feature gates, seats, storage, and dunning locks
 */
import { NextResponse } from 'next/server';
import { prisma } from './prisma';
import {
  PlanFeature,
  PlanKey,
  PAST_DUE_GRACE_DAYS,
  UNLIMITED_TENANT_LIMITS,
  isUnlimitedEntitlement,
  minimumPlanForFeature,
  normalizeBillingMode,
  normalizePlan,
  parseDisabledModules,
  planHasFeature,
  planMaxHrAdmins,
  planMaxStorageMb,
  planSeats,
  type BillingMode,
} from './plans';

export interface CompanyPlanContext {
  companyId: string;
  plan: PlanKey;
  billingMode: BillingMode;
  /** True for SELF_HOSTED — skip hard feature/seat/dunning gates */
  entitlementsUnlocked: boolean;
  subscriptionStatus: string;
  maxEmployees: number;
  maxHrAdmins: number;
  maxStorageMb: number;
  storageUsedMb: number;
  gracePeriodEndsAt: Date | null;
  /** True when SAAS + PAST_DUE and grace window has expired */
  accessLocked: boolean;
  /** Operator per-tenant module kill-switch (blocks even if plan allows) */
  disabledModules: PlanFeature[];
}

export async function getCompanyPlanContext(companyId: string): Promise<CompanyPlanContext | null> {
  const company = await prisma.company.findUnique({
    where: { id: companyId },
    select: {
      plan: true,
      billingMode: true,
      subscriptionStatus: true,
      maxEmployees: true,
      maxHrAdmins: true,
      maxStorageMb: true,
      storageUsedMb: true,
      gracePeriodEndsAt: true,
      disabledModulesJson: true,
    },
  });
  if (!company) return null;

  const billingMode = normalizeBillingMode(company.billingMode);
  const entitlementsUnlocked = isUnlimitedEntitlement(billingMode);
  const plan = entitlementsUnlocked
    ? UNLIMITED_TENANT_LIMITS.plan
    : normalizePlan(company.plan);
  const status = company.subscriptionStatus ?? 'ACTIVE';
  const graceEnds = company.gracePeriodEndsAt;
  const accessLocked =
    !entitlementsUnlocked &&
    status === 'PAST_DUE' &&
    !!graceEnds &&
    graceEnds.getTime() < Date.now();

  return {
    companyId,
    plan,
    billingMode,
    entitlementsUnlocked,
    subscriptionStatus: status,
    maxEmployees: entitlementsUnlocked
      ? Math.max(company.maxEmployees || 0, UNLIMITED_TENANT_LIMITS.maxEmployees)
      : company.maxEmployees > 0
        ? company.maxEmployees
        : planSeats(plan),
    maxHrAdmins: entitlementsUnlocked
      ? Math.max(company.maxHrAdmins || 0, UNLIMITED_TENANT_LIMITS.maxHrAdmins)
      : company.maxHrAdmins > 0
        ? company.maxHrAdmins
        : planMaxHrAdmins(plan),
    maxStorageMb: entitlementsUnlocked
      ? Math.max(company.maxStorageMb || 0, UNLIMITED_TENANT_LIMITS.maxStorageMb)
      : company.maxStorageMb > 0
        ? company.maxStorageMb
        : planMaxStorageMb(plan),
    storageUsedMb: company.storageUsedMb ?? 0,
    gracePeriodEndsAt: graceEnds,
    accessLocked,
    disabledModules: parseDisabledModules(company.disabledModulesJson),
  };
}

export function upgradeRequiredResponse(feature: PlanFeature, currentPlan: PlanKey) {
  const required = minimumPlanForFeature(feature);
  return NextResponse.json(
    {
      error: `This feature requires the ${required} plan or higher.`,
      code: 'PLAN_UPGRADE_REQUIRED',
      feature,
      currentPlan,
      requiredPlan: required,
      upgradeUrl: '/hrms/settings/billing',
    },
    { status: 402 },
  );
}

export function accessLockedResponse(gracePeriodEndsAt: Date | null) {
  return NextResponse.json(
    {
      error: 'Subscription payment failed and the grace period has ended. Update billing to restore access.',
      code: 'SUBSCRIPTION_LOCKED',
      gracePeriodEndsAt,
      upgradeUrl: '/hrms/settings/billing',
    },
    { status: 402 },
  );
}

export function decidePlanFeatureAccess(
  feature: PlanFeature,
  ctx: Pick<CompanyPlanContext, 'disabledModules' | 'entitlementsUnlocked' | 'accessLocked' | 'plan'>,
): 'ok' | 'MODULE_DISABLED' | 'SUBSCRIPTION_LOCKED' | 'PLAN_UPGRADE_REQUIRED' {
  if (feature !== 'core' && ctx.disabledModules.includes(feature)) return 'MODULE_DISABLED';
  if (ctx.entitlementsUnlocked) return 'ok';
  if (ctx.accessLocked) return 'SUBSCRIPTION_LOCKED';
  if (!planHasFeature(ctx.plan, feature)) return 'PLAN_UPGRADE_REQUIRED';
  return 'ok';
}

/**
 * Enforce plan feature + optional PAST_DUE lock for an API route.
 * SELF_HOSTED tenants always pass.
 */
export async function enforcePlanFeature(
  companyId: string,
  feature: PlanFeature,
): Promise<NextResponse | null> {
  const ctx = await getCompanyPlanContext(companyId);
  if (!ctx) {
    return NextResponse.json({ error: 'Company not found' }, { status: 404 });
  }
  const decision = decidePlanFeatureAccess(feature, ctx);
  if (decision === 'MODULE_DISABLED') {
    return NextResponse.json(
      {
        error: 'This module has been disabled for your organization by the platform administrator.',
        code: 'MODULE_DISABLED',
        feature,
      },
      { status: 403 },
    );
  }
  if (decision === 'ok') return null;
  if (decision === 'SUBSCRIPTION_LOCKED') {
    return accessLockedResponse(ctx.gracePeriodEndsAt);
  }
  return upgradeRequiredResponse(feature, ctx.plan);
}

/**
 * Start or refresh the PAST_DUE grace window (default 7 days).
 * No-op for SELF_HOSTED tenants (never lock Codester buyers for Stripe state).
 */
export async function markPastDueWithGrace(companyId: string): Promise<void> {
  const company = await prisma.company.findUnique({
    where: { id: companyId },
    select: {
      billingMode: true,
      gracePeriodEndsAt: true,
      subscriptionStatus: true,
    },
  });
  if (!company || isUnlimitedEntitlement(company.billingMode)) {
    return;
  }

  const alreadyPastDue = company.subscriptionStatus === 'PAST_DUE';
  const graceStillValid =
    company.gracePeriodEndsAt && company.gracePeriodEndsAt.getTime() > Date.now();

  const gracePeriodEndsAt =
    alreadyPastDue && graceStillValid
      ? company.gracePeriodEndsAt!
      : new Date(Date.now() + PAST_DUE_GRACE_DAYS * 24 * 60 * 60 * 1000);

  await prisma.company.update({
    where: { id: companyId },
    data: {
      subscriptionStatus: 'PAST_DUE',
      gracePeriodEndsAt,
    },
  });

  await prisma.hRMSSubscription.updateMany({
    where: { companyId },
    data: { status: 'PAST_DUE', gracePeriodEndsAt },
  });
}

export async function clearPastDue(companyId: string, plan?: string): Promise<void> {
  await prisma.company.update({
    where: { id: companyId },
    data: {
      subscriptionStatus: 'ACTIVE',
      gracePeriodEndsAt: null,
      ...(plan ? { plan } : {}),
    },
  });
  await prisma.hRMSSubscription.updateMany({
    where: { companyId },
    data: { status: 'ACTIVE', gracePeriodEndsAt: null },
  });
}

/** Apply plan limits onto Company row — never shrinks SELF_HOSTED entitlements. */
export async function syncCompanyPlanLimits(companyId: string, plan: string): Promise<void> {
  const company = await prisma.company.findUnique({
    where: { id: companyId },
    select: { billingMode: true },
  });
  if (company && isUnlimitedEntitlement(company.billingMode)) {
    await prisma.company.update({
      where: { id: companyId },
      data: {
        plan: UNLIMITED_TENANT_LIMITS.plan,
        maxEmployees: UNLIMITED_TENANT_LIMITS.maxEmployees,
        maxHrAdmins: UNLIMITED_TENANT_LIMITS.maxHrAdmins,
        maxStorageMb: UNLIMITED_TENANT_LIMITS.maxStorageMb,
        subscriptionStatus: 'ACTIVE',
        gracePeriodEndsAt: null,
      },
    });
    return;
  }

  const key = normalizePlan(plan);
  await prisma.company.update({
    where: { id: companyId },
    data: {
      plan: key,
      maxEmployees: planSeats(key),
      maxHrAdmins: planMaxHrAdmins(key),
      maxStorageMb: planMaxStorageMb(key),
    },
  });
}

export async function assertHrAdminSeatAvailable(companyId: string): Promise<NextResponse | null> {
  const ctx = await getCompanyPlanContext(companyId);
  if (!ctx) return NextResponse.json({ error: 'Company not found' }, { status: 404 });
  if (ctx.entitlementsUnlocked) return null;

  const hrAdminCount = await prisma.authUser.count({
    where: { companyId, role: 'HR_ADMIN', isActive: true },
  });
  if (hrAdminCount >= ctx.maxHrAdmins) {
    return NextResponse.json(
      {
        error: `HR admin seat limit reached (${ctx.maxHrAdmins}). Upgrade your plan to add more admins.`,
        code: 'HR_ADMIN_LIMIT',
        maxHrAdmins: ctx.maxHrAdmins,
        upgradeUrl: '/hrms/settings/billing',
      },
      { status: 402 },
    );
  }
  return null;
}

export async function assertStorageAvailable(
  companyId: string,
  additionalMb: number,
): Promise<NextResponse | null> {
  const ctx = await getCompanyPlanContext(companyId);
  if (!ctx) return NextResponse.json({ error: 'Company not found' }, { status: 404 });
  if (ctx.entitlementsUnlocked) return null;

  if (ctx.storageUsedMb + additionalMb > ctx.maxStorageMb) {
    return NextResponse.json(
      {
        error: `Storage limit reached (${ctx.maxStorageMb} MB). Upgrade your plan or free up space.`,
        code: 'STORAGE_LIMIT',
        usedMb: ctx.storageUsedMb,
        maxStorageMb: ctx.maxStorageMb,
        upgradeUrl: '/hrms/settings/billing',
      },
      { status: 402 },
    );
  }
  return null;
}

export async function incrementStorageUsed(companyId: string, deltaMb: number): Promise<void> {
  if (deltaMb === 0) return;
  await prisma.company.update({
    where: { id: companyId },
    data: { storageUsedMb: { increment: deltaMb } },
  });
}

/**
 * Promote a tenant to SELF_HOSTED unlimited entitlements (safe for existing buyers).
 * Never deletes data.
 */
export async function grantSelfHostedUnlimited(companyId: string): Promise<void> {
  await prisma.company.update({
    where: { id: companyId },
    data: {
      billingMode: 'SELF_HOSTED',
      plan: UNLIMITED_TENANT_LIMITS.plan,
      maxEmployees: UNLIMITED_TENANT_LIMITS.maxEmployees,
      maxHrAdmins: UNLIMITED_TENANT_LIMITS.maxHrAdmins,
      maxStorageMb: UNLIMITED_TENANT_LIMITS.maxStorageMb,
      subscriptionStatus: 'ACTIVE',
      gracePeriodEndsAt: null,
      isSuspended: false,
    },
  });

  await prisma.hRMSSubscription.upsert({
    where: { companyId },
    create: {
      companyId,
      plan: 'ENTERPRISE',
      status: 'ACTIVE',
      seats: UNLIMITED_TENANT_LIMITS.seats,
      gracePeriodEndsAt: null,
    },
    update: {
      plan: 'ENTERPRISE',
      status: 'ACTIVE',
      seats: UNLIMITED_TENANT_LIMITS.seats,
      gracePeriodEndsAt: null,
    },
  });
}
