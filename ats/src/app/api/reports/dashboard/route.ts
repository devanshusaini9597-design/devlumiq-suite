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

function emptyPayload(period: string, jobs: { id: string; title: string }[] = []) {
  return {
    period,
    generatedAt: new Date().toISOString(),
    stats: {
      totalApplicants: 0,
      totalCandidates: 0,
      hires: 0,
      avgTimeToHire: 0,
      conversionRate: 0,
      interviews: 0,
      offersSent: 0,
      offerAcceptanceRate: 0,
      openJobs: 0,
    },
    funnel: FUNNEL_STAGES.map((s) => ({ stage: stageToDisplay(s), count: 0 })),
    pipeline: FUNNEL_STAGES.map((s) => ({ stage: stageToDisplay(s), count: 0 })),
    conversionRates: [] as { from: string; to: string; rate: number }[],
    topSources: [] as { source: string; applicants: number; hires: number }[],
    topPositions: [] as { position: string; count: number; hires: number }[],
    timeToHireByRole: [] as { position: string; avgDays: number; hires: number }[],
    jobs,
  };
}

export const GET = withOrgPermission('VIEW_REPORTS', async (request: NextRequest, _ctx, session) => {
  try {
    const moduleGate = await assertModuleEnabled(session.organizationId!, 'ANALYTICS');
    if (moduleGate) return moduleGate;

    const { searchParams } = new URL(request.url);
    const period = searchParams.get('period') || '30d';
    const jobId = searchParams.get('jobId');
    const dateFilter = getDateFilter(period);
    const orgId = session.organizationId!;

    const orgJobs = await prisma.job.findMany({
      where: { companyId: orgId, deletedAt: null },
      select: { id: true, title: true, status: true },
      orderBy: { title: 'asc' },
    });
    const orgJobIds = orgJobs.map((j) => j.id);
    const jobList = orgJobs.map((j) => ({ id: j.id, title: j.title }));

    if (orgJobIds.length === 0) {
      return NextResponse.json(emptyPayload(period, []));
    }

    const activeJobFilter =
      jobId && orgJobIds.includes(jobId) ? { jobId } : { jobId: { in: orgJobIds } };

    const [applications, candidates, timeToHireRows, offers, interviewCount, openJobs] =
      await Promise.all([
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
        prisma.candidate.findMany({
          where: {
            organizationId: orgId,
            deletedAt: null,
            createdAt: { gte: dateFilter },
          },
          select: { source: true },
        }),
        prisma.timeToHireMetric.findMany({
          where: {
            appliedAt: { gte: dateFilter },
            ...activeJobFilter,
            totalTimeToHire: { not: null },
          },
          select: {
            totalTimeToHire: true,
            job: { select: { title: true } },
          },
        }),
        prisma.offerLetter.findMany({
          where: { ...activeJobFilter, createdAt: { gte: dateFilter } },
          select: { status: true },
        }),
        prisma.interviewEvent.count({
          where: {
            start: { gte: dateFilter },
            jobId: jobId && orgJobIds.includes(jobId) ? jobId : { in: orgJobIds },
          },
        }),
        prisma.job.count({
          where: { companyId: orgId, deletedAt: null, status: 'Active' },
        }),
      ]);

    const isHired = (stage: string) => normalizeStage(stage) === 'HIRED';
    const hired = applications.filter((a) => isHired(a.stage));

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

    const pipeline = FUNNEL_STAGES.map((stage) => ({
      stage: stageToDisplay(stage),
      count: applications.filter((a) => normalizeStage(a.stage) === stage).length,
    }));

    const funnel = FUNNEL_STAGES.map((stage, i) => ({
      stage: stageToDisplay(stage),
      count: applications.filter((a) => stageOrder(a.stage) >= i).length,
    }));

    const conversionRates = FUNNEL_STAGES.slice(0, -1).map((stage, i) => {
      const reached = applications.filter((a) => stageOrder(a.stage) >= i).length;
      const next = applications.filter((a) => stageOrder(a.stage) >= i + 1).length;
      return {
        from: stageToDisplay(stage),
        to: stageToDisplay(FUNNEL_STAGES[i + 1]),
        rate: reached > 0 ? Number(((next / reached) * 100).toFixed(1)) : 0,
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
      .slice(0, 10);

    const positionMap: Record<string, { position: string; count: number; hires: number }> = {};
    for (const a of applications) {
      const title = a.job?.title ?? 'Unknown';
      if (!positionMap[title]) positionMap[title] = { position: title, count: 0, hires: 0 };
      positionMap[title].count += 1;
      if (isHired(a.stage)) positionMap[title].hires += 1;
    }
    const topPositions = Object.values(positionMap)
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);

    const tthByRole: Record<string, { total: number; n: number }> = {};
    if (timeToHireRows.length > 0) {
      for (const row of timeToHireRows) {
        const title = row.job?.title ?? 'Unknown';
        if (!tthByRole[title]) tthByRole[title] = { total: 0, n: 0 };
        tthByRole[title].total += row.totalTimeToHire || 0;
        tthByRole[title].n += 1;
      }
    } else {
      for (const a of hired) {
        const title = a.job?.title ?? 'Unknown';
        const end = a.hiredAt ?? a.updatedAt;
        const days = (end.getTime() - a.appliedAt.getTime()) / (1000 * 60 * 60 * 24);
        if (days <= 0) continue;
        if (!tthByRole[title]) tthByRole[title] = { total: 0, n: 0 };
        tthByRole[title].total += days * 24;
        tthByRole[title].n += 1;
      }
    }
    const timeToHireByRole = Object.entries(tthByRole)
      .map(([position, v]) => ({
        position,
        avgDays: Math.round(v.total / v.n / 24),
        hires: v.n,
      }))
      .sort((a, b) => a.avgDays - b.avgDays)
      .slice(0, 10);

    const offersSent = offers.filter((o) =>
      ['sent', 'viewed', 'negotiating', 'accepted', 'declined', 'expired'].includes(o.status),
    ).length;
    const offersAccepted = offers.filter((o) => o.status === 'accepted').length;

    return NextResponse.json({
      period,
      generatedAt: new Date().toISOString(),
      stats: {
        totalApplicants: applications.length,
        totalCandidates: candidates.length,
        hires: hired.length,
        avgTimeToHire,
        conversionRate:
          applications.length > 0
            ? Number(((hired.length / applications.length) * 100).toFixed(1))
            : 0,
        interviews: interviewCount,
        offersSent,
        offerAcceptanceRate:
          offersSent > 0 ? Number(((offersAccepted / offersSent) * 100).toFixed(1)) : 0,
        openJobs,
      },
      funnel,
      pipeline,
      conversionRates,
      topSources,
      topPositions,
      timeToHireByRole,
      jobs: jobList,
    });
  } catch (error) {
    console.error('Error fetching reports:', error);
    return NextResponse.json({ error: 'Failed to fetch reports' }, { status: 500 });
  }
});
