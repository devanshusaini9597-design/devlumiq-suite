import { NextRequest, NextResponse } from 'next/server';
import { getPlatformSession } from '@/lib/platform-auth';
import { prisma } from '@/lib/blog-db';

const SERVICE_SECRET = () => process.env.PLATFORM_SERVICE_SECRET || process.env.HRMS_SYNC_SECRET || '';

async function syncSuspendToApps(tenant: { atsOrgId: string | null; hrmsCompanyId: string | null }, suspend: boolean) {
  const atsUrl = process.env.ATS_INTERNAL_URL || process.env.NEXT_PUBLIC_ATS_URL || '';
  const hrmsUrl = process.env.HRMS_INTERNAL_URL || process.env.NEXT_PUBLIC_HRMS_URL || '';
  const headers = {
    'Content-Type': 'application/json',
    'x-platform-service-secret': SERVICE_SECRET(),
  };

  await Promise.all([
    tenant.atsOrgId && atsUrl
      ? fetch(`${atsUrl}/api/platform/internal/tenants/${tenant.atsOrgId}/suspend`, {
          method: 'POST',
          headers,
          body: JSON.stringify({ suspend }),
        })
      : null,
    tenant.hrmsCompanyId && hrmsUrl
      ? fetch(`${hrmsUrl}/api/platform/internal/tenants/${tenant.hrmsCompanyId}/suspend`, {
          method: 'POST',
          headers,
          body: JSON.stringify({ suspend }),
        })
      : null,
  ]);
}

export async function GET(request: NextRequest) {
  const session = await getPlatformSession();
  if (!session || session.role !== 'SUPER_ADMIN') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const search = searchParams.get('search') || '';
  const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10));
  const limit = Math.min(50, parseInt(searchParams.get('limit') || '15', 10));
  const skip = (page - 1) * limit;

  const where = search
    ? {
        OR: [
          { name: { contains: search } },
          { slug: { contains: search } },
        ],
      }
    : {};

  const [tenants, total] = await Promise.all([
    prisma.platformTenant.findMany({
      where,
      skip,
      take: limit,
      orderBy: { createdAt: 'desc' },
      include: {
        users: { select: { id: true, email: true, name: true, role: true }, take: 3 },
        _count: { select: { users: true } },
      },
    }),
    prisma.platformTenant.count({ where }),
  ]);

  return NextResponse.json({
    tenants: tenants.map((t) => ({
      id: t.id,
      name: t.name,
      slug: t.slug,
      atsOrgId: t.atsOrgId,
      hrmsCompanyId: t.hrmsCompanyId,
      isSuspended: t.isSuspended,
      atsPlan: t.atsPlan,
      hrmsPlan: t.hrmsPlan,
      users: t._count.users,
      primaryContact: t.users[0] ?? null,
      createdAt: t.createdAt.toISOString(),
    })),
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit) || 1,
    },
  });
}

export async function POST(request: NextRequest) {
  const session = await getPlatformSession();
  if (!session || session.role !== 'SUPER_ADMIN') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const { tenantId, suspend } = await request.json();
  if (!tenantId || typeof suspend !== 'boolean') {
    return NextResponse.json({ error: 'tenantId and suspend (boolean) required' }, { status: 400 });
  }

  const tenant = await prisma.platformTenant.update({
    where: { id: tenantId },
    data: {
      isSuspended: suspend,
      suspendedAt: suspend ? new Date() : null,
    },
  });

  await syncSuspendToApps(tenant, suspend);

  return NextResponse.json({
    ok: true,
    message: suspend ? `Suspended ${tenant.name}` : `Reinstated ${tenant.name}`,
  });
}
