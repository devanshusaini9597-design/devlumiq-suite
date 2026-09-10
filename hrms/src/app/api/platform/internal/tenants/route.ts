/**
 * GET /api/platform/internal/tenants
 *
 * Service-secret protected. Returns every HRMS tenant (company) so the landing
 * Platform Command Center can build a complete central registry — including
 * tenants not created via the unified bundle signup.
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
      atsOrgId: true,
      isSuspended: true,
      isDemo: true,
      plan: true,
      billingMode: true,
      subscriptionStatus: true,
      createdAt: true,
      users: {
        where: { role: 'HR_ADMIN', isActive: true },
        select: { id: true, email: true, name: true },
        orderBy: { createdAt: 'asc' },
        take: 1,
      },
      _count: { select: { users: true, employees: true } },
    },
  });

  return NextResponse.json({
    tenants: companies.map((c) => ({
      companyId: c.id,
      name: c.name,
      slug: c.slug,
      atsOrgId: c.atsOrgId,
      isSuspended: c.isSuspended,
      isDemo: c.isDemo,
      plan: c.plan,
      billingMode: c.billingMode,
      subscriptionStatus: c.subscriptionStatus,
      users: c._count.users,
      employees: c._count.employees,
      primaryAdmin: c.users[0] ?? null,
      createdAt: c.createdAt.toISOString(),
    })),
  });
}
