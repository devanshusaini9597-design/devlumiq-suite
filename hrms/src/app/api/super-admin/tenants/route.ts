/**
 * GET /api/super-admin/tenants — List all HRMS tenants with stats
 *
 * Requires SUPER_ADMIN role. Set a user's role to SUPER_ADMIN in the DB:
 *   UPDATE "AuthUser" SET role = 'SUPER_ADMIN' WHERE email = 'you@example.com';
 */
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { ciFilter } from '@/lib/db-helpers';
import { requireSuperAdmin } from '@/lib/server-auth';

export async function GET(req: Request) {
  const auth = await requireSuperAdmin(req);
  if (!auth) {
    return NextResponse.json({ error: 'Forbidden: Super Admin only' }, { status: 403 });
  }

  const { searchParams } = new URL(req.url);
  const page = Math.max(1, parseInt(searchParams.get('page') ?? '1'));
  const limit = Math.min(100, Math.max(1, parseInt(searchParams.get('limit') ?? '20')));
  const search = searchParams.get('search') ?? '';
  const skip = (page - 1) * limit;

  const where = search
    ? { OR: [{ name: { contains: search, ...ciFilter() } }, { slug: { contains: search, ...ciFilter() } }] }
    : {};

  const [companies, total] = await Promise.all([
    prisma.company.findMany({
      where,
      skip,
      take: limit,
      orderBy: { createdAt: 'desc' },
      include: {
        Subscription: { select: { plan: true, status: true, currentPeriodEnd: true } },
        _count: {
          select: { users: true, employees: true },
        },
      },
    }),
    prisma.company.count({ where }),
  ]);

  return NextResponse.json({
    tenants: companies.map((c) => ({
      id: c.id,
      name: c.name,
      slug: c.slug,
      isDemo: c.isDemo,
      isSuspended: c.isSuspended,
      suspendedAt: c.suspendedAt,
      createdAt: c.createdAt,
      plan: c.Subscription?.plan ?? c.plan ?? 'FREE',
      subscriptionStatus: c.Subscription?.status ?? c.subscriptionStatus ?? 'ACTIVE',
      currentPeriodEnd: c.Subscription?.currentPeriodEnd ?? null,
      maxEmployees: c.maxEmployees,
      users: c._count.users,
      employees: c._count.employees,
      atsOrgId: c.atsOrgId,
    })),
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  });
}
