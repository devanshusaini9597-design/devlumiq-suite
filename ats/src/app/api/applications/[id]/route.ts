import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { stageToDisplay, displayToStage } from '@/lib/api-helpers';
import { withOrgPermission } from '@/lib/with-permission';
import { syncHiredCandidateToHRMS } from '@/lib/hrms-sync';

function todayISO(): string {
  return new Date().toISOString().split('T')[0]!;
}

function toDateISO(d: Date | null | undefined): string | null {
  if (!d) return null;
  try {
    return d.toISOString().split('T')[0] ?? null;
  } catch {
    return null;
  }
}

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
      const rawSkills = application.candidate.skills as unknown;
      const resumeSkills = Array.isArray(rawSkills)
        ? rawSkills.filter((s): s is string => typeof s === 'string' && s.trim().length > 0)
        : [];
      const taxonomySkills = (application.candidate.candidateSkills ?? [])
        .map((cs) => cs.skill?.name)
        .filter((n): n is string => Boolean(n));
      const skillsTags = [...new Set([...resumeSkills, ...taxonomySkills])];

      // Prefer accepted/sent offer for this job; else any recent offer startDate; else today
      const offers = application.candidate.offerLetters ?? [];
      const jobOffers = offers.filter((o) => o.jobId === application.jobId);
      const preferred =
        jobOffers.find((o) => o.status === 'accepted') ||
        jobOffers.find((o) => o.status === 'sent' || o.status === 'viewed') ||
        jobOffers[0] ||
        offers.find((o) => o.status === 'accepted') ||
        offers[0];
      const joiningDate = toDateISO(preferred?.startDate) || todayISO();

      hrmsSyncResult = await syncHiredCandidateToHRMS({
        name: application.candidate.name,
        email: application.candidate.email,
        phone: application.candidate.phone ?? null,
        jobTitle: application.job.title,
        organizationId: session.organizationId!,
        joiningDate,
        skillsTags,
      });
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
