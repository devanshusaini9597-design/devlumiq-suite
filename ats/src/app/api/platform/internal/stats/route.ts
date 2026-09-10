import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { isPlatformServiceRequest } from '@/lib/platform-internal';

export async function GET(request: NextRequest) {
  if (!isPlatformServiceRequest(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const now = new Date();
  const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

  const [totalTenants, totalJobs, totalCandidates, newTenantsLast30d] = await Promise.all([
    prisma.company.count(),
    prisma.job.count(),
    prisma.candidate.count(),
    prisma.company.count({ where: { createdAt: { gte: thirtyDaysAgo } } }),
  ]);

  return NextResponse.json({
    overview: {
      totalTenants,
      totalJobs,
      totalCandidates,
      newTenantsLast30d,
    },
  });
}
