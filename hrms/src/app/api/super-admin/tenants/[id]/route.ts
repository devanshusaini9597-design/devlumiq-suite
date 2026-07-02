/**
 * GET    /api/super-admin/tenants/[id]  — Full tenant detail
 * DELETE /api/super-admin/tenants/[id]  — Hard-delete tenant + all data
 *
 * Requires SUPER_ADMIN role.
 */
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireSuperAdmin } from '@/lib/server-auth';

type Ctx = { params: Promise<{ id: string }> };

export async function GET(req: Request, ctx: Ctx) {
  const auth = await requireSuperAdmin(req);
  if (!auth) {
    return NextResponse.json({ error: 'Forbidden: Super Admin only' }, { status: 403 });
  }

  const { id } = await ctx.params;

  const company = await prisma.company.findUnique({
    where: { id },
    include: {
      Subscription: true,
      CompanySettings: true,
      _count: {
        select: { users: true, employees: true },
      },
      users: {
        select: { id: true, name: true, email: true, role: true, isActive: true, createdAt: true },
        take: 10,
        orderBy: { createdAt: 'asc' },
      },
    },
  });

  if (!company) {
    return NextResponse.json({ error: 'Tenant not found' }, { status: 404 });
  }

  return NextResponse.json({ tenant: company });
}

export async function DELETE(req: Request, ctx: Ctx) {
  const auth = await requireSuperAdmin(req);
  if (!auth) {
    return NextResponse.json({ error: 'Forbidden: Super Admin only' }, { status: 403 });
  }

  const { id } = await ctx.params;

  const company = await prisma.company.findUnique({ where: { id }, select: { id: true, name: true } });
  if (!company) return NextResponse.json({ error: 'Tenant not found' }, { status: 404 });

  // Cascade delete — Prisma will handle relations with onDelete: Cascade
  await prisma.company.delete({ where: { id } });

  await prisma.platformAuditLog.create({
    data: {
      action: 'tenant_deleted',
      performedBy: auth.authUser.id,
      targetCompanyId: id,
      metadata: JSON.stringify({ tenantName: company.name }),
    },
  }).catch(() => {});

  return NextResponse.json({ deleted: true, id, name: company.name });
}
