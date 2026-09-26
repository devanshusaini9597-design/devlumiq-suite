import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { withOrgPermission } from '@/lib/with-permission';
import { assertJobInOrg } from '@/lib/tenant-guards';
import type { SessionUser } from '@/lib/auth';
import { allowIntegrationStubs } from '@/lib/integration-stubs';
import { resolveOrgCredential, type ByokProvider } from '@/lib/org-credentials';
import { assertModuleEnabled } from '@/lib/tenant-modules';

/**
 * Job board posting — BYOK via Settings → Integrations (or host env fallback).
 *
 * Partner APIs often require marketplace approval; with valid keys we POST live.
 * Without credentials: fail-closed in production (unless ALLOW_INTEGRATION_STUBS).
 */

type BoardPostResult = {
  board: string;
  status: string;
  externalId: string | null;
  postUrl: string;
  syncError?: string | null;
  live: boolean;
};

function boardToProvider(board: string): ByokProvider | null {
  const key = board.toUpperCase();
  if (key === 'LINKEDIN') return 'linkedin';
  if (key === 'INDEED') return 'indeed';
  if (key === 'NAUKRI') return 'naukri';
  return null;
}

async function resolveBoardCredential(
  organizationId: string | null | undefined,
  board: string,
): Promise<string | null> {
  const provider = boardToProvider(board);
  if (!provider) return null;
  const cred = await resolveOrgCredential(organizationId, provider);
  return cred?.secret ?? null;
}

async function postToLinkedIn(
  token: string,
  job: { title: string; description: string | null; location: string | null },
): Promise<{ externalId: string; postUrl: string }> {
  const res = await fetch('https://api.linkedin.com/rest/jobs', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      'LinkedIn-Version': '202401',
      'X-Restli-Protocol-Version': '2.0.0',
    },
    body: JSON.stringify({
      title: job.title,
      description: job.description || '',
      location: job.location || '',
    }),
  });
  if (!res.ok) {
    const detail = await res.text().catch(() => '');
    throw new Error(`LinkedIn ${res.status}: ${detail.slice(0, 300)}`);
  }
  const data = (await res.json().catch(() => ({}))) as { id?: string; jobPostingUrl?: string };
  return {
    externalId: data.id || `linkedin-${Date.now()}`,
    postUrl: data.jobPostingUrl || '',
  };
}

async function postToIndeed(
  token: string,
  job: { title: string; description: string | null; location: string | null },
): Promise<{ externalId: string; postUrl: string }> {
  const res = await fetch('https://apis.indeed.com/ads/v1/jobs', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      title: job.title,
      description: job.description || '',
      location: job.location || '',
    }),
  });
  if (!res.ok) {
    const detail = await res.text().catch(() => '');
    throw new Error(`Indeed ${res.status}: ${detail.slice(0, 300)}`);
  }
  const data = (await res.json().catch(() => ({}))) as { jobKey?: string; url?: string };
  return {
    externalId: data.jobKey || `indeed-${Date.now()}`,
    postUrl: data.url || '',
  };
}

async function postToNaukri(
  apiKey: string,
  job: { title: string; description: string | null; location: string | null },
): Promise<{ externalId: string; postUrl: string }> {
  const res = await fetch('https://www.naukri.com/recruiters/api/v1/jobs', {
    method: 'POST',
    headers: {
      'X-API-Key': apiKey,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      title: job.title,
      description: job.description || '',
      location: job.location || '',
    }),
  });
  if (!res.ok) {
    const detail = await res.text().catch(() => '');
    throw new Error(`Naukri ${res.status}: ${detail.slice(0, 300)}`);
  }
  const data = (await res.json().catch(() => ({}))) as { jobId?: string; url?: string };
  return {
    externalId: data.jobId || `naukri-${Date.now()}`,
    postUrl: data.url || '',
  };
}

