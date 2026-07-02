/**
 * POST /api/super-admin/tenants/[id]/suspend
 * Body: { suspend: boolean }
 *
 * Suspends or unsuspends a tenant. Suspended tenants get 403 on all
 * protected routes (enforced via middleware isSuspended check).
 */
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { withSuperAdmin } from '@/lib/with-permission';

type Ctx = { params: Promise<{ id: string }> };

export const POST = withSuperAdmin(async (req: NextRequest, ctx: Ctx) => {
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

  return NextResponse.json({
    tenant: updated,
    message: body.suspend
      ? `Tenant "${company.name}" has been suspended.`
      : `Tenant "${company.name}" has been reinstated.`,
  });
});
