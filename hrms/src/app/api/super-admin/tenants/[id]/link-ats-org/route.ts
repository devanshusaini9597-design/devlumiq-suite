/**
 * POST /api/super-admin/tenants/[id]/link-ats-org
 * Body: { atsOrgId: string | null }
 *
 * Sets (or clears) the atsOrgId on an HRMS Organization, enabling the
 * ATS → HRMS hired-to-employee sync for that company.
 *
 * Super Admin only. Bypasses HRMS_SYNC_SECRET — this is an internal
 * privileged operation, not an inter-service call.
 */
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireSuperAdmin } from '@/lib/server-auth';

type Ctx = { params: Promise<{ id: string }> };

export async function POST(req: Request, ctx: Ctx) {
  const auth = await requireSuperAdmin(req);
  if (!auth) {
    return NextResponse.json({ error: 'Forbidden: Super Admin only' }, { status: 403 });
  }

  const { id } = await ctx.params;
  const body = await req.json().catch(() => null);

  // atsOrgId may be a non-empty string (link) or null/empty string (unlink)
  const rawAtsOrgId: string | null = body?.atsOrgId ?? null;
  const atsOrgId = rawAtsOrgId?.trim() || null;

  const company = await prisma.company.findUnique({
    where: { id },
    select: { id: true, name: true, atsOrgId: true },
  });

  if (!company) {
    return NextResponse.json({ error: 'Tenant not found' }, { status: 404 });
  }

  // Guard: if linking, make sure no other org already holds this atsOrgId
  if (atsOrgId) {
    const conflict = await prisma.company.findFirst({
      where: { atsOrgId, NOT: { id } },
      select: { id: true, name: true },
    });
    if (conflict) {
      return NextResponse.json(
        { error: `ATS org ${atsOrgId} is already linked to "${conflict.name}" (${conflict.id}).` },
        { status: 409 },
      );
    }
  }

  const updated = await prisma.company.update({
    where: { id },
    data: { atsOrgId },
    select: { id: true, name: true, atsOrgId: true },
  });

  // Audit trail (best-effort)
  try {
    await prisma.platformAuditLog.create({
      data: {
        action: atsOrgId ? 'SUPER_ADMIN_LINK_ATS_ORG' : 'SUPER_ADMIN_UNLINK_ATS_ORG',
        performedBy: auth.authUser.id,
        targetCompanyId: id,
        metadata: JSON.stringify({ previous: company.atsOrgId, next: atsOrgId }),
      },
    });
  } catch { /* audit log is best-effort */ }

  return NextResponse.json({
    success: true,
    message: atsOrgId
      ? `"${updated.name}" linked to ATS org ${atsOrgId}.`
      : `"${updated.name}" unlinked from ATS org.`,
    organization: updated,
  });
}