async function attemptLivePost(
  organizationId: string | null | undefined,
  board: string,
  job: { title: string; description: string | null; location: string | null },
): Promise<{ externalId: string; postUrl: string } | null> {
  const cred = await resolveBoardCredential(organizationId, board);
  if (!cred) return null;
  const key = board.toUpperCase();
  if (key === 'LINKEDIN') return postToLinkedIn(cred, job);
  if (key === 'INDEED') return postToIndeed(cred, job);
  if (key === 'NAUKRI') return postToNaukri(cred, job);
  return null;
}

async function upsertBoardPosting(data: {
  jobId: string;
  board: string;
  status: string;
  externalId: string | null;
  postUrl: string;
  syncError?: string | null;
}) {
  const existing = await prisma.jobBoardIntegration.findFirst({
    where: { jobId: data.jobId, board: data.board as any },
  });
  if (existing) {
    return prisma.jobBoardIntegration.update({
      where: { id: existing.id },
      data: {
        status: data.status,
        externalId: data.externalId,
        postUrl: data.postUrl,
        syncError: data.syncError ?? null,
        postedAt: new Date(),
      },
    });
  }
  return prisma.jobBoardIntegration.create({
    data: {
      jobId: data.jobId,
      board: data.board as any,
      status: data.status,
      externalId: data.externalId,
      postUrl: data.postUrl,
      syncError: data.syncError ?? null,
    },
  });
}

export const POST = withOrgPermission('MANAGE_INTEGRATIONS', async (request: NextRequest, _ctx, session: SessionUser) => {
  try {
    const moduleGate = await assertModuleEnabled(session.organizationId!, 'JOB_BOARDS');
    if (moduleGate) return moduleGate;
    const { jobId, boards } = await request.json();

    const jobCheck = await assertJobInOrg(jobId, session.organizationId);
    if (!jobCheck.ok) return jobCheck.response;

    const job = await prisma.job.findUnique({
      where: { id: jobId },
      include: { company: true },
    });

    if (!job) {
      return NextResponse.json({ error: 'Job not found' }, { status: 404 });
    }

    if (!Array.isArray(boards) || boards.length === 0) {
      return NextResponse.json({ error: 'boards array is required' }, { status: 400 });
    }

    const results: BoardPostResult[] = [];
    const errors: { board: string; error: string }[] = [];
    let anyCredential = false;

    for (const board of boards as string[]) {
      const boardKey = String(board).toUpperCase();

      // Careers website — always "live": ensure Active + return public URL
      if (boardKey === 'WEBSITE' || boardKey === 'CAREERS') {
        try {
          if (String(job.status).toLowerCase() !== 'active') {
            await prisma.job.update({
              where: { id: jobId },
              data: { status: 'Active' },
            });
          }
          const base =
            process.env.NEXT_PUBLIC_APP_URL ||
            process.env.NEXT_PUBLIC_ATS_URL ||
            '';
          const slug = job.company?.slug;
          const postUrl = slug
            ? `${base.replace(/\/$/, '')}/careers/${jobId}?company=${encodeURIComponent(slug)}`
            : `${base.replace(/\/$/, '')}/careers/${jobId}`;
          const posting = await upsertBoardPosting({
            jobId,
            board: 'WEBSITE',
            status: 'published',
            externalId: `careers-${jobId}`,
            postUrl,
            syncError: null,
          });
          results.push({
            board: 'website',
            status: posting.status,
            externalId: posting.externalId,
            postUrl: posting.postUrl || postUrl,
            live: true,
          });
          anyCredential = true;
        } catch (err) {
          const message = err instanceof Error ? err.message : 'Careers publish failed';
          errors.push({ board: 'website', error: message });
        }
        continue;
      }

      const cred = await resolveBoardCredential(session.organizationId, board);
      if (cred) anyCredential = true;

      try {
        const live = await attemptLivePost(session.organizationId, board, {
          title: job.title,
          description: job.description,
          location: job.location,
        });

        if (live) {
          const posting = await upsertBoardPosting({
            jobId,
            board,
            status: 'published',
            externalId: live.externalId,
            postUrl: live.postUrl,
            syncError: null,
          });
          results.push({
            board,
            status: posting.status,
            externalId: posting.externalId,
            postUrl: posting.postUrl || '',
            live: true,
          });
        } else if (allowIntegrationStubs()) {
          const posting = await upsertBoardPosting({
            jobId,
            board,
            status: 'draft',
            externalId: `stub-${board.toLowerCase()}-${Date.now()}`,
            postUrl: '',
            syncError: null,
          });
          results.push({
            board,
            status: posting.status,
            externalId: posting.externalId,
            postUrl: posting.postUrl || '',
            live: false,
          });
        } else {
          const message = `No API credentials for ${board}. Paste keys in Settings → Integrations (LinkedIn / Indeed / Naukri), or set host env LINKEDIN_JOBS_ACCESS_TOKEN / INDEED_API_KEY / NAUKRI_API_KEY.`;
          errors.push({ board, error: message });
          const posting = await upsertBoardPosting({
            jobId,
            board,
            status: 'draft',
            externalId: null,
            postUrl: '',
            syncError: message,
          });
          results.push({
            board,
            status: posting.status,
            externalId: posting.externalId,
            postUrl: '',
            syncError: message,
            live: false,
          });
        }
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Board post failed';
        errors.push({ board, error: message });
        const posting = await upsertBoardPosting({
          jobId,
          board,
          status: 'draft',
          externalId: null,
          postUrl: '',
          syncError: message,
        });
        results.push({
          board,
          status: posting.status,
          externalId: posting.externalId,
          postUrl: '',
          syncError: message,
          live: false,
        });
      }
    }

    const payload: Record<string, unknown> = {
      success: errors.length === 0,
      postings: results,
      message: anyCredential
        ? `Processed ${results.length} board(s)${errors.length ? ` with ${errors.length} error(s)` : ''}.`
        : `Job board records staged for ${results.length} board(s). Live API credentials not configured.`,
    };

    if (!anyCredential) {
      payload._stub = true;
    }
    if (errors.length) {
      payload.errors = errors;
    }

    const failClosed = !anyCredential && !allowIntegrationStubs();
    return NextResponse.json(payload, {
      status: failClosed ? 503 : errors.length && anyCredential ? 502 : 200,
    });
  } catch (error) {
    console.error('Error posting to job boards:', error);
    return NextResponse.json({ error: 'Failed to post job' }, { status: 500 });
  }
});

