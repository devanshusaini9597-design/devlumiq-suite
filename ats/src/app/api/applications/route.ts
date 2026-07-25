import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { stageToDisplay } from '@/lib/api-helpers';
import { withOrg } from '@/lib/with-permission';
import {
  isOrgBlindScreeningEnabled,
  maskCandidateForList,
  shouldBlindScreen,
} from '@/lib/blind-screening';

/** GET: list all applications with candidate + job (for kanban by stage) */
export const GET = withOrg(async (_req, _ctx, session) => {
  try {
    const orgJobIds = (await prisma.job.findMany({ where: { companyId: session.organizationId! }, select: { id: true } })).map(j => j.id);
    const orgFilter = { jobId: { in: orgJobIds } };
    const blindEnabled = shouldBlindScreen(
      session.role,
      await isOrgBlindScreeningEnabled(session.organizationId),
    );
    const applications = await prisma.application.findMany({
      where: orgFilter,
      include: {
        candidate: true,
        job: true,
      },
      orderBy: { updatedAt: 'desc' },
    });

    const list = applications.map((a, i) => {
      const candidate = maskCandidateForList(
        {
          id: a.candidate.id,
          name: a.candidate.name,
          email: a.candidate.email,
          phone: a.candidate.phone,
          source: a.candidate.source,
          createdAt: a.candidate.createdAt.toISOString(),
        },
        i,
        blindEnabled,
      );
      return {
        id: a.id,
        candidateId: a.candidateId,
        jobId: a.jobId,
        stage: stageToDisplay(a.stage),
        candidate,
        job: {
          id: a.job.id,
          title: a.job.title,
        },
      };
    });

    return NextResponse.json({ applications: list, blindScreening: blindEnabled });
  } catch (e) {
    console.error('GET /api/applications', e);
    return NextResponse.json({ error: 'Failed to load applications' }, { status: 500 });
  }
});
