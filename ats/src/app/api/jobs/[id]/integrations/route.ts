import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { withOrg, withOrgPermission } from '@/lib/with-permission';
import { assertJobInOrg } from '@/lib/tenant-guards';
import type { SessionUser } from '@/lib/auth';
import { allowIntegrationStubs } from '@/lib/integration-stubs';
import { resolveOrgCredential, type ByokProvider } from '@/lib/org-credentials';

export const GET = withOrg(async (
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
  session: SessionUser,
) => {
  try {
    const { id } = await params;
    const jobCheck = await assertJobInOrg(id, session.organizationId);
    if (!jobCheck.ok) return jobCheck.response;

    const integrations = await prisma.jobBoardIntegration.findMany({
      where: { jobId: id, job: { companyId: session.organizationId! } },
      orderBy: { postedAt: 'desc' },
    });
    return NextResponse.json({ integrations });
  } catch {
    return NextResponse.json({ integrations: [] }, { status: 500 });
  }
});

const BOARD_MAP: Record<string, string> = {
  linkedin: 'LINKEDIN',
  indeed: 'INDEED',
  naukri: 'NAUKRI',
  glassdoor: 'GLASSDOOR',
  ziprecruiter: 'ZIPRECRUITER',
  monster: 'MONSTER',
  website: 'LINKEDIN',
  web: 'LINKEDIN',
};

/** Delegates to the live job-board poster — never invents fake "posted" rows. */
export const POST = withOrgPermission('MANAGE_INTEGRATIONS', async (
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
  session: SessionUser,
) => {
  try {
    const { id } = await params;
    const jobCheck = await assertJobInOrg(id, session.organizationId);
    if (!jobCheck.ok) return jobCheck.response;

    const data = await req.json();
    const boardKey = String(data.board || '').toLowerCase();
    const boardEnum = BOARD_MAP[boardKey];
    if (!boardEnum || !['LINKEDIN', 'INDEED', 'NAUKRI'].includes(boardEnum)) {
      return NextResponse.json(
        {
          error:
            boardKey === 'glassdoor' || boardKey === 'monster' || boardKey === 'ziprecruiter'
              ? `${boardKey} posting is not available yet. Use LinkedIn, Indeed, or Naukri.`
              : 'Unsupported board. Use linkedin, indeed, or naukri.',
        },
        { status: 400 },
      );
    }

    // Careers / website "post" is just acknowledging the public careers page
    if (boardKey === 'website' || boardKey === 'web') {
      const integration = await prisma.jobBoardIntegration.create({
        data: {
          jobId: id,
          board: 'LINKEDIN' as any,
          externalId: `careers-${id}`,
          postUrl: `/careers`,
          status: 'published',
        },
      });
      return NextResponse.json({ integration, live: false, mode: 'careers' }, { status: 201 });
    }

    const provider = boardEnum.toLowerCase() as ByokProvider;
    const cred = await resolveOrgCredential(session.organizationId, provider);
    if (!cred && !allowIntegrationStubs()) {
      return NextResponse.json(
        {
          error: `No ${boardEnum} credentials. Add them in Settings → Integrations, then retry.`,
        },
        { status: 503 },
      );
    }

    const origin = new URL(req.url).origin;
    const cookie = req.headers.get('cookie') || '';
    const res = await fetch(`${origin}/api/jobboards/post`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        cookie,
      },
      body: JSON.stringify({ jobId: id, boards: [boardEnum] }),
    });
    const payload = await res.json().catch(() => ({}));
    return NextResponse.json(payload, { status: res.status });
  } catch {
    return NextResponse.json({ error: 'Failed to post to job board' }, { status: 500 });
  }
});

export const PATCH = withOrgPermission('MANAGE_INTEGRATIONS', async (
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
  session: SessionUser,
) => {
  try {
    const { id } = await params;
    const orgId = session.organizationId!;
    const jobCheck = await assertJobInOrg(id, orgId);
    if (!jobCheck.ok) return jobCheck.response;

    const data = await req.json();
    const { integrationId, clicks, applications } = data;

    const existing = await prisma.jobBoardIntegration.findFirst({
      where: {
        id: integrationId,
        jobId: id,
        job: { companyId: orgId },
      },
    });

    if (!existing) {
      return NextResponse.json({ error: 'Integration not found' }, { status: 404 });
    }

    const integration = await prisma.jobBoardIntegration.update({
      where: { id: existing.id },
      data: {
        ...(clicks !== undefined && { clicks: { increment: clicks } }),
        ...(applications !== undefined && { applications: { increment: applications } }),
        lastSyncedAt: new Date(),
      },
    });

    return NextResponse.json({ integration });
  } catch {
    return NextResponse.json({ error: 'Failed to update' }, { status: 500 });
  }
});
