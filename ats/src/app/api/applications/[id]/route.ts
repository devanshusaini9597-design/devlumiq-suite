import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { stageToDisplay, displayToStage } from '@/lib/api-helpers';
import { withOrgPermission } from '@/lib/with-permission';
import { syncHiredCandidateToHRMS, buildHiredPayload } from '@/lib/hrms-sync';

export const PATCH = withOrgPermission('MOVE_APPLICATION', async (
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
  session
) => {
  try {
    const { id } = await params;
    const body = await request.json();
    const { stage } = body as { stage?: string };

    if (!stage) {
      return NextResponse.json({ error: 'stage is required' }, { status: 400 });
    }

    const prismaStage = displayToStage(stage);
    if (!prismaStage) {
      return NextResponse.json({ error: 'Invalid stage' }, { status: 400 });
    }

    // Verify ownership via job's company
    const orgJobIds = (await prisma.job.findMany({ where: { companyId: session.organizationId! }, select: { id: true } })).map(j => j.id);
    const existing = await prisma.application.findFirst({
      where: { id, jobId: { in: orgJobIds } },
      select: { id: true },
    });
    if (!existing) {
      return NextResponse.json({ error: 'Application not found' }, { status: 404 });
    }

    const application = await prisma.application.update({
      where: { id },
      data: { stage: prismaStage },
      include: {
        candidate: {
          include: {
            candidateSkills: { include: { skill: { select: { name: true } } } },
            offerLetters: {
              orderBy: { updatedAt: 'desc' },
              take: 5,
              select: { startDate: true, status: true, jobId: true },
            },
          },
        },
        job: true,
      },
    });

    // ── ATS → HRMS sync: fire when candidate is moved to HIRED ──────────────
    let hrmsSyncResult: {
      ok: boolean;
      employeeId?: string;
      employeeCode?: string;
      onboardingId?: string;
      error?: string;
    } | null = null;

    if (prismaStage === 'HIRED') {
      hrmsSyncResult = await syncHiredCandidateToHRMS(
        buildHiredPayload(application, session.organizationId!),
      );
      if (!hrmsSyncResult.ok) {
        // Log but do NOT fail the ATS update — sync is best-effort
        console.warn('[hrms-sync] Failed to create HRMS employee:', hrmsSyncResult.error);
      }
    }
    // ─────────────────────────────────────────────────────────────────────────

    void import('@/lib/dispatch-webhooks').then(({ dispatchOrgWebhooks }) =>
      dispatchOrgWebhooks(session.organizationId!, 'application.stage_changed', {
        id: application.id,
        stage: stageToDisplay(application.stage),
        prismaStage,
        candidateId: application.candidate.id,
        jobId: application.jobId,
        hired: prismaStage === 'HIRED',
      }),
    );

    return NextResponse.json({
      id: application.id,
      stage: stageToDisplay(application.stage),
      hrmsSynced: hrmsSyncResult?.ok ?? false,
      hrmsEmployeeId: hrmsSyncResult?.employeeId ?? null,
      hrmsEmployeeCode: hrmsSyncResult?.employeeCode ?? null,
      hrmsOnboardingId: hrmsSyncResult?.onboardingId ?? null,
      hrmsError: hrmsSyncResult && !hrmsSyncResult.ok ? (hrmsSyncResult.error ?? 'HRMS sync failed') : null,
      candidate: {
        id: application.candidate.id,
        name: application.candidate.name,
        email: application.candidate.email,
        position: application.job.title,
        source: application.candidate.source,
        status: stageToDisplay(application.stage),
        createdAt: application.candidate.createdAt.toISOString(),
        phone: application.candidate.phone,
      },
    });
  } catch (e) {
    console.error('PATCH /api/applications/[id]', e);
    return NextResponse.json({ error: 'Failed to update application' }, { status: 500 });
  }
});
