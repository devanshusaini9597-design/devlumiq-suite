/**
 * GET /api/platform/super-admin/tenants/[id]
 * DELETE /api/platform/super-admin/tenants/[id]
 *
 * Merged ATS + HRMS detail for one platform tenant. Powers the Command Center
 * tenant drawer (plan, usage, billing, modules). SUPER_ADMIN only.
 *
 * DELETE soft-archives the linked ATS/HRMS companies, then removes the
 * PlatformTenant registry row (cascades platform users). Codester buyers on
 * separate installs are never affected.
 */
import { NextRequest, NextResponse } from 'next/server';
import { getPlatformSession } from '@/lib/platform-auth';
import { prisma } from '@/lib/blog-db';
import { callAppInternal } from '@/lib/platform-app-client';
import { recordAudit } from '@/lib/platform-audit';
import { jsonWithRequestId } from '@/lib/request-id';

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await getPlatformSession();
  if (!session || session.role !== 'SUPER_ADMIN') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const { id } = await params;
  const tenant = await prisma.platformTenant.findUnique({
    where: { id },
    include: { users: { select: { id: true, email: true, name: true, role: true } } },
  });
  if (!tenant) return NextResponse.json({ error: 'Tenant not found' }, { status: 404 });

  const [ats, hrms] = await Promise.all([
    tenant.atsOrgId
      ? callAppInternal('ATS', `/api/platform/internal/tenants/${tenant.atsOrgId}`)
      : Promise.resolve(null),
    tenant.hrmsCompanyId
      ? callAppInternal('HRMS', `/api/platform/internal/tenants/${tenant.hrmsCompanyId}`)
      : Promise.resolve(null),
  ]);

  return NextResponse.json({
    tenant: {
      id: tenant.id,
      name: tenant.name,
      slug: tenant.slug,
      atsOrgId: tenant.atsOrgId,
      hrmsCompanyId: tenant.hrmsCompanyId,
      isSuspended: tenant.isSuspended,
      atsPlan: tenant.atsPlan,
      hrmsPlan: tenant.hrmsPlan,
      createdAt: tenant.createdAt.toISOString(),
      users: tenant.users,
    },
    ats: ats?.ok ? ats.data : null,
    atsError: ats && !ats.ok ? ats.error : null,
    hrms: hrms?.ok ? hrms.data : null,
    hrmsError: hrms && !hrms.ok ? hrms.error : null,
  });
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await getPlatformSession();
  if (!session || session.role !== 'SUPER_ADMIN') {
    return jsonWithRequestId(request, { error: 'Forbidden' }, { status: 403 });
  }

  const { id } = await params;
  const tenant = await prisma.platformTenant.findUnique({ where: { id } });
  if (!tenant) return jsonWithRequestId(request, { error: 'Tenant not found' }, { status: 404 });

  const [atsDel, hrmsDel] = await Promise.all([
    tenant.atsOrgId
      ? callAppInternal('ATS', `/api/platform/internal/tenants/${tenant.atsOrgId}/delete`, {
          method: 'POST',
          body: {},
        })
      : Promise.resolve(null),
    tenant.hrmsCompanyId
      ? callAppInternal('HRMS', `/api/platform/internal/tenants/${tenant.hrmsCompanyId}/delete`, {
          method: 'POST',
          body: {},
        })
      : Promise.resolve(null),
  ]);

  await prisma.platformTenant.delete({ where: { id: tenant.id } });

  await recordAudit({
    action: 'tenant_deleted',
    actor: session,
    targetTenantId: tenant.id,
    targetTenantName: tenant.name,
    metadata: {
      atsOrgId: tenant.atsOrgId,
      hrmsCompanyId: tenant.hrmsCompanyId,
      atsDeleteOk: atsDel ? atsDel.ok : null,
      hrmsDeleteOk: hrmsDel ? hrmsDel.ok : null,
      atsError: atsDel && !atsDel.ok ? atsDel.error : null,
      hrmsError: hrmsDel && !hrmsDel.ok ? hrmsDel.error : null,
    },
  });

  return jsonWithRequestId(request, {
    ok: true,
    message: `Deleted ${tenant.name} from this installation`,
    warnings: [
      atsDel && !atsDel.ok ? `ATS: ${atsDel.error}` : null,
      hrmsDel && !hrmsDel.ok ? `HRMS: ${hrmsDel.error}` : null,
    ].filter(Boolean),
  });
}
