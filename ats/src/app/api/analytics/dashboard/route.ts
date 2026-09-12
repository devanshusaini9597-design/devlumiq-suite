import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { withOrgPermission } from '@/lib/with-permission';
import { assertModuleEnabled } from '@/lib/tenant-modules';
import { stageToDisplay, labelToStageCode } from '@/lib/api-helpers';

const FUNNEL_STAGES = ['APPLIED', 'SCREENING', 'INTERVIEW', 'OFFER', 'HIRED'];

function normalizeStage(stage: string): string {
  return labelToStageCode(stage) || String(stage || '').toUpperCase();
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

// GET /api/analytics/dashboard - Live analytics from applications/candidates
export const GET = withOrgPermission('VIEW_ANALYTICS', async (request: NextRequest, _ctx, session) => {
  try {
    const moduleGate = await assertModuleEnabled(session.organizationId!, 'ANALYTICS');
    if (moduleGate) return moduleGate;

    const { searchParams } = new URL(request.url);
    const period = searchParams.get('period') || '30d';
    const jobId = searchParams.get('jobId');
    const dateFilter = getDateFilter(period);
    const orgId = session.organizationId!;

    const orgJobs = await prisma.job.findMany({
      where: { companyId: orgId },
      select: { id: true, title: true },
    });
    const orgJobIds = orgJobs.map((j) => j.id);
    const jobFilter = jobId && orgJobIds.includes(jobId)
      ? { jobId }
      : orgJobIds.length > 0
        ? { jobId: { in: orgJobIds } }
        : { jobId: { in: ['__none__'] } };

    const [applications, candidates, timeToHireRows, offers, interviews] = await Promise.all([
      prisma.application.findMany({
        where: {
          ...jobFilter,
          appliedAt: { gte: dateFilter },
        },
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
      prisma.candidate.findMany({
        where: { organizationId: orgId, createdAt: { gte: dateFilter } },
        select: { source: true, createdAt: true },
      }),
      prisma.timeToHireMetric.findMany({
        where: {
          appliedAt: { gte: dateFilter },
          ...jobFilter,
          totalTimeToHire: { not: null },
        },
        select: { totalTimeToHire: true },
      }),
      prisma.offerLetter.findMany({
        where: { ...jobFilter, createdAt: { gte: dateFilter } },
        select: { status: true },
      }),
      prisma.interviewEvent.count({
        where: { ...jobFilter, start: { gte: dateFilter } },
      }),
    ]);

    const hired = applications.filter((a) => {
      const s = normalizeStage(a.stage);
      return s === 'HIRED' || s === 'JOINED';
    });

    let avgTimeToHire = 0;
    if (timeToHireRows.length > 0) {
      avgTimeToHire = Math.round(
        timeToHireRows.reduce((s, t) => s + (t.totalTimeToHire || 0), 0) / timeToHireRows.length / 24
      );
    } else if (hired.length > 0) {
      const days = hired
        .map((a) => {
          const end = a.hiredAt ?? a.updatedAt;
          const ms = end.getTime() - a.appliedAt.getTime();
          return ms > 0 ? ms / (1000 * 60 * 60 * 24) : null;
        })
        .filter((d): d is number => d !== null);
      if (days.length) avgTimeToHire = Math.round(days.reduce((s, d) => s + d, 0) / days.length);
    }

    const pipelineMetrics = FUNNEL_STAGES.map((stage) => {
      const count = applications.filter((a) => {
        const s = normalizeStage(a.stage);
        if (stage === 'HIRED') return s === 'HIRED' || s === 'JOINED';
        return s === stage;
      }).length;
      return { stageName: stageToDisplay(stage), candidatesIn: count, candidatesOut: count };
    });

    const conversionRates = FUNNEL_STAGES.slice(0, -1).map((stage, i) => {
      const reached = applications.filter((a) => {
        const s = normalizeStage(a.stage);
        const order = FUNNEL_STAGES.indexOf(s === 'JOINED' ? 'HIRED' : s);
        return order >= i;
      }).length;
      const next = applications.filter((a) => {
        const s = normalizeStage(a.stage);
        const order = FUNNEL_STAGES.indexOf(s === 'JOINED' ? 'HIRED' : s);
        return order >= i + 1;
      }).length;
      return {
        stage: stageToDisplay(stage),
        conversionRate: reached > 0 ? Number(((next / reached) * 100).toFixed(1)) : 0,
      };
    });

    const sourceMap = candidates.reduce((acc, c) => {
      const src = c.source || 'Direct';
      if (!acc[src]) acc[src] = { source: src, applicants: 0, hires: 0 };
      acc[src].applicants += 1;
      return acc;
    }, {} as Record<string, { source: string; applicants: number; hires: number }>);

    applications.forEach((a) => {
      const src = a.candidate?.source || 'Direct';
      if (!sourceMap[src]) sourceMap[src] = { source: src, applicants: 0, hires: 0 };
      const s = normalizeStage(a.stage);
      if (s === 'HIRED' || s === 'JOINED') sourceMap[src].hires += 1;
    });

    const topSources = Object.values(sourceMap)
      .sort((a, b) => b.applicants - a.applicants)
      .slice(0, 6);

    const positionMap = applications.reduce((acc, a) => {
      const title = a.job?.title ?? 'Unknown';
      acc[title] = (acc[title] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    const topPositions = Object.entries(positionMap)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([position, count]) => ({ position, count }));

    // Daily series within period (cap to last 14 points for chart readability)
    const dayMs = 24 * 60 * 60 * 1000;
    const daysSpan = Math.min(Math.ceil((Date.now() - dateFilter.getTime()) / dayMs), 30);
    const dailyTrend = Array.from({ length: daysSpan }, (_, i) => {
      const start = new Date(dateFilter.getTime() + i * dayMs);
      start.setHours(0, 0, 0, 0);
      const end = new Date(start.getTime() + dayMs - 1);
      const count = candidates.filter((c) => {
        const t = new Date(c.createdAt).getTime();
        return t >= start.getTime() && t <= end.getTime();
      }).length;
      return {
        date: start.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        count,
      };
    }).slice(-14);

    const offersSent = offers.filter((o) =>
      ['sent', 'viewed', 'negotiating', 'accepted', 'declined', 'expired'].includes(o.status)
    ).length;
    const offersAccepted = offers.filter((o) => o.status === 'accepted').length;

    const funnel = pipelineMetrics.map((p) => ({ stage: p.stageName, count: p.candidatesIn }));

    return NextResponse.json({
      period,
      stats: {
        totalApplicants: applications.length,
        totalCandidates: candidates.length,
        hires: hired.length,
        avgTimeToHire,
        conversionRate: applications.length > 0
          ? Number(((hired.length / applications.length) * 100).toFixed(1))
          : 0,
        conversionRates,
        topSources,
        interviews,
        offersSent,
        offerAcceptanceRate: offersSent > 0
          ? Number(((offersAccepted / offersSent) * 100).toFixed(1))
          : 0,
      },
      pipelineMetrics,
      funnel,
      topPositions,
      sourceMetrics: topSources,
      timeToHire: timeToHireRows,
      dailyTrend,
      jobs: orgJobs.map((j) => ({ id: j.id, title: j.title })),
    });
  } catch (error) {
    console.error('Error fetching analytics:', error);
    return NextResponse.json({ error: 'Failed to fetch analytics' }, { status: 500 });
  }
});
