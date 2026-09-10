/**
 * POST /api/platform/super-admin/tenants/[id]/impersonate
 *   Body: { app: 'ATS' | 'HRMS' }
 *
 * Mints a single-use impersonation link into the target app and returns the
 * absolute URL for the operator to open. Fully audited. SUPER_ADMIN only.
 */
import { NextRequest, NextResponse } from 'next/server';
import { getPlatformSession } from '@/lib/platform-auth';
import { prisma } from '@/lib/blog-db';
import { callAppInternal, TargetApp } from '@/lib/platform-app-client';
import { recordAudit } from '@/lib/platform-audit';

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
  if (app !== 'ATS' && app !== 'HRMS') {
    return NextResponse.json({ error: 'app must be ATS or HRMS' }, { status: 400 });
  }

  const tenant = await prisma.platformTenant.findUnique({ where: { id } });
  if (!tenant) return NextResponse.json({ error: 'Tenant not found' }, { status: 404 });

  const appOrgId = app === 'ATS' ? tenant.atsOrgId : tenant.hrmsCompanyId;
  if (!appOrgId) {
    return NextResponse.json({ error: `This tenant is not linked to ${app}` }, { status: 409 });
  }

  const result = await callAppInternal(app, `/api/platform/internal/tenants/${appOrgId}/impersonate`, {
    method: 'POST',
  });

  if (!result.ok) {
    return NextResponse.json({ error: result.error || 'Impersonation failed' }, { status: result.status });
  }

  await recordAudit({
    action: 'impersonate_initiated',
    app,
    actor: session,
    targetTenantId: tenant.id,
    targetTenantName: tenant.name,
    metadata: { asUser: result.data?.asUser ?? null },
  });

  return NextResponse.json({
    ok: true,
    app,
    redirectUrl: result.data?.redirectUrl,
    asUser: result.data?.asUser ?? null,
    expiresInSeconds: result.data?.expiresInSeconds ?? 300,
  });
}
