import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { withOrg, withOrgPermission } from '@/lib/with-permission';
import type { SessionUser } from '@/lib/auth';

async function assertInterviewInOrg(
  interviewId: string,
  organizationId: string,
): Promise<{ ok: true } | { ok: false; response: NextResponse }> {
  const interview = await prisma.interviewEvent.findUnique({
    where: { id: interviewId },
    select: {
      id: true,
      candidate: { select: { organizationId: true } },
      job: { select: { companyId: true } },
    },
  });

  if (!interview) {
    return {
      ok: false,
      response: NextResponse.json({ error: 'Interview not found' }, { status: 404 }),
    };
  }

  const candidateOrg = interview.candidate?.organizationId;
  const jobOrg = interview.job?.companyId;

  if (candidateOrg !== organizationId && jobOrg !== organizationId) {
    return {
      ok: false,
      response: NextResponse.json({ error: 'Interview not found' }, { status: 404 }),
    };
  }

  return { ok: true };
}

export const POST = withOrgPermission('SCORE_INTERVIEW', async (request: NextRequest, _ctx, session: SessionUser) => {
  try {
    const orgId = session.organizationId!;
    const { interviewId, scores, recommendation, overallScore, scoredById } = await request.json();

    const interviewCheck = await assertInterviewInOrg(interviewId, orgId);
    if (!interviewCheck.ok) return interviewCheck.response;

    await prisma.interviewScore.createMany({
      data: scores.map((s: {
        criteriaId: string;
        criteriaName: string;
        criteriaDescription?: string;
        score: number;
        maxScore?: number;
        weight?: number;
        notes?: string;
      }) => ({
        interviewId,
        criteriaId: s.criteriaId,
        criteriaName: s.criteriaName,
        criteriaDescription: s.criteriaDescription,
        score: s.score,
        maxScore: s.maxScore || 5,
        weight: s.weight || 1.0,
        notes: s.notes,
        scoredById,
        recommendation,
      })),
    });

    await prisma.interviewEvent.update({
      where: { id: interviewId },
      data: {
        overallScore,
        recommendation,
      },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error submitting scores:', error);
    return NextResponse.json({ error: 'Failed to submit scores' }, { status: 500 });
  }
});

export const GET = withOrg(async (request: NextRequest, _ctx, session: SessionUser) => {
  try {
    const orgId = session.organizationId!;
    const { searchParams } = new URL(request.url);
    const interviewId = searchParams.get('interviewId');

    if (!interviewId) {
      return NextResponse.json({ error: 'Interview ID required' }, { status: 400 });
    }

    const interviewCheck = await assertInterviewInOrg(interviewId, orgId);
    if (!interviewCheck.ok) return interviewCheck.response;

    const scores = await prisma.interviewScore.findMany({
      where: { interviewId },
      include: {
        scoredBy: {
          select: { name: true, email: true },
        },
      },
    });

    return NextResponse.json(scores);
  } catch (error) {
    console.error('Error fetching scores:', error);
    return NextResponse.json({ error: 'Failed to fetch scores' }, { status: 500 });
  }
});
