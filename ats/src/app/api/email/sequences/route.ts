import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { withOrgPermission } from '@/lib/with-permission';
import { assertCandidateInOrg } from '@/lib/tenant-guards';

export const GET = withOrgPermission('USE_EMAIL_TEMPLATES', async (_req, _ctx, session) => {
  try {
    const sequences = await prisma.emailSequence.findMany({
      where: {
        isActive: true,
        organizationId: session.organizationId!,
      },
      include: {
        steps: {
          include: { template: true },
          orderBy: { stepNumber: 'asc' },
        },
        _count: {
          select: { enrollments: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json(sequences);
  } catch (error) {
    console.error('Error fetching sequences:', error);
    return NextResponse.json({ error: 'Failed to fetch sequences' }, { status: 500 });
  }
});

export const POST = withOrgPermission('MANAGE_EMAIL_SEQUENCES', async (request: NextRequest, _ctx, session) => {
  try {
    const { name, description, triggerType, steps } = await request.json();

    const sequence = await prisma.emailSequence.create({
      data: {
        name,
        description,
        triggerType,
        organizationId: session.organizationId!,
        steps: {
          create: steps.map((s: any, index: number) => ({
            stepNumber: index + 1,
            delayHours: s.delayHours || 0,
            templateId: s.templateId,
            subject: s.subject,
            body: s.body,
            condition: s.condition,
          })),
        },
      },
      include: {
        steps: true,
      },
    });

    return NextResponse.json(sequence);
  } catch (error) {
    console.error('Error creating sequence:', error);
    return NextResponse.json({ error: 'Failed to create sequence' }, { status: 500 });
  }
});

export const PATCH = withOrgPermission('MANAGE_EMAIL_SEQUENCES', async (request: NextRequest, _ctx, session) => {
  try {
    const { sequenceId, candidateId, applicationId } = await request.json();
    const orgId = session.organizationId!;

    const { assertCandidateInOrg } = await import('@/lib/tenant-guards');
    const candCheck = await assertCandidateInOrg(candidateId, orgId);
    if (!candCheck.ok) return candCheck.response;

    const sequence = await prisma.emailSequence.findFirst({
      where: { id: sequenceId, organizationId: orgId },
      include: { steps: { orderBy: { stepNumber: 'asc' } } },
    });
    if (!sequence) {
      return NextResponse.json({ error: 'Sequence not found' }, { status: 404 });
    }

    const enrollment = await prisma.emailSequenceEnrollment.create({
      data: {
        sequenceId,
        candidateId,
        applicationId,
        status: 'active',
        currentStep: 0,
      },
    });

    if (sequence.steps.length > 0) {
      const firstStep = sequence.steps[0];
      const scheduledAt = new Date();
      scheduledAt.setHours(scheduledAt.getHours() + firstStep.delayHours);

      await prisma.scheduledEmail.create({
        data: {
          enrollmentId: enrollment.id,
          stepId: firstStep.id,
          candidateId,
          to: '',
          subject: firstStep.subject || '',
          body: firstStep.body || '',
          scheduledAt,
        },
      });
    }

    return NextResponse.json({ success: true, enrollment });
  } catch (error) {
    console.error('Error enrolling candidate:', error);
    return NextResponse.json({ error: 'Failed to enroll' }, { status: 500 });
  }
});
