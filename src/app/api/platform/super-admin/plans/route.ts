/**
 * Super Admin — Plan CMS (edit SaaS catalog prices / copy / limits).
 * GET  /api/platform/super-admin/plans
 * PUT  /api/platform/super-admin/plans  body: { overrides: { STARTER: { monthlyPrice, ... } } }
 * POST /api/platform/super-admin/plans  body: { action: 'reset' }
 */
import { NextRequest, NextResponse } from 'next/server';
import { getPlatformSession } from '@/lib/platform-auth';
import { recordAudit } from '@/lib/platform-audit';
import {
  SAAS_PLAN_ORDER,
  SAAS_PLANS,
  getResolvedSaasPlans,
  getSaasPlanOverrides,
  saveSaasPlanOverrides,
  type SaasPlanCatalogOverrides,
  type SaasPlanId,
  type SaasPlanOverride,
} from '@/lib/saas-plans';

async function requireSuperAdmin() {
  const session = await getPlatformSession();
  if (!session || session.role !== 'SUPER_ADMIN') {
    return { error: NextResponse.json({ error: 'Forbidden' }, { status: 403 }) };
  }
  return { session };
}

function sanitizeOverride(raw: unknown): SaasPlanOverride | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const o = raw as Record<string, unknown>;
  const out: SaasPlanOverride = {};
  if (typeof o.name === 'string' && o.name.trim()) out.name = o.name.trim().slice(0, 80);
  if (typeof o.description === 'string') out.description = o.description.trim().slice(0, 400);
  if (typeof o.monthlyPrice === 'number' && Number.isFinite(o.monthlyPrice) && o.monthlyPrice >= 0) {
    out.monthlyPrice = Math.round(o.monthlyPrice);
  }
  if (typeof o.yearlyPrice === 'number' && Number.isFinite(o.yearlyPrice) && o.yearlyPrice >= 0) {
    out.yearlyPrice = Math.round(o.yearlyPrice);
  }
  if (typeof o.popular === 'boolean') out.popular = o.popular;
  if (typeof o.stripePriceIdMonthly === 'string') {
    out.stripePriceIdMonthly = o.stripePriceIdMonthly.trim().slice(0, 120);
  }
  if (typeof o.stripePriceIdYearly === 'string') {
    out.stripePriceIdYearly = o.stripePriceIdYearly.trim().slice(0, 120);
  }
  if (o.limits && typeof o.limits === 'object') {
    const lim = o.limits as Record<string, unknown>;
    const limits: SaasPlanOverride['limits'] = {};
    for (const key of [
      'maxUsers',
      'maxJobs',
      'maxCandidates',
      'maxEmployees',
      'storageGb',
      'apiCallsPerMonth',
    ] as const) {
      if (typeof lim[key] === 'number' && Number.isFinite(lim[key])) {
        limits[key] = Math.round(lim[key] as number);
      }
    }
    if (Object.keys(limits).length) out.limits = limits;
  }
  if (o.features && typeof o.features === 'object') {
    const feat = o.features as Record<string, unknown>;
    const features: SaasPlanOverride['features'] = {};
    for (const key of ['ats', 'hrms', 'platform'] as const) {
      if (Array.isArray(feat[key])) {
        features[key] = (feat[key] as unknown[])
          .filter((x): x is string => typeof x === 'string' && x.trim().length > 0)
          .map((x) => x.trim().slice(0, 120))
          .slice(0, 12);
      }
    }
    if (Object.keys(features).length) out.features = features;
  }
  return Object.keys(out).length ? out : undefined;
}

export async function GET() {
  const auth = await requireSuperAdmin();
  if ('error' in auth && auth.error) return auth.error;

  const [resolved, meta] = await Promise.all([getResolvedSaasPlans(), getSaasPlanOverrides()]);
  return NextResponse.json({
    defaults: SAAS_PLANS,
    resolved,
    overrides: meta.overrides,
    updatedAt: meta.updatedAt,
    updatedBy: meta.updatedBy,
    planIds: SAAS_PLAN_ORDER,
    note: 'List prices + Stripe Price IDs editable here. Limits sync to ATS/HRMS on save. Checkout uses CMS Price IDs when set, otherwise env STRIPE_BUNDLE_PRICE_*.',
  });
}

export async function PUT(request: NextRequest) {
  const auth = await requireSuperAdmin();
  if ('error' in auth && auth.error) return auth.error;

  const body = await request.json().catch(() => ({}));
  const rawOverrides = (body.overrides || {}) as Record<string, unknown>;
  const cleaned: SaasPlanCatalogOverrides = {};
  for (const id of SAAS_PLAN_ORDER) {
    const sanitized = sanitizeOverride(rawOverrides[id]);
    if (sanitized) cleaned[id as SaasPlanId] = sanitized;
  }

  const resolved = await saveSaasPlanOverrides(cleaned, auth.session!.email);
  await recordAudit({
    action: 'plan_catalog_updated',
    app: 'PLATFORM',
    actor: auth.session!,
    metadata: { plans: Object.keys(cleaned) },
  });

  // Push limit catalog to ATS + HRMS so enforcement matches Plan CMS.
  const { callAppInternal } = await import('@/lib/platform-app-client');
  const payload = {
    plans: Object.fromEntries(
      SAAS_PLAN_ORDER.map((id) => [
        id,
        {
          maxUsers: resolved[id].limits.maxUsers,
          maxJobs: resolved[id].limits.maxJobs,
          maxCandidates: resolved[id].limits.maxCandidates,
          maxEmployees: resolved[id].limits.maxEmployees,
          storageGb: resolved[id].limits.storageGb,
          monthlyPrice: resolved[id].monthlyPrice,
          yearlyPrice: resolved[id].yearlyPrice,
          name: resolved[id].name,
        },
      ]),
    ),
  };
  const [atsPush, hrmsPush] = await Promise.all([
    callAppInternal('ATS', '/api/platform/internal/plan-catalog', {
      method: 'POST',
      body: payload,
    }),
    callAppInternal('HRMS', '/api/platform/internal/plan-catalog', {
      method: 'POST',
      body: payload,
    }),
  ]);

  return NextResponse.json({
    ok: true,
    resolved,
    overrides: cleaned,
    synced: {
      ats: Boolean(atsPush?.ok),
      hrms: Boolean(hrmsPush?.ok),
      atsError: atsPush?.ok ? undefined : atsPush?.error,
      hrmsError: hrmsPush?.ok ? undefined : hrmsPush?.error,
    },
  });
}

export async function POST(request: NextRequest) {
  const auth = await requireSuperAdmin();
  if ('error' in auth && auth.error) return auth.error;

  const body = await request.json().catch(() => ({}));
  if (body.action !== 'reset') {
    return NextResponse.json({ error: 'Unsupported action' }, { status: 400 });
  }

  const resolved = await saveSaasPlanOverrides({}, auth.session!.email);
  await recordAudit({
    action: 'plan_catalog_reset',
    app: 'PLATFORM',
    actor: auth.session!,
  });

  return NextResponse.json({ ok: true, resolved, overrides: {} });
}
