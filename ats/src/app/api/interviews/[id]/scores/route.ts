import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { withOrg, withOrgPermission } from '@/lib/with-permission';
import { assertCandidateInOrg } from '@/lib/tenant-guards';
import { notifyInterviewScheduled } from '@/lib/integrations/notify';

// id param = candidateId (used from the candidate profile page)
export const GET = withOrg(async (_req: NextRequest, ctx, session) => {
  try {
    const { id: candidateId } = await (ctx.params as Promise<{ id: string }>);
    const check = await assertCandidateInOrg(candidateId, session.organizationId);
    if (!check.ok) return check.response;

    const interviews = await prisma.interviewEvent.findMany({
      where: { candidateId },
      include: { scores: { orderBy: { createdAt: 'desc' } } },
    });

    const scores = interviews.flatMap((iv) =>
      iv.scores.map((s) => ({
        id: s.id,
        criteria: s.criteriaName,
        score: s.score,
        maxScore: s.maxScore,
        notes: s.notes ?? '',
        scoredBy: s.scoredById,
        createdAt: s.createdAt.toISOString(),
      })),
    );

    return NextResponse.json({ scores });
  } catch (e) {
    console.error('GET scores', e);
    return NextResponse.json({ scores: [] });
  }
});

export const POST = withOrgPermission('SCORE_INTERVIEW', async (req: NextRequest, ctx, session) => {
  try {
    const { id: candidateId } = await (ctx.params as Promise<{ id: string }>);
    const check = await assertCandidateInOrg(candidateId, session.organizationId);
    if (!check.ok) return check.response;

    const data = await req.json();

    let interview = await prisma.interviewEvent.findFirst({
      where: { candidateId },
      orderBy: { createdAt: 'desc' },
    });

    if (!interview) {
      interview = await prisma.interviewEvent.create({
        data: {
          title: 'Interview Evaluation',
          type: 'general',
          candidateId,
          assignedToId: session.id,
          start: new Date(),
          status: 'completed',
        },
      });
      // Best-effort Slack/Teams notify when a new interview record is created
      if (session.organizationId) {
        const candidate = await prisma.candidate.findUnique({
          where: { id: candidateId },
          select: { name: true },
        });
        void notifyInterviewScheduled(session.organizationId, {
          candidateName: candidate?.name || 'Candidate',
          start: interview.start,
        }).catch(() => {});
      }
    }

    const existing = await prisma.interviewScore.findFirst({
      where: { interviewId: interview.id, criteriaName: data.criteria },
    });

    let score;
    if (existing) {
      score = await prisma.interviewScore.update({
        where: { id: existing.id },
        data: { score: data.score, notes: data.notes || '' },
      });
    } else {
      score = await prisma.interviewScore.create({
        data: {
          interviewId: interview.id,
          criteriaName: data.criteria,
          score: data.score,
          maxScore: data.maxScore || 5,
          notes: data.notes || '',
          scoredById: session.id,
          weight: 1.0,
        },
      });
    }

    return NextResponse.json({
      id: score.id,
      criteria: score.criteriaName,
      score: score.score,
      maxScore: score.maxScore,
      notes: score.notes || '',
      scoredBy: session.id,
      createdAt: score.createdAt.toISOString(),
    }, { status: 201 });
  } catch (e) {
    console.error('POST scores', e);
    return NextResponse.json({ error: 'Failed to save score' }, { status: 500 });
  }
});
