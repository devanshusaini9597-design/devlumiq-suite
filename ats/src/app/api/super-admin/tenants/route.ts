/**
 * GET  /api/super-admin/tenants  — List all tenants with stats
 *
 * Requires SUPER_ADMIN role. Set a user's role to SUPER_ADMIN in the DB:
 *   UPDATE "User" SET role = 'SUPER_ADMIN' WHERE email = 'you@example.com';
 */
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { ciFilter } from '@/lib/db-helpers';
import { withSuperAdmin } from '@/lib/with-permission';

export const GET = withSuperAdmin(async (req: NextRequest) => {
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
        subscription: { select: { plan: true, status: true, currentPeriodEnd: true } },
        _count: {
          select: { users: true, jobs: true, candidates: true },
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
      website: c.website,
      logoUrl: c.logoUrl,
      isPublished: c.isPublished,
      isSuspended: c.isSuspended,
      suspendedAt: c.suspendedAt,
      createdAt: c.createdAt,
      plan: c.subscription?.plan ?? 'FREE',
      subscriptionStatus: c.subscription?.status ?? 'ACTIVE',
      currentPeriodEnd: c.subscription?.currentPeriodEnd ?? null,
      users: c._count.users,
      jobs: c._count.jobs,
      candidates: c._count.candidates,
    })),
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  });
});
