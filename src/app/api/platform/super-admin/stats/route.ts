/**
 * Platform service proxy — aggregate ATS + HRMS stats for unified Super Admin.
 */
import { NextResponse } from 'next/server';
import { getPlatformSession } from '@/lib/platform-auth';
import { prisma } from '@/lib/blog-db';

const SERVICE_SECRET = () => process.env.PLATFORM_SERVICE_SECRET || process.env.HRMS_SYNC_SECRET || '';

async function fetchAppStats(baseUrl: string, path: string) {
  const res = await fetch(`${baseUrl}${path}`, {
    headers: { 'x-platform-service-secret': SERVICE_SECRET() },
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) return null;
  return res.json();
}

export async function GET() {
  const session = await getPlatformSession();
  if (!session || session.role !== 'SUPER_ADMIN') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const atsUrl = process.env.ATS_INTERNAL_URL || process.env.NEXT_PUBLIC_ATS_URL || '';
  const hrmsUrl = process.env.HRMS_INTERNAL_URL || process.env.NEXT_PUBLIC_HRMS_URL || '';

  const [atsStats, hrmsStats, platformTenants, platformUsers] = await Promise.all([
    atsUrl ? fetchAppStats(atsUrl, '/api/platform/internal/stats') : null,
    hrmsUrl ? fetchAppStats(hrmsUrl, '/api/platform/internal/stats') : null,
    prisma.platformTenant.count(),
    prisma.platformUser.count({ where: { role: { not: 'SUPER_ADMIN' } } }),
  ]);

  const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  const newTenants30d = await prisma.platformTenant.count({
    where: { createdAt: { gte: thirtyDaysAgo } },
  });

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
      atsTenants: atsStats?.overview?.totalTenants ?? 0,
      hrmsTenants: hrmsStats?.overview?.totalTenants ?? 0,
      atsJobs: atsStats?.overview?.totalJobs ?? 0,
      atsCandidates: atsStats?.overview?.totalCandidates ?? 0,
      hrmsEmployees: hrmsStats?.overview?.totalEmployees ?? 0,
      suspendedTenants: await prisma.platformTenant.count({ where: { isSuspended: true } }),
    },
    ats: atsStats,
    hrms: hrmsStats,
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
