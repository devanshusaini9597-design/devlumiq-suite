/**
 * GET    /api/super-admin/tenants/[id]  — Full tenant detail
 * DELETE /api/super-admin/tenants/[id]  — Hard-delete tenant + all data
 *
 * Requires SUPER_ADMIN role.
 */
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { withSuperAdmin } from '@/lib/with-permission';

type Ctx = { params: Promise<{ id: string }> };

export const GET = withSuperAdmin(async (_req: NextRequest, ctx: Ctx) => {
  const { id } = await ctx.params;

  const company = await prisma.company.findUnique({
    where: { id },
    include: {
      subscription: true,
      _count: {
        select: { users: true, jobs: true, candidates: true },
      },
      users: {
        select: { id: true, name: true, email: true, role: true, createdAt: true },
        take: 10,
        orderBy: { createdAt: 'asc' },
      },
    },
  });

  if (!company) {
    return NextResponse.json({ error: 'Tenant not found' }, { status: 404 });
  }

  return NextResponse.json({ tenant: company });
});

export const DELETE = withSuperAdmin(async (_req: NextRequest, ctx: Ctx) => {
  const { id } = await ctx.params;

  const company = await prisma.company.findUnique({ where: { id }, select: { id: true, name: true } });
  if (!company) return NextResponse.json({ error: 'Tenant not found' }, { status: 404 });

  // Cascade delete — Prisma will handle relations with onDelete: Cascade
  await prisma.company.delete({ where: { id } });

  return NextResponse.json({ deleted: true, id, name: company.name });
});
