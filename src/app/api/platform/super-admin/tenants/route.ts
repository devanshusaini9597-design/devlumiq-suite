import { NextRequest, NextResponse } from 'next/server';
import { getPlatformSession } from '@/lib/platform-auth';
import { prisma } from '@/lib/blog-db';
import { recordAudit } from '@/lib/platform-audit';
import { callAppInternal } from '@/lib/platform-app-client';
import { jsonWithRequestId } from '@/lib/request-id';

const SERVICE_SECRET = () => process.env.PLATFORM_SERVICE_SECRET || '';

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

type LiveAts = {
  orgId: string;
  users?: number;
  jobs?: number;
  candidates?: number;
  plan?: string;
  isDemo?: boolean;
  primaryAdmin?: { email: string; name: string } | null;
};

type LiveHrms = {
  companyId: string;
  users?: number;
  employees?: number;
  plan?: string;
  billingMode?: string;
  isDemo?: boolean;
  primaryAdmin?: { email: string; name: string } | null;
};

export async function GET(request: NextRequest) {
  const session = await getPlatformSession();
  if (!session || session.role !== 'SUPER_ADMIN') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const search = searchParams.get('search') || '';
  const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10));
  const limit = Math.min(50, parseInt(searchParams.get('limit') || '25', 10));
  const skip = (page - 1) * limit;

  const where = search
    ? {
        OR: [
          { name: { contains: search } },
          { slug: { contains: search } },
        ],
      }
    : {};

  const [tenants, total, atsRes, hrmsRes] = await Promise.all([
    prisma.platformTenant.findMany({
      where,
      skip,
      take: limit,
      orderBy: { createdAt: 'desc' },
      include: {
        users: {
          select: { id: true, email: true, name: true, role: true },
          orderBy: { createdAt: 'asc' },
          take: 3,
        },
        _count: { select: { users: true } },
      },
    }),
    prisma.platformTenant.count({ where }),
    callAppInternal<{ tenants: LiveAts[] }>('ATS', '/api/platform/internal/tenants'),
    callAppInternal<{ tenants: LiveHrms[] }>('HRMS', '/api/platform/internal/tenants'),
  ]);

  const atsById = new Map<string, LiveAts>();
  for (const a of atsRes.ok ? atsRes.data?.tenants ?? [] : []) {
    atsById.set(a.orgId, a);
  }
  const hrmsById = new Map<string, LiveHrms>();
  for (const h of hrmsRes.ok ? hrmsRes.data?.tenants ?? [] : []) {
    hrmsById.set(h.companyId, h);
  }

  return NextResponse.json({
    tenants: tenants.map((t) => {
      const ats = t.atsOrgId ? atsById.get(t.atsOrgId) : undefined;
      const hrms = t.hrmsCompanyId ? hrmsById.get(t.hrmsCompanyId) : undefined;
      const platformContact = t.users[0]
        ? { email: t.users[0].email, name: t.users[0].name, source: 'platform' as const }
        : null;
      const liveContact =
        ats?.primaryAdmin
          ? { email: ats.primaryAdmin.email, name: ats.primaryAdmin.name, source: 'ats' as const }
          : hrms?.primaryAdmin
            ? { email: hrms.primaryAdmin.email, name: hrms.primaryAdmin.name, source: 'hrms' as const }
            : null;
      const primaryContact = platformContact || liveContact;

      return {
        id: t.id,
        name: t.name,
        slug: t.slug,
        atsOrgId: t.atsOrgId,
        hrmsCompanyId: t.hrmsCompanyId,
        isSuspended: t.isSuspended,
        atsPlan: ats?.plan ?? t.atsPlan,
        hrmsPlan: hrms?.plan ?? t.hrmsPlan,
        hrmsBillingMode: hrms?.billingMode ?? null,
        platformUsers: t._count.users,
        atsUsers: ats?.users ?? null,
        hrmsUsers: hrms?.users ?? null,
        hrmsEmployees: hrms?.employees ?? null,
        atsJobs: ats?.jobs ?? null,
        atsCandidates: ats?.candidates ?? null,
        isDemo: Boolean(ats?.isDemo || hrms?.isDemo),
        linked: {
          ats: Boolean(t.atsOrgId),
          hrms: Boolean(t.hrmsCompanyId),
        },
        primaryContact,
        createdAt: t.createdAt.toISOString(),
      };
    }),
    live: {
      atsOk: atsRes.ok,
      hrmsOk: hrmsRes.ok,
      atsError: atsRes.ok ? null : atsRes.error ?? null,
      hrmsError: hrmsRes.ok ? null : hrmsRes.error ?? null,
    },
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
    return jsonWithRequestId(request, { error: 'Forbidden' }, { status: 403 });
  }

  const { tenantId, suspend } = await request.json();
  if (!tenantId || typeof suspend !== 'boolean') {
    return jsonWithRequestId(request, { error: 'tenantId and suspend (boolean) required' }, { status: 400 });
  }

  const tenant = await prisma.platformTenant.update({
    where: { id: tenantId },
    data: {
      isSuspended: suspend,
      suspendedAt: suspend ? new Date() : null,
    },
  });

  await syncSuspendToApps(tenant, suspend);

  await recordAudit({
    action: suspend ? 'tenant_suspended' : 'tenant_reinstated',
    actor: session,
    targetTenantId: tenant.id,
    targetTenantName: tenant.name,
    metadata: { atsOrgId: tenant.atsOrgId, hrmsCompanyId: tenant.hrmsCompanyId },
  });

  return jsonWithRequestId(request, {
    ok: true,
    message: suspend ? `Suspended ${tenant.name}` : `Reinstated ${tenant.name}`,
  });
}
