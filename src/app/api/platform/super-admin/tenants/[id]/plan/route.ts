/**
 * POST /api/platform/super-admin/tenants/[id]/plan
 *   Body: { app: 'ATS'|'HRMS', plan: 'FREE'|'STARTER'|'PRO'|'ENTERPRISE', grantUnlimited?: boolean }
 *
 * Manual per-tenant plan override in the target app (bypasses Stripe). Mirrors
 * the chosen plan onto the platform registry and audits the change.
 * SUPER_ADMIN only.
 */
import { NextRequest, NextResponse } from 'next/server';
import { getPlatformSession } from '@/lib/platform-auth';
import { prisma } from '@/lib/blog-db';
import { callAppInternal, TargetApp } from '@/lib/platform-app-client';
import { recordAudit } from '@/lib/platform-audit';

const VALID = ['FREE', 'STARTER', 'PRO', 'ENTERPRISE'];

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await getPlatformSession();
  if (!session || session.role !== 'SUPER_ADMIN') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const { id } = await params;
  const body = await request.json().catch(() => ({}));
  const app = String(body.app || '').toUpperCase() as TargetApp;
  const plan = String(body.plan || '').toUpperCase();
  const grantUnlimited = body.grantUnlimited === true;

  if (app !== 'ATS' && app !== 'HRMS') {
    return NextResponse.json({ error: 'app must be ATS or HRMS' }, { status: 400 });
  }
  if (!grantUnlimited && !VALID.includes(plan)) {
    return NextResponse.json({ error: `Invalid plan. Valid: ${VALID.join(', ')}` }, { status: 400 });
  }

  const tenant = await prisma.platformTenant.findUnique({ where: { id } });
  if (!tenant) return NextResponse.json({ error: 'Tenant not found' }, { status: 404 });

  const appOrgId = app === 'ATS' ? tenant.atsOrgId : tenant.hrmsCompanyId;
  if (!appOrgId) return NextResponse.json({ error: `Tenant not linked to ${app}` }, { status: 409 });

  const result = await callAppInternal(app, `/api/platform/internal/tenants/${appOrgId}/plan`, {
    method: 'POST',
    body: grantUnlimited ? { grantUnlimited: true } : { plan },
  });
  if (!result.ok) return NextResponse.json({ error: result.error }, { status: result.status });

  const effectivePlan = result.data?.plan ?? plan;

  await prisma.platformTenant.update({
    where: { id },
    data: app === 'ATS' ? { atsPlan: effectivePlan } : { hrmsPlan: effectivePlan },
  });

  await recordAudit({
    action: grantUnlimited ? 'plan_override_unlimited' : 'plan_override',
    app,
    actor: session,
    targetTenantId: tenant.id,
    targetTenantName: tenant.name,
    metadata: { plan: effectivePlan, grantUnlimited },
  });

  return NextResponse.json({ ok: true, app, ...result.data });
}
