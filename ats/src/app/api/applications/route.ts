import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { stageToDisplay, displayToStage } from '@/lib/api-helpers';
import { withOrg, withOrgPermission } from '@/lib/with-permission';
import {
  isOrgBlindScreeningEnabled,
  maskCandidateForList,
  shouldBlindScreen,
} from '@/lib/blind-screening';

/** GET: list all applications with candidate + job (for kanban by stage) */
export const GET = withOrg(async (_req, _ctx, session) => {
  try {
    const orgJobIds = (
      await prisma.job.findMany({
        where: { companyId: session.organizationId!, deletedAt: null },
        select: { id: true },
      })
    ).map((j) => j.id);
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
          status: a.job.status,
          department: a.job.department,
        },
      };
    });

    return NextResponse.json({ applications: list, blindScreening: blindEnabled });
  } catch (e) {
    console.error('GET /api/applications', e);
    return NextResponse.json({ error: 'Failed to load applications' }, { status: 500 });
  }
});

/** POST: add an existing candidate onto a job pipeline */
export const POST = withOrgPermission('CREATE_CANDIDATE', async (request: NextRequest, _ctx, session) => {
  try {
    const body = await request.json();
    const { candidateId, jobId, stage } = body as {
      candidateId?: string;
      jobId?: string;
      stage?: string;
    };

    if (!candidateId || !jobId) {
      return NextResponse.json({ error: 'candidateId and jobId are required' }, { status: 400 });
    }

    const prismaStage = displayToStage(stage || 'Applied') || 'APPLIED';

    const job = await prisma.job.findFirst({
      where: { id: jobId, companyId: session.organizationId!, deletedAt: null },
    });
    if (!job) {
      return NextResponse.json({ error: 'Job not found' }, { status: 404 });
    }

    const candidate = await prisma.candidate.findFirst({
      where: { id: candidateId, organizationId: session.organizationId!, deletedAt: null },
    });
    if (!candidate) {
      return NextResponse.json({ error: 'Candidate not found' }, { status: 404 });
    }

    const existing = await prisma.application.findFirst({
      where: { candidateId, jobId },
    });
    if (existing) {
      return NextResponse.json(
        { error: 'Candidate is already on this job pipeline', applicationId: existing.id },
        { status: 409 },
      );
    }

    const application = await prisma.application.create({
      data: {
        candidateId,
        jobId,
        stage: prismaStage,
      },
      include: {
        candidate: true,
        job: true,
      },
    });

    return NextResponse.json({
      id: application.id,
      candidateId: application.candidateId,
      jobId: application.jobId,
      stage: stageToDisplay(application.stage),
      candidate: {
        id: application.candidate.id,
        name: application.candidate.name,
        email: application.candidate.email,
        phone: application.candidate.phone,
        source: application.candidate.source,
      },
      job: {
        id: application.job.id,
        title: application.job.title,
        status: application.job.status,
        department: application.job.department,
      },
    });
  } catch (e) {
    console.error('POST /api/applications', e);
    return NextResponse.json({ error: 'Failed to add to pipeline' }, { status: 500 });
  }
});
