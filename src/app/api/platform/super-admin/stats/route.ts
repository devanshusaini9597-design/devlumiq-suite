/**
 * Platform service proxy — aggregate ATS + HRMS stats for unified Super Admin.
 */
import { NextResponse } from 'next/server';
import { getPlatformSession } from '@/lib/platform-auth';
import { prisma } from '@/lib/blog-db';

const SERVICE_SECRET = () => process.env.PLATFORM_SERVICE_SECRET || '';

type AppFetchResult = {
  ok: boolean;
  data: Record<string, unknown> | null;
  error: string | null;
};

async function fetchAppStats(baseUrl: string, path: string): Promise<AppFetchResult> {
  if (!baseUrl) {
    return { ok: false, data: null, error: 'App URL not configured' };
  }
  if (!SERVICE_SECRET()) {
    return { ok: false, data: null, error: 'PLATFORM_SERVICE_SECRET not set' };
  }
  try {
    const res = await fetch(`${baseUrl}${path}`, {
      headers: { 'x-platform-service-secret': SERVICE_SECRET() },
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) {
      const body = await res.text().catch(() => '');
      return {
        ok: false,
        data: null,
        error: `HTTP ${res.status}${body ? `: ${body.slice(0, 120)}` : ''}`,
      };
    }
    return { ok: true, data: await res.json(), error: null };
  } catch (e) {
    const msg = e instanceof Error ? e.message : 'Unreachable';
    return { ok: false, data: null, error: msg };
  }
}

export async function GET() {
  const session = await getPlatformSession();
  if (!session || session.role !== 'SUPER_ADMIN') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const atsUrl = process.env.ATS_INTERNAL_URL || process.env.NEXT_PUBLIC_ATS_URL || '';
  const hrmsUrl = process.env.HRMS_INTERNAL_URL || process.env.NEXT_PUBLIC_HRMS_URL || '';

  const [atsResult, hrmsResult, platformTenants, platformUsers] = await Promise.all([
    fetchAppStats(atsUrl, '/api/platform/internal/stats'),
    fetchAppStats(hrmsUrl, '/api/platform/internal/stats'),
    prisma.platformTenant.count(),
    prisma.platformUser.count({ where: { role: { not: 'SUPER_ADMIN' } } }),
  ]);

  const atsOverview = (atsResult.data as { overview?: Record<string, number> } | null)?.overview;
  const hrmsOverview = (hrmsResult.data as { overview?: Record<string, number> } | null)?.overview;

  const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  const [newTenants30d, suspendedTenants] = await Promise.all([
    prisma.platformTenant.count({ where: { createdAt: { gte: thirtyDaysAgo } } }),
    prisma.platformTenant.count({ where: { isSuspended: true } }),
  ]);

  const recentTenants = await prisma.platformTenant.findMany({
    take: 10,
    orderBy: { createdAt: 'desc' },
    include: { _count: { select: { users: true } } },
  });

  return NextResponse.json({
    overview: {
      platformTenants,
      platformUsers,
      newTenantsLast30d: newTenants30d,
      atsTenants: atsResult.ok ? (atsOverview?.totalTenants ?? 0) : null,
      hrmsTenants: hrmsResult.ok ? (hrmsOverview?.totalTenants ?? 0) : null,
      atsJobs: atsResult.ok ? (atsOverview?.totalJobs ?? 0) : null,
      atsCandidates: atsResult.ok ? (atsOverview?.totalCandidates ?? 0) : null,
      hrmsEmployees: hrmsResult.ok ? (hrmsOverview?.totalEmployees ?? 0) : null,
      suspendedTenants,
    },
    connections: {
      ats: { ok: atsResult.ok, error: atsResult.error, url: atsUrl || null },
      hrms: { ok: hrmsResult.ok, error: hrmsResult.error, url: hrmsUrl || null },
    },
    ats: atsResult.data,
    hrms: hrmsResult.data,
    recentTenants: recentTenants.map((t) => ({
      id: t.id,
      name: t.name,
      slug: t.slug,
      atsOrgId: t.atsOrgId,
      hrmsCompanyId: t.hrmsCompanyId,
      isSuspended: t.isSuspended,
      atsPlan: t.atsPlan,
      hrmsPlan: t.hrmsPlan,
      users: t._count.users,
      createdAt: t.createdAt.toISOString(),
    })),
  });
}
