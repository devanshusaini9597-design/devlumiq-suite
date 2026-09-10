/**
 * GET  /api/platform/internal/tenants/[id]/modules — list module states
 * POST /api/platform/internal/tenants/[id]/modules — toggle a module
 *   Body: { module: PlanFeature; enabled: boolean }
 *
 * Service-secret protected. Persists an operator per-tenant kill-switch in
 * Company.disabledModulesJson. When a module is disabled it is blocked by
 * enforcePlanFeature even if the tenant's plan (or SELF_HOSTED mode) allows it.
 */
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { isPlatformServiceRequest } from '@/lib/platform-internal';
import {
  TOGGLEABLE_MODULES,
  parseDisabledModules,
  planHasFeature,
  normalizePlan,
  PlanFeature,
} from '@/lib/plans';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  if (!isPlatformServiceRequest(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const { id } = await params;

  const company = await prisma.company.findUnique({
    where: { id },
    select: { id: true, name: true, plan: true, disabledModulesJson: true },
  });
  if (!company) return NextResponse.json({ error: 'Tenant not found' }, { status: 404 });

  const disabled = parseDisabledModules(company.disabledModulesJson);
  const planKey = normalizePlan(company.plan);

  return NextResponse.json({
    companyId: id,
    companyName: company.name,
    modules: TOGGLEABLE_MODULES.map((feature) => ({
      module: feature,
      inPlan: planHasFeature(planKey, feature),
      enabled: !disabled.includes(feature),
    })),
  });
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  if (!isPlatformServiceRequest(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const { id } = await params;

  const body = await request.json().catch(() => ({}));
  const moduleKey = body.module as PlanFeature;
  const enabled = body.enabled;

  if (!moduleKey || !TOGGLEABLE_MODULES.includes(moduleKey)) {
    return NextResponse.json(
      { error: `Invalid module. Valid values: ${TOGGLEABLE_MODULES.join(', ')}` },
      { status: 400 },
    );
  }
  if (typeof enabled !== 'boolean') {
    return NextResponse.json({ error: '`enabled` must be a boolean' }, { status: 400 });
  }

  const company = await prisma.company.findUnique({
    where: { id },
    select: { id: true, name: true, disabledModulesJson: true },
  });
  if (!company) return NextResponse.json({ error: 'Tenant not found' }, { status: 404 });

  const disabled = new Set(parseDisabledModules(company.disabledModulesJson));
  if (enabled) disabled.delete(moduleKey);
  else disabled.add(moduleKey);

  await prisma.company.update({
    where: { id },
    data: { disabledModulesJson: JSON.stringify([...disabled]) },
  });

  return NextResponse.json({
    ok: true,
    companyId: id,
    companyName: company.name,
    module: moduleKey,
    enabled,
  });
}
