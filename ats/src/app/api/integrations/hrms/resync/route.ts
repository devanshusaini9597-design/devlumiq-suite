/**
 * POST /api/integrations/hrms/resync
 *
 * Backfill / retry the ATS → HRMS employee sync for this organization.
 *
 * Why this exists: the live sync (on candidate → HIRED) is best-effort and can
 * miss if HRMS was unreachable or the connection was configured AFTER some
 * candidates were already hired — the exact situation during first-time
 * installation. This endpoint re-pushes every HIRED application in the org.
 *
 * The HRMS sync endpoint is idempotent (dedupes by email + company), so
 * re-running this is always safe and never creates duplicate employees.
 *
 * Body (optional): { applicationId?: string }  — retry a single application.
 * Requires MANAGE_INTEGRATIONS.
 */
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { withOrgPermission } from '@/lib/with-permission';
import {
  syncHiredCandidateToHRMS,
  buildHiredPayload,
  isHrmsSyncConfigured,
} from '@/lib/hrms-sync';

const APPLICATION_INCLUDE = {
  candidate: {
    include: {
      candidateSkills: { include: { skill: { select: { name: true } } } },
      offerLetters: {
        orderBy: { updatedAt: 'desc' as const },
        take: 5,
        select: { startDate: true, status: true, jobId: true },
      },
    },
  },
  job: true,
};

export const POST = withOrgPermission('MANAGE_INTEGRATIONS', async (
  request: NextRequest,
  _ctx,
  session,
) => {
  if (!isHrmsSyncConfigured()) {
    return NextResponse.json(
      {
        error:
          'HRMS sync is not configured on this ATS instance. Set HRMS_INTERNAL_URL and HRMS_SYNC_SECRET, then retry.',
        code: 'HRMS_SYNC_NOT_CONFIGURED',
      },
      { status: 503 },
    );
  }

  const orgId = session.organizationId!;
  const body = await request.json().catch(() => ({}));
  const applicationId = typeof body?.applicationId === 'string' ? body.applicationId : null;

  // Only applications whose job belongs to this org may be synced.
  const orgJobIds = (
    await prisma.job.findMany({ where: { companyId: orgId }, select: { id: true } })
  ).map((j) => j.id);

  const applications = await prisma.application.findMany({
    where: {
      stage: 'HIRED',
      jobId: { in: orgJobIds },
      ...(applicationId ? { id: applicationId } : {}),
    },
    include: APPLICATION_INCLUDE,
  });

  if (applicationId && applications.length === 0) {
    return NextResponse.json(
      { error: 'Hired application not found in this organization.' },
      { status: 404 },
    );
  }

  let synced = 0;
  let failed = 0;
  const results: Array<{
    applicationId: string;
    candidate: string;
    ok: boolean;
    employeeId?: string;
    employeeCode?: string;
    error?: string;
  }> = [];

  for (const application of applications) {
    const payload = buildHiredPayload(application, orgId);
    const result = await syncHiredCandidateToHRMS(payload);
    if (result.ok) synced++;
    else failed++;
    results.push({
      applicationId: application.id,
      candidate: application.candidate.email,
      ok: result.ok,
      employeeId: result.employeeId,
      employeeCode: result.employeeCode,
      error: result.ok ? undefined : result.error,
    });
  }

  return NextResponse.json({
    total: applications.length,
    synced,
    failed,
    results,
  });
});
