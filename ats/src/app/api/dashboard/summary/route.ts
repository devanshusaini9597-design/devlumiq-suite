import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { stageToDisplay, labelToStageCode } from '@/lib/api-helpers';
import { withOrg } from '@/lib/with-permission';
import type { SessionUser } from '@/lib/auth';

const STAGES = ['APPLIED', 'SCREENING', 'INTERVIEW', 'OFFER', 'HIRED', 'JOINED', 'REJECTED', 'DROPPED'];
const FUNNEL_STAGES = ['APPLIED', 'SCREENING', 'INTERVIEW', 'OFFER', 'HIRED'];

function normalizeStage(stage: string): string {
  return labelToStageCode(stage) || String(stage || '').toUpperCase();
}

export const GET = withOrg(async (_req: NextRequest, _ctx, session: SessionUser) => {
  try {
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const startOfLastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const endOfLastMonth = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59);
    const in7Days = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
    const startOfWeek = new Date(now);
    startOfWeek.setDate(now.getDate() - now.getDay());
    startOfWeek.setHours(0, 0, 0, 0);
    const sixMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 5, 1);
    const agingCutoff = new Date(now.getTime() - 14 * 24 * 60 * 60 * 1000);

    const orgId = session.organizationId;
    const isInterviewer = session.role === 'INTERVIEWER';

    const orgJobIds = (await prisma.job.findMany({ where: { companyId: orgId! }, select: { id: true } })).map(j => j.id);

    const candidateWhere = { organizationId: orgId! };
    const jobWhere = { companyId: orgId! };
    const appWhere = { jobId: { in: orgJobIds } };
    const interviewWhere = {
      start: { gte: now, lte: in7Days },
      ...(orgJobIds.length > 0 ? { jobId: { in: orgJobIds } } : {}),
      ...(isInterviewer ? { assignedToId: session.id } : {}),
    };

    const noJobs = { jobId: { in: ['__no_jobs__'] as string[] } };
    const scopedApp = orgJobIds.length > 0 ? appWhere : noJobs;
    const scopedJobIds = orgJobIds.length > 0 ? { jobId: { in: orgJobIds } } : noJobs;

    const [
      candidates,
      applications,
      jobs,
      recentCandidatesWithApps,
      thisMonth,
      lastMonth,
      interviewEvents,
      activityLogs,
      applicationsWithJobs,
      candidatesWithSource,
      dailyCandidates,
      timeToHireData,
      hiredApps,
      rejectedCount,
      thisMonthHires,
      prevMonthHires,
      interviewsThisWeek,
      interviewsCompleted,
      offers,
      assessments,
      agingApps,
      monthlyCandidates,
      monthlyHiredApps,
      orgUsers,
      interviewLoad,
    ] = await Promise.all([
      prisma.candidate.count({ where: candidateWhere }),
      prisma.application.findMany({
        where: scopedApp,
        select: { stage: true, appliedAt: true, hiredAt: true, updatedAt: true, offerAt: true },
      }),
      prisma.job.count({ where: { ...jobWhere, status: 'Active' } }),
      prisma.candidate.findMany({
        where: candidateWhere,
        take: 10,
        orderBy: { createdAt: 'desc' },
        include: {
          applications: {
            take: 1,
            orderBy: { updatedAt: 'desc' },
            include: { job: true },
          },
        },
      }),
      prisma.candidate.count({ where: { ...candidateWhere, createdAt: { gte: startOfMonth } } }),
      prisma.candidate.count({ where: { ...candidateWhere, createdAt: { gte: startOfLastMonth, lte: endOfLastMonth } } }),
      prisma.interviewEvent.findMany({
        where: interviewWhere,
        include: { candidate: true, job: true, assignedTo: true },
        orderBy: { start: 'asc' },
        take: 10,
      }),
      prisma.activityLog.findMany({
        where: orgJobIds.length > 0 ? { jobId: { in: orgJobIds } } : { id: '__none__' },
        orderBy: { createdAt: 'desc' },
        take: 15,
      }),
      prisma.application.findMany({
        where: scopedApp,
        select: { job: { select: { title: true } }, stage: true },
      }),
      prisma.candidate.findMany({
        where: candidateWhere,
        select: { source: true },
      }),
      prisma.candidate.findMany({
        where: { ...candidateWhere, createdAt: { gte: startOfWeek } },
        select: { createdAt: true },
        orderBy: { createdAt: 'asc' },
      }),
      prisma.timeToHireMetric.findMany({
        where: { ...scopedJobIds, totalTimeToHire: { not: null } },
        select: { totalTimeToHire: true },
      }),
      prisma.application.findMany({
        where: { ...scopedApp, stage: { in: ['HIRED', 'JOINED', 'Hired', 'Joined'] } },
        select: { appliedAt: true, hiredAt: true, updatedAt: true },
      }),
      prisma.application.count({
        where: { ...scopedApp, stage: { in: ['REJECTED', 'Rejected'] } },
      }),
      prisma.application.count({
        where: {
          ...scopedApp,
          stage: { in: ['HIRED', 'JOINED', 'Hired', 'Joined'] },
          OR: [
            { hiredAt: { gte: startOfMonth } },
            { hiredAt: null, updatedAt: { gte: startOfMonth } },
          ],
        },
      }),
      prisma.application.count({
        where: {
          ...scopedApp,
          stage: { in: ['HIRED', 'JOINED', 'Hired', 'Joined'] },
          OR: [
            { hiredAt: { gte: startOfLastMonth, lte: endOfLastMonth } },
            { hiredAt: null, updatedAt: { gte: startOfLastMonth, lte: endOfLastMonth } },
          ],
        },
      }),
      prisma.interviewEvent.count({
        where: {
          start: { gte: startOfWeek, lte: in7Days },
          ...scopedJobIds,
          ...(isInterviewer ? { assignedToId: session.id } : {}),
        },
      }),
      prisma.interviewEvent.count({
        where: {
          end: { lt: now },
          start: { gte: startOfMonth },
          ...scopedJobIds,
          ...(isInterviewer ? { assignedToId: session.id } : {}),
        },
      }),
      prisma.offerLetter.findMany({
        where: scopedJobIds,
        select: { status: true },
      }),
      prisma.assessmentAssignment.findMany({
        where: { candidate: { organizationId: orgId! } },
        select: { status: true, passed: true, percentage: true },
      }),
      prisma.application.findMany({
        where: {
          ...scopedApp,
          stage: { notIn: ['HIRED', 'JOINED', 'REJECTED', 'DROPPED', 'Hired', 'Joined', 'Rejected', 'Dropped'] },
          updatedAt: { lte: agingCutoff },
        },
        select: {
          id: true,
          stage: true,
          updatedAt: true,
          candidate: { select: { name: true } },
          job: { select: { title: true } },
        },
        take: 8,
        orderBy: { updatedAt: 'asc' },
      }),
      prisma.candidate.findMany({
        where: { ...candidateWhere, createdAt: { gte: sixMonthsAgo } },
        select: { createdAt: true },
      }),
      prisma.application.findMany({
        where: {
          ...scopedApp,
          stage: { in: ['HIRED', 'JOINED', 'Hired', 'Joined'] },
          OR: [
            { hiredAt: { gte: sixMonthsAgo } },
            { hiredAt: null, updatedAt: { gte: sixMonthsAgo } },
          ],
        },
        select: { hiredAt: true, updatedAt: true },
      }),
      prisma.user.findMany({
        where: { organizationId: orgId!, isActive: true, role: { in: ['RECRUITER', 'ADMIN', 'HIRING_MANAGER'] } },
        select: { id: true, name: true, role: true },
        take: 12,
      }),
      prisma.interviewEvent.groupBy({
        by: ['assignedToId'],
        where: {
          start: { gte: startOfMonth },
          assignedToId: { not: null },
          ...scopedJobIds,
        },
        _count: { id: true },
      }),
    ]);

    const hiredCount = hiredApps.length;

    const pipelineCounts = STAGES.map((stage) => ({
      stage: stageToDisplay(stage),
      count: applications.filter((a) => normalizeStage(a.stage) === stage).length,
    }));

    const recentCandidates = recentCandidatesWithApps.map((c) => {
      const app = c.applications[0];
      const position = app?.job?.title ?? '';
      const status = app ? stageToDisplay(app.stage) : 'Applied';
      return {
        id: c.id,
        name: c.name,
        email: c.email,
        position,
        source: c.source ?? '',
        status,
        createdAt: c.createdAt.toISOString(),
        phone: c.phone ?? '',
      };
    });

    const callbacks = interviewEvents.slice(0, 5).map((ev) => {
      const d = new Date(ev.start);
      const daysRemaining = Math.ceil((d.getTime() - now.getTime()) / (24 * 60 * 60 * 1000));
      return {
        id: ev.id,
        candidateName: ev.candidate?.name ?? ev.title,
        candidatePosition: ev.job?.title ?? '',
        callBackDate: d.toISOString().slice(0, 10),
        daysRemaining,
        priority: daysRemaining <= 1 ? 'urgent' : daysRemaining <= 3 ? 'high' : 'medium',
      };
    });

    const activities = activityLogs.map((a) => {
      const p = a.payload as Record<string, unknown>;
      return {
        id: a.id,
        type: a.type,
        user: (p?.user as string) ?? 'System',
        candidate: (p?.candidate as string) ?? '',
        position: (p?.position as string) ?? '',
        time: a.createdAt.toISOString(),
        icon: (p?.icon as string) ?? 'activity',
        from: p?.from as string | undefined,
        to: p?.to as string | undefined,
        job: p?.job as string | undefined,
        department: p?.department as string | undefined,
        date: p?.date as string | undefined,
      };
    });

    const upcomingInterviews = interviewEvents.slice(0, 5).map((ev) => {
      const interviewers = ev.interviewers as Array<{ name?: string; email?: string }> | null;
      const firstInterviewer = interviewers?.[0]?.name ?? ev.assignedTo?.name ?? 'TBD';
      return {
        id: ev.id,
        candidate: ev.candidate?.name ?? ev.title,
        position: ev.job?.title ?? '',
        time: new Date(ev.start).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true }),
        type: ev.type,
        interviewer: firstInterviewer,
      };
    });

    const candidateTrend = lastMonth > 0
      ? Number((((thisMonth - lastMonth) / lastMonth) * 100).toFixed(1))
      : thisMonth > 0 ? 100 : 0;

    const conversionRate = candidates > 0
      ? Number(((hiredCount / candidates) * 100).toFixed(1))
      : 0;

    const rejectionRate = candidates > 0
      ? Number(((rejectedCount / candidates) * 100).toFixed(1))
      : 0;

    let avgTimeToHire = 0;
    if (timeToHireData.length > 0) {
      avgTimeToHire = Math.round(
        timeToHireData.reduce((sum, t) => sum + (t.totalTimeToHire ?? 0), 0) / timeToHireData.length / 24
      );
    } else if (hiredApps.length > 0) {
      const days = hiredApps
        .map((a) => {
          const end = a.hiredAt ?? a.updatedAt;
          const ms = end.getTime() - a.appliedAt.getTime();
          return ms > 0 ? ms / (1000 * 60 * 60 * 24) : null;
        })
        .filter((d): d is number => d !== null);
      if (days.length > 0) {
        avgTimeToHire = Math.round(days.reduce((s, d) => s + d, 0) / days.length);
      }
    }

    const positionCounts = applicationsWithJobs.reduce((acc, app) => {
      const title = app.job?.title ?? 'Unknown';
      acc[title] = (acc[title] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    const topPositions = Object.entries(positionCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([position, count]) => ({ position, count }));

    const sourceCounts = candidatesWithSource.reduce((acc, c) => {
      const source = c.source || 'Direct';
      acc[source] = (acc[source] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    const topSources = Object.entries(sourceCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([source, count]) => ({ source, count }));

    const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const dailySubmissions = dayNames.map((day, index) => {
      const count = dailyCandidates.filter((c) => new Date(c.createdAt).getDay() === index).length;
      return { date: day, count };
    });

    const funnelCounts = FUNNEL_STAGES.map((stage) => ({
      stage: stageToDisplay(stage),
      count: applications.filter((a) => {
        const s = normalizeStage(a.stage);
        if (stage === 'HIRED') return s === 'HIRED' || s === 'JOINED';
        const order = FUNNEL_STAGES.indexOf(stage);
        const appOrder = FUNNEL_STAGES.indexOf(s === 'JOINED' ? 'HIRED' : s);
        return appOrder >= order;
      }).length,
    }));

    const funnel = FUNNEL_STAGES.map((stage) => {
      const count = applications.filter((a) => {
        const s = normalizeStage(a.stage);
        if (stage === 'HIRED') return s === 'HIRED' || s === 'JOINED';
        return s === stage;
      }).length;
      return { stage: stageToDisplay(stage), count };
    });

    const funnelConversions = FUNNEL_STAGES.slice(0, -1).map((stage, i) => ({
      from: stageToDisplay(stage),
      to: stageToDisplay(FUNNEL_STAGES[i + 1]),
      rate: funnelCounts[i].count > 0
        ? Number(((funnelCounts[i + 1].count / funnelCounts[i].count) * 100).toFixed(1))
        : 0,
      fromCount: funnelCounts[i].count,
      toCount: funnelCounts[i + 1].count,
    }));

    const offersSent = offers.filter((o) =>
      ['sent', 'viewed', 'negotiating', 'accepted', 'declined', 'expired'].includes(o.status)
    ).length;
    const offersAccepted = offers.filter((o) => o.status === 'accepted').length;
    const offersDeclined = offers.filter((o) => o.status === 'declined').length;
    const offerAcceptanceRate = offersSent > 0
      ? Number(((offersAccepted / offersSent) * 100).toFixed(1))
      : 0;

    const assessmentsPending = assessments.filter((a) => a.status === 'pending' || a.status === 'in_progress').length;
    const assessmentsCompleted = assessments.filter((a) => a.status === 'completed').length;
    const assessmentPassRate = assessmentsCompleted > 0
      ? Number(((assessments.filter((a) => a.passed === true).length / assessmentsCompleted) * 100).toFixed(1))
      : 0;

    const monthlyTrend = Array.from({ length: 6 }, (_, i) => {
      const d = new Date(now.getFullYear(), now.getMonth() - (5 - i), 1);
      const monthEnd = new Date(now.getFullYear(), now.getMonth() - (5 - i) + 1, 0, 23, 59, 59);
      const label = d.toLocaleString('default', { month: 'short' });
      const applicants = monthlyCandidates.filter((c) => {
        const t = new Date(c.createdAt);
        return t >= d && t <= monthEnd;
      }).length;
      const hires = monthlyHiredApps.filter((a) => {
        const t = new Date(a.hiredAt ?? a.updatedAt);
        return t >= d && t <= monthEnd;
      }).length;
      return { month: label, applicants, hires };
    });

    const hiringGoal = Math.max(jobs, Math.ceil(prevMonthHires * 1.2) || 0, 5);
    const goalProgress = hiringGoal > 0
      ? Math.min(Number(((thisMonthHires / hiringGoal) * 100).toFixed(1)), 100)
      : 0;

    const stageAging = agingApps.map((a) => {
      const daysStuck = Math.floor((now.getTime() - a.updatedAt.getTime()) / (1000 * 60 * 60 * 24));
      return {
        id: a.id,
        candidate: a.candidate?.name ?? 'Unknown',
        position: a.job?.title ?? '',
        stage: stageToDisplay(a.stage),
        daysStuck,
      };
    });

    const loadMap = new Map(
      interviewLoad
        .filter((g) => g.assignedToId)
        .map((g) => [g.assignedToId!, g._count.id])
    );
    const teamPerformance = orgUsers
      .map((u) => ({
        id: u.id,
        name: u.name,
        role: u.role,
        interviews: loadMap.get(u.id) ?? 0,
      }))
      .sort((a, b) => b.interviews - a.interviews)
      .slice(0, 5);

    // Extra enterprise datasets (live)
    const [openJobsRaw, interviewsMonth, allInterviewTypes] = await Promise.all([
      prisma.job.findMany({
        where: { ...jobWhere, status: 'Active' },
        select: {
          id: true,
          title: true,
          department: true,
          location: true,
          type: true,
          _count: { select: { applications: true } },
        },
        orderBy: { postedAt: 'desc' },
        take: 8,
      }),
      prisma.interviewEvent.findMany({
        where: {
          start: { gte: startOfMonth },
          ...scopedJobIds,
        },
        select: { type: true, start: true },
      }),
      prisma.interviewEvent.findMany({
        where: {
          start: { gte: new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000) },
          ...scopedJobIds,
        },
        select: { start: true, type: true },
      }),
    ]);

    const openJobs = openJobsRaw.map((j) => ({
      id: j.id,
      title: j.title,
      department: j.department || 'General',
      location: j.location || '',
      type: j.type,
      applicants: j._count.applications,
    }));

    const deptMap = openJobsRaw.reduce((acc, j) => {
      const dep = j.department || 'General';
      acc[dep] = (acc[dep] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);
    const jobsByDepartment = Object.entries(deptMap)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([department, count]) => ({ department, count }));

    const typeMap = interviewsMonth.reduce((acc, iv) => {
      const t = (iv.type || 'other').replace(/_/g, ' ');
      const label = t.charAt(0).toUpperCase() + t.slice(1);
      acc[label] = (acc[label] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);
    const interviewTypes = Object.entries(typeMap)
      .sort((a, b) => b[1] - a[1])
      .map(([type, count]) => ({ type, count }));

    const interviewDaily = dayNames.map((day, index) => {
      const count = allInterviewTypes.filter((iv) => new Date(iv.start).getDay() === index).length;
      return { date: day, count };
    });

    const offerPipeline = [
      { status: 'Sent', count: offers.filter((o) => o.status === 'sent' || o.status === 'viewed').length },
      { status: 'Negotiating', count: offers.filter((o) => o.status === 'negotiating').length },
      { status: 'Accepted', count: offersAccepted },
      { status: 'Declined', count: offersDeclined },
    ];

    const qualityScore = Math.min(100, Math.round(
      (conversionRate * 2) +
      (offerAcceptanceRate * 0.4) +
      (assessmentPassRate * 0.2) +
      (avgTimeToHire > 0 && avgTimeToHire <= 21 ? 15 : avgTimeToHire > 0 ? 5 : 0) +
      (stageAging.length === 0 ? 10 : Math.max(0, 10 - stageAging.length))
    ));

    const summary = {
      totalCandidates: candidates,
      thisMonth,
      lastMonth,
      pendingReview: applications.filter((a) => normalizeStage(a.stage) === 'SCREENING').length,
      candidateTrend,
      pipeline: pipelineCounts,
      recentCandidates,
      openPositions: jobs,
      conversionRate,
      rejectionRate,
      avgTimeToHire,
      prevMonthHires,
      thisMonthHires,
      callbacks,
      activities,
      upcomingInterviews,
      topPositions,
      topSources,
      dailySubmissions,
      hiringGoal,
      goalProgress,
      funnel,
      funnelConversions,
      monthlyTrend,
      interviewsThisWeek,
      interviewsCompleted,
      offersSent,
      offersAccepted,
      offersDeclined,
      offerAcceptanceRate,
      assessmentsPending,
      assessmentsCompleted,
      assessmentPassRate,
      stageAging,
      teamPerformance,
      activeApplications: applications.filter((a) => {
        const s = normalizeStage(a.stage);
        return !['REJECTED', 'DROPPED', 'HIRED', 'JOINED'].includes(s);
      }).length,
      openJobs,
      jobsByDepartment,
      interviewTypes,
      interviewDaily,
      offerPipeline,
      qualityScore,
      updatedAt: now.toISOString(),
    };

    return NextResponse.json(summary);
  } catch (e) {
    console.error('GET /api/dashboard/summary', e);
    return NextResponse.json({ error: 'Failed to load dashboard summary' }, { status: 500 });
  }
});
