/**
 * GET /api/platform/internal/tenants
 *
 * Service-secret protected. Returns every ATS tenant (company) so the landing
 * Platform Command Center can build/refresh a complete central registry —
 * including tenants that were NOT created through the unified bundle signup.
 */
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { isPlatformServiceRequest } from '@/lib/platform-internal';

export async function GET(request: NextRequest) {
  if (!isPlatformServiceRequest(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const companies = await prisma.company.findMany({
    where: { NOT: { slug: { startsWith: '__deleted__' } } },
    orderBy: { createdAt: 'desc' },
    select: {
      id: true,
      name: true,
      slug: true,
      isSuspended: true,
      isDemo: true,
      createdAt: true,
      subscription: { select: { plan: true, status: true } },
      users: {
        where: { role: 'ADMIN', isActive: true },
        select: { id: true, email: true, name: true },
        orderBy: { createdAt: 'asc' },
        take: 1,
      },
      _count: {
        select: {
          users: true,
          jobs: { where: { deletedAt: null } },
          candidates: { where: { deletedAt: null } },
        },
      },
    },
  });

  return NextResponse.json({
    tenants: companies.map((c) => ({
      orgId: c.id,
      name: c.name,
      slug: c.slug,
      isSuspended: c.isSuspended,
      isDemo: c.isDemo,
      plan: c.subscription?.plan ?? 'FREE',
      subscriptionStatus: c.subscription?.status ?? 'ACTIVE',
      users: c._count.users,
      jobs: c._count.jobs,
      candidates: c._count.candidates,
      primaryAdmin: c.users[0] ?? null,
      createdAt: c.createdAt.toISOString(),
    })),
  });
}
