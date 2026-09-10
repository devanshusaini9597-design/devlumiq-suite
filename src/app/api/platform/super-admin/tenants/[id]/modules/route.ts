/**
 * GET  /api/platform/super-admin/tenants/[id]/modules?app=ATS|HRMS
 * POST /api/platform/super-admin/tenants/[id]/modules
 *   Body: { app: 'ATS'|'HRMS', module: string, enabled: boolean }
 *
 * Per-tenant module management across both apps. Fully audited. SUPER_ADMIN only.
 */
import { NextRequest, NextResponse } from 'next/server';
import { getPlatformSession } from '@/lib/platform-auth';
import { prisma } from '@/lib/blog-db';
import { callAppInternal, TargetApp } from '@/lib/platform-app-client';
import { recordAudit } from '@/lib/platform-audit';

function resolveAppOrg(
  tenant: { atsOrgId: string | null; hrmsCompanyId: string | null },
  app: TargetApp,
) {
  return app === 'ATS' ? tenant.atsOrgId : tenant.hrmsCompanyId;
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await getPlatformSession();
  if (!session || session.role !== 'SUPER_ADMIN') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }
  const { id } = await params;
  const app = String(new URL(request.url).searchParams.get('app') || '').toUpperCase() as TargetApp;
  if (app !== 'ATS' && app !== 'HRMS') {
    return NextResponse.json({ error: 'app must be ATS or HRMS' }, { status: 400 });
  }

  const tenant = await prisma.platformTenant.findUnique({ where: { id } });
  if (!tenant) return NextResponse.json({ error: 'Tenant not found' }, { status: 404 });

  const appOrgId = resolveAppOrg(tenant, app);
  if (!appOrgId) return NextResponse.json({ error: `Tenant not linked to ${app}` }, { status: 409 });

  const result = await callAppInternal(app, `/api/platform/internal/tenants/${appOrgId}/modules`);
  if (!result.ok) return NextResponse.json({ error: result.error }, { status: result.status });
  return NextResponse.json(result.data);
}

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
  const module = body.module;
  const enabled = body.enabled;

  if (app !== 'ATS' && app !== 'HRMS') {
    return NextResponse.json({ error: 'app must be ATS or HRMS' }, { status: 400 });
  }
  if (typeof enabled !== 'boolean' || !module) {
    return NextResponse.json({ error: 'module and enabled (boolean) required' }, { status: 400 });
  }

  const tenant = await prisma.platformTenant.findUnique({ where: { id } });
  if (!tenant) return NextResponse.json({ error: 'Tenant not found' }, { status: 404 });

  const appOrgId = resolveAppOrg(tenant, app);
  if (!appOrgId) return NextResponse.json({ error: `Tenant not linked to ${app}` }, { status: 409 });

  const result = await callAppInternal(app, `/api/platform/internal/tenants/${appOrgId}/modules`, {
    method: 'POST',
    body: { module, enabled },
  });
  if (!result.ok) return NextResponse.json({ error: result.error }, { status: result.status });

  await recordAudit({
    action: enabled ? 'module_enabled' : 'module_disabled',
    app,
    actor: session,
    targetTenantId: tenant.id,
    targetTenantName: tenant.name,
    metadata: { module },
  });

  return NextResponse.json(result.data);
}
