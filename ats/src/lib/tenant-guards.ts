/**
 * Shared tenant isolation helpers for ATS API routes.
 */
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export function requireOrgId(
  organizationId: string | null | undefined,
): { ok: true; orgId: string } | { ok: false; response: NextResponse } {
  if (!organizationId) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: 'Forbidden: no organization assigned' },
        { status: 403 },
      ),
    };
  }
  return { ok: true, orgId: organizationId };
}

export async function assertCandidateInOrg(
  candidateId: string,
  organizationId: string | null | undefined,
): Promise<{ ok: true } | { ok: false; response: NextResponse }> {
  const org = requireOrgId(organizationId);
  if (!org.ok) return org;

  const candidate = await prisma.candidate.findUnique({
    where: { id: candidateId },
    select: { id: true, organizationId: true },
  });
  if (!candidate || candidate.organizationId !== org.orgId) {
    return {
      ok: false,
      response: NextResponse.json({ error: 'Candidate not found' }, { status: 404 }),
    };
  }
  return { ok: true };
}

export async function assertJobInOrg(
  jobId: string,
  organizationId: string | null | undefined,
): Promise<{ ok: true } | { ok: false; response: NextResponse }> {
  const org = requireOrgId(organizationId);
  if (!org.ok) return org;

  const job = await prisma.job.findUnique({
    where: { id: jobId },
    select: { id: true, companyId: true },
  });
  if (!job || job.companyId !== org.orgId) {
    return {
      ok: false,
      response: NextResponse.json({ error: 'Job not found' }, { status: 404 }),
    };
  }
  return { ok: true };
}

export async function assertInterviewInOrg(
  interviewId: string,
  organizationId: string | null | undefined,
): Promise<{ ok: true } | { ok: false; response: NextResponse }> {
  const org = requireOrgId(organizationId);
  if (!org.ok) return org;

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
  if (candidateOrg !== org.orgId && jobOrg !== org.orgId) {
    return {
      ok: false,
      response: NextResponse.json({ error: 'Interview not found' }, { status: 404 }),
    };
  }
  return { ok: true };
}

export function notFound(entity = 'Resource'): NextResponse {
  return NextResponse.json({ error: `${entity} not found` }, { status: 404 });
}
