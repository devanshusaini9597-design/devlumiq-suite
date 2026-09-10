import { NextRequest, NextResponse } from 'next/server';
import { randomBytes } from 'crypto';
import { prisma } from '@/lib/prisma';
import { withOrg, withOrgPermission } from '@/lib/with-permission';
import { assertCandidateInOrg } from '@/lib/tenant-guards';
import type { SessionUser } from '@/lib/auth';
import {
  buildTakeUrl,
  sendAssessmentInvite,
  sanitizeAssignmentForRecruiter,
} from '@/lib/assessments';
import { assertModuleEnabled } from '@/lib/tenant-modules';

export const POST = withOrgPermission('VIEW_ASSESSMENTS', async (request: NextRequest, _ctx, session: SessionUser) => {
  try {
    const orgId = session.organizationId!;
    const moduleGate = await assertModuleEnabled(orgId, 'ASSESSMENTS');
    if (moduleGate) return moduleGate;
    const { templateId, candidateId, applicationId, assignedById, expiresInDays = 7 } = await request.json();

    if (!templateId || !candidateId) {
      return NextResponse.json({ error: 'templateId and candidateId are required' }, { status: 400 });
    }

    const candidateCheck = await assertCandidateInOrg(candidateId, orgId);
    if (!candidateCheck.ok) return candidateCheck.response;

    const [template, candidate] = await Promise.all([
      prisma.assessmentTemplate.findFirst({
        where: {
          id: templateId,
          isActive: true,
          OR: [{ organizationId: orgId }, { organizationId: null }],
        },
      }),
      prisma.candidate.findFirst({
        where: { id: candidateId, organizationId: orgId },
        select: { id: true, name: true, email: true },
      }),
    ]);

    if (!template) {
      return NextResponse.json({ error: 'Template not found' }, { status: 404 });
    }
    if (!candidate) {
      return NextResponse.json({ error: 'Candidate not found' }, { status: 404 });
    }

    if (applicationId) {
      const app = await prisma.application.findFirst({
        where: { id: applicationId, candidateId },
        select: { id: true },
      });
      if (!app) {
        return NextResponse.json({ error: 'Invalid application' }, { status: 400 });
      }
    }

    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + Math.min(90, Math.max(1, Number(expiresInDays) || 7)));
    const accessToken = randomBytes(24).toString('hex');

    const assignment = await prisma.assessmentAssignment.create({
      data: {
        templateId,
        candidateId,
        applicationId: applicationId ?? null,
        assignedById: assignedById ?? session.id,
        expiresAt,
        status: 'pending',
        accessToken,
      },
    });

    const takeUrl = buildTakeUrl(accessToken);
    let emailSent = false;
    if (candidate.email) {
      emailSent = await sendAssessmentInvite({
        candidateName: candidate.name,
        candidateEmail: candidate.email,
        templateName: template.name,
        duration: template.duration ?? null,
        expiresAt,
        takeUrl,
      });
    }

    const { accessToken: _t, ...safeAssignment } = assignment;

    return NextResponse.json({
      success: true,
      assignment: safeAssignment,
      takeUrl,
      emailSent,
      message: `Assessment "${template.name}" assigned successfully`,
    });
  } catch (error) {
    console.error('Error assigning assessment:', error);
    return NextResponse.json({ error: 'Failed to assign assessment' }, { status: 500 });
  }
});

export const GET = withOrg(async (request: NextRequest, _ctx, session: SessionUser) => {
  try {
    const orgId = session.organizationId!;
    const { searchParams } = new URL(request.url);
    const candidateId = searchParams.get('candidateId');
    const applicationId = searchParams.get('applicationId');
    const status = searchParams.get('status');

    if (candidateId) {
      const candidateCheck = await assertCandidateInOrg(candidateId, orgId);
      if (!candidateCheck.ok) return candidateCheck.response;
    }

    const assignments = await prisma.assessmentAssignment.findMany({
      where: {
        candidate: { organizationId: orgId },
        ...(candidateId ? { candidateId } : {}),
        ...(applicationId ? { applicationId } : {}),
        ...(status && status !== 'all' ? { status } : {}),
      },
      include: {
        template: {
          select: { name: true, category: true, duration: true, passingScore: true, proctoringEnabled: true },
        },
        candidate: {
          select: { name: true, email: true },
        },
        responses: {
          select: { id: true, questionId: true, pointsEarned: true, timeSpent: true, isCorrect: true },
        },
        proctoringSession: {
          select: { riskScore: true, flagged: true, tabSwitchCount: true },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: 500,
    });

    const serialised = assignments.map((a) => {
      const sanitized = sanitizeAssignmentForRecruiter(a);
      return {
        ...sanitized,
        percentage: a.percentage != null ? parseFloat(a.percentage.toString()) : null,
      };
    });

    return NextResponse.json({ assignments: serialised });
  } catch (error) {
    console.error('Error fetching assessments:', error);
    return NextResponse.json({ error: 'Failed to fetch assessments' }, { status: 500 });
  }
});
