import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { withOrgPermission } from '@/lib/with-permission';
import { assertModuleEnabled } from '@/lib/tenant-modules';
import { stageToDisplay, labelToStageCode } from '@/lib/api-helpers';

const FUNNEL_STAGES = ['APPLIED', 'SCREENING', 'INTERVIEW', 'OFFER', 'HIRED'];

function normalizeStage(stage: string): string {
  const code = labelToStageCode(stage) || String(stage || '').toUpperCase();
  return code === 'JOINED' ? 'HIRED' : code;
}

function stageOrder(stage: string): number {
  const idx = FUNNEL_STAGES.indexOf(normalizeStage(stage));
  return idx >= 0 ? idx : -1;
}

function getDateFilter(period: string): Date {
  const now = new Date();
  switch (period) {
    case '7d':
      return new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    case '90d':
      return new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);
    case '1y':
      return new Date(now.getTime() - 365 * 24 * 60 * 60 * 1000);
    case '30d':
    default:
      return new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
  }
}

function periodDays(period: string): number {
  switch (period) {
    case '7d':
      return 7;
    case '90d':
      return 90;
    case '1y':
      return 365;
    case '30d':
    default:
      return 30;
  }
}

function startOfDay(d: Date) {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}

function pctChange(current: number, previous: number): number | null {
  if (previous === 0) return current > 0 ? 100 : null;
  return Number((((current - previous) / previous) * 100).toFixed(1));
}