export const GET = withOrgPermission('MANAGE_INTEGRATIONS', async (request: NextRequest, _ctx, session: SessionUser) => {
  try {
    const orgId = session.organizationId!;
    const { searchParams } = new URL(request.url);
    const jobId = searchParams.get('jobId');

    if (!jobId) {
      return NextResponse.json({ error: 'Job ID required' }, { status: 400 });
    }

    const jobCheck = await assertJobInOrg(jobId, orgId);
    if (!jobCheck.ok) return jobCheck.response;

    const postings = await prisma.jobBoardIntegration.findMany({
      where: { jobId, job: { companyId: orgId } },
      orderBy: { postedAt: 'desc' },
    });

    return NextResponse.json(postings);
  } catch (error) {
    console.error('Error fetching board postings:', error);
    return NextResponse.json({ error: 'Failed to fetch postings' }, { status: 500 });
  }
});

export const DELETE = withOrgPermission('MANAGE_INTEGRATIONS', async (request: NextRequest, _ctx, session: SessionUser) => {
  try {
    const orgId = session.organizationId!;
    const { postingId } = await request.json();

    const posting = await prisma.jobBoardIntegration.findFirst({
      where: { id: postingId, job: { companyId: orgId } },
    });

    if (!posting) {
      return NextResponse.json({ error: 'Posting not found' }, { status: 404 });
    }

    await prisma.jobBoardIntegration.delete({
      where: { id: posting.id },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error removing job posting:', error);
    return NextResponse.json({ error: 'Failed to remove posting' }, { status: 500 });
  }
});
