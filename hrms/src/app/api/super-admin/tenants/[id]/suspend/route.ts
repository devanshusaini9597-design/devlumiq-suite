/**
 * POST /api/super-admin/tenants/[id]/suspend
 * Body: { suspend: boolean }
 *
 * Suspends or unsuspends an HRMS tenant. Suspended tenants are blocked at
 * resolveAuthUser() — every authenticated route in the app rejects with
 * null auth as soon as the company.isSuspended flag is true.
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

  if (typeof body?.suspend !== 'boolean') {
    return NextResponse.json({ error: 'Body must contain { suspend: boolean }' }, { status: 400 });
  }

  const company = await prisma.company.findUnique({ where: { id }, select: { id: true, name: true } });
  if (!company) return NextResponse.json({ error: 'Tenant not found' }, { status: 404 });

  const updated = await prisma.company.update({
    where: { id },
    data: {
      isSuspended: body.suspend,
      suspendedAt: body.suspend ? new Date() : null,
    },
    select: { id: true, name: true, isSuspended: true, suspendedAt: true },
  });

  await prisma.platformAuditLog.create({
    data: {
      action: body.suspend ? 'tenant_suspended' : 'tenant_reinstated',
      performedBy: auth.authUser.id,
      targetCompanyId: id,
      metadata: JSON.stringify({ tenantName: company.name }),
    },
  }).catch(() => {});

  return NextResponse.json({
    tenant: updated,
    message: body.suspend
      ? `Tenant "${company.name}" has been suspended.`
      : `Tenant "${company.name}" has been reinstated.`,
  });
}