export const GET = withOrgPermission('VIEW_ANALYTICS', async (request: NextRequest, _ctx, session) => {
  try {
    const moduleGate = await assertModuleEnabled(session.organizationId!, 'ANALYTICS');
    if (moduleGate) return moduleGate;

    const { searchParams } = new URL(request.url);
    const period = searchParams.get('period') || '30d';
    const jobId = searchParams.get('jobId');
    const dateFilter = getDateFilter(period);
    const days = periodDays(period);
    const prevStart = new Date(dateFilter.getTime() - days * 24 * 60 * 60 * 1000);
    const orgId = session.organizationId!;

    const orgJobs = await prisma.job.findMany({
      where: { companyId: orgId, deletedAt: null },
      select: { id: true, title: true },
      orderBy: { title: 'asc' },
    });
    const orgJobIds = orgJobs.map((j) => j.id);

    if (orgJobIds.length === 0) {
      return NextResponse.json({
        period,
        stats: {
          totalApplicants: 0,
          totalCandidates: 0,
          hires: 0,
          avgTimeToHire: 0,
          conversionRate: 0,
          conversionRates: [],
          topSources: [],
          interviews: 0,
          offersSent: 0,
          offerAcceptanceRate: 0,
          deltas: {
            applicants: null,
            hires: null,
            conversionRate: null,
            interviews: null,
          },
        },
        funnel: FUNNEL_STAGES.map((s) => ({ stage: stageToDisplay(s), count: 0 })),
        pipeline: FUNNEL_STAGES.map((s) => ({ stage: stageToDisplay(s), count: 0 })),
        topPositions: [],
        dailyTrend: [],
        volumeTrend: [],
        jobs: [],
      });
    }

    const activeJobFilter =
      jobId && orgJobIds.includes(jobId) ? { jobId } : { jobId: { in: orgJobIds } };

    const [
      applications,
      prevApplications,
      candidates,
      prevCandidates,
      timeToHireRows,
      offers,
      prevOffers,
      interviewCount,
      prevInterviews,
    ] = await Promise.all([
      prisma.application.findMany({
        where: { ...activeJobFilter, appliedAt: { gte: dateFilter } },
        select: {
          stage: true,
          appliedAt: true,
          hiredAt: true,
          updatedAt: true,
          jobId: true,
          job: { select: { title: true } },
          candidate: { select: { source: true } },
        },
      }),
      prisma.application.findMany({
        where: {
          ...activeJobFilter,
          appliedAt: { gte: prevStart, lt: dateFilter },
        },
        select: { stage: true, appliedAt: true, hiredAt: true },
      }),
      prisma.candidate.findMany({
        where: {
          organizationId: orgId,
          deletedAt: null,
          createdAt: { gte: dateFilter },
        },
        select: { source: true, createdAt: true },
      }),
      prisma.candidate.count({
        where: {
          organizationId: orgId,
          deletedAt: null,
          createdAt: { gte: prevStart, lt: dateFilter },
        },
      }),
      prisma.timeToHireMetric.findMany({
        where: {
          appliedAt: { gte: dateFilter },
          ...activeJobFilter,
          totalTimeToHire: { not: null },
        },
        select: { totalTimeToHire: true },
      }),
      prisma.offerLetter.findMany({
        where: { ...activeJobFilter, createdAt: { gte: dateFilter } },
        select: { status: true, createdAt: true },
      }),
      prisma.offerLetter.count({
        where: {
          ...activeJobFilter,
          createdAt: { gte: prevStart, lt: dateFilter },
          status: { not: 'draft' },
        },
      }),
      prisma.interviewEvent.count({
        where: {
          start: { gte: dateFilter },
          jobId: jobId && orgJobIds.includes(jobId) ? jobId : { in: orgJobIds },
        },
      }),
      prisma.interviewEvent.count({
        where: {
          start: { gte: prevStart, lt: dateFilter },
          jobId: jobId && orgJobIds.includes(jobId) ? jobId : { in: orgJobIds },
        },
      }),
    ]);

    const isHired = (stage: string) => normalizeStage(stage) === 'HIRED';

    const hired = applications.filter((a) => isHired(a.stage));
    const prevHired = prevApplications.filter((a) => isHired(a.stage));

    let avgTimeToHire = 0;
    if (timeToHireRows.length > 0) {
      avgTimeToHire = Math.round(
        timeToHireRows.reduce((s, t) => s + (t.totalTimeToHire || 0), 0) /
          timeToHireRows.length /
          24,
      );
    } else if (hired.length > 0) {
      const dayVals = hired
        .map((a) => {
          const end = a.hiredAt ?? a.updatedAt;
          const ms = end.getTime() - a.appliedAt.getTime();
          return ms > 0 ? ms / (1000 * 60 * 60 * 24) : null;
        })
        .filter((d): d is number => d !== null);
      if (dayVals.length) {
        avgTimeToHire = Math.round(dayVals.reduce((s, d) => s + d, 0) / dayVals.length);
      }
    }

    const pipeline = FUNNEL_STAGES.map((stage) => {
      const count = applications.filter((a) => normalizeStage(a.stage) === stage).length;
      return { stage: stageToDisplay(stage), count };
    });

    const funnel = FUNNEL_STAGES.map((stage, i) => {
      const count = applications.filter((a) => stageOrder(a.stage) >= i).length;
      return { stage: stageToDisplay(stage), count };
    });

    const conversionRates = FUNNEL_STAGES.slice(0, -1).map((stage, i) => {
      const reached = applications.filter((a) => stageOrder(a.stage) >= i).length;
      const next = applications.filter((a) => stageOrder(a.stage) >= i + 1).length;
      return {
        stage: stageToDisplay(stage),
        conversionRate: reached > 0 ? Number(((next / reached) * 100).toFixed(1)) : 0,
      };
    });

    const sourceMap: Record<string, { source: string; applicants: number; hires: number }> = {};
    for (const c of candidates) {
      const src = c.source || 'Direct';
      if (!sourceMap[src]) sourceMap[src] = { source: src, applicants: 0, hires: 0 };
      sourceMap[src].applicants += 1;
    }
    for (const a of applications) {
      const src = a.candidate?.source || 'Direct';
      if (!sourceMap[src]) sourceMap[src] = { source: src, applicants: 0, hires: 0 };
      if (isHired(a.stage)) sourceMap[src].hires += 1;
    }
    const topSources = Object.values(sourceMap)
      .sort((a, b) => b.applicants - a.applicants)
      .slice(0, 8);

    const positionMap = applications.reduce(
      (acc, a) => {
        const title = a.job?.title ?? 'Unknown';
        acc[title] = (acc[title] || 0) + 1;
        return acc;
      },
      {} as Record<string, number>,
    );
    const topPositions = Object.entries(positionMap)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8)
      .map(([position, count]) => ({ position, count }));

    // Application volume series for bar chart
    const dayMs = 24 * 60 * 60 * 1000;
    let bucketCount: number;
    let bucketMs: number;
    if (period === '7d') {
      bucketCount = 7;
      bucketMs = dayMs;
    } else if (period === '30d') {
      bucketCount = 14;
      bucketMs = dayMs * 2;
    } else if (period === '90d') {
      bucketCount = 12;
      bucketMs = dayMs * 7;
    } else {
      bucketCount = 12;
      bucketMs = dayMs * 30;
    }

    const seriesStart = startOfDay(dateFilter);
    const dailyTrend = Array.from({ length: bucketCount }, (_, i) => {
      const start = new Date(seriesStart.getTime() + i * bucketMs);
      const end = new Date(start.getTime() + bucketMs - 1);
      const count = applications.filter((a) => {
        const t = a.appliedAt.getTime();
        return t >= start.getTime() && t <= end.getTime();
      }).length;
      const label =
        period === '1y'
          ? start.toLocaleDateString('en-US', { month: 'short' })
          : period === '90d'
            ? start.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
            : start.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      return { date: label, count };
    });

    const volumeTrend = Array.from({ length: bucketCount }, (_, i) => {
      const start = new Date(seriesStart.getTime() + i * bucketMs);
      const end = new Date(start.getTime() + bucketMs - 1);
      const slice = applications.filter((a) => {
        const t = a.appliedAt.getTime();
        return t >= start.getTime() && t <= end.getTime();
      });
      const label =
        period === '1y'
          ? start.toLocaleDateString('en-US', { month: 'short' })
          : start.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      return {
        month: label,
        applicants: slice.length,
        hires: slice.filter((a) => isHired(a.stage)).length,
      };
    });

    const offersSent = offers.filter((o) =>
      ['sent', 'viewed', 'negotiating', 'accepted', 'declined', 'expired'].includes(o.status),
    ).length;
    const offersAccepted = offers.filter((o) => o.status === 'accepted').length;

    const conversionRate =
      applications.length > 0
        ? Number(((hired.length / applications.length) * 100).toFixed(1))
        : 0;
    const prevConversion =
      prevApplications.length > 0
        ? Number(((prevHired.length / prevApplications.length) * 100).toFixed(1))
        : 0;

    return NextResponse.json({
      period,
      generatedAt: new Date().toISOString(),
      stats: {
        totalApplicants: applications.length,
        totalCandidates: candidates.length,
        hires: hired.length,
        avgTimeToHire,
        conversionRate,
        conversionRates,
        topSources,
        interviews: interviewCount,
        offersSent,
        offerAcceptanceRate:
          offersSent > 0 ? Number(((offersAccepted / offersSent) * 100).toFixed(1)) : 0,
        deltas: {
          applicants: pctChange(applications.length, prevApplications.length),
          hires: pctChange(hired.length, prevHired.length),
          conversionRate: pctChange(conversionRate, prevConversion),
          interviews: pctChange(interviewCount, prevInterviews),
          candidates: pctChange(candidates.length, prevCandidates),
          offers: pctChange(offersSent, prevOffers),
        },
      },
      funnel,
      pipeline,
      topPositions,
      dailyTrend,
      volumeTrend,
      jobs: orgJobs.map((j) => ({ id: j.id, title: j.title })),
    });
  } catch (error) {
    console.error('Error fetching analytics:', error);
    return NextResponse.json({ error: 'Failed to fetch analytics' }, { status: 500 });
  }
});
