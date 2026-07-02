import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { withPermission } from '@/lib/with-permission';

/**
 * ⚠️  JOB BOARD POSTING — STUB IMPLEMENTATION
 *
 * This endpoint creates a database record for each board posting but does NOT
 * call any real job board APIs. Live posting to LinkedIn, Indeed, Glassdoor etc.
 * requires individual API partnerships and credentials from each platform.
 *
 * What IS functional:
 *   - DB record creation (workflow, audit trail)
 *   - Status tracking in the ATS UI
 *   - DELETE / GET for managing existing stubs
 *
 * What is NOT functional without additional work:
 *   - Actual job syndication to LinkedIn Jobs API
 *   - Indeed Employer API posting
 *   - Glassdoor Partner API
 *   - Any other external job board
 *
 * HOW TO ENABLE: Replace the stub block in the POST handler below with
 * a real API call per board. The DB upsert logic can remain as-is.
 *
 * DO NOT market this feature as "live job board posting" until integrated.
 */

// POST /api/jobboards/post - Post job to multiple boards
export const POST = withPermission('MANAGE_INTEGRATIONS', async (request: NextRequest) => {
  try {
    const { jobId, boards } = await request.json();

    const job = await prisma.job.findUnique({
      where: { id: jobId },
      include: { company: true },
    });

    if (!job) {
      return NextResponse.json({ error: 'Job not found' }, { status: 404 });
    }

    const postings = await Promise.all(
      boards.map(async (board: string) => {
        // ── STUB: Replace this block with real board-specific API calls ──────
        // Example for LinkedIn:
        //   const res = await fetch('https://api.linkedin.com/v2/jobPostings', {
        //     method: 'POST',
        //     headers: { Authorization: `Bearer ${process.env.LINKEDIN_ACCESS_TOKEN}` },
        //     body: JSON.stringify({ ...jobPayload }),
        //   });
        //   const data = await res.json();
        //   externalId = data.id; postUrl = data.applyUrl;
        // ─────────────────────────────────────────────────────────────────────
        const posting = await prisma.jobBoardIntegration.create({
          data: {
            jobId,
            board: board as any,
            status: 'draft',
            externalId: `stub-${board.toLowerCase()}-${Date.now()}`,
            postUrl: '',
          },
        });
        return posting;
      })
    );

    return NextResponse.json({
      success: true,
      postings,
      message: `Job board records staged for ${postings.length} board(s). Live API integration required for actual publishing.`,
      _stub: true,
    });
  } catch (error) {
    console.error('Error posting to job boards:', error);
    return NextResponse.json({ error: 'Failed to post job' }, { status: 500 });
  }
});

// GET /api/jobboards/post - Get job board postings for a job
export const GET = withPermission('MANAGE_INTEGRATIONS', async (request: NextRequest) => {
  try {
    const { searchParams } = new URL(request.url);
    const jobId = searchParams.get('jobId');

    if (!jobId) {
      return NextResponse.json({ error: 'Job ID required' }, { status: 400 });
    }

    const postings = await prisma.jobBoardIntegration.findMany({
      where: { jobId },
      orderBy: { postedAt: 'desc' },
    });

    return NextResponse.json(postings);
  } catch (error) {
    console.error('Error fetching board postings:', error);
    return NextResponse.json({ error: 'Failed to fetch postings' }, { status: 500 });
  }
});

// DELETE /api/jobboards/post - Remove job from board
export const DELETE = withPermission('MANAGE_INTEGRATIONS', async (request: NextRequest) => {
  try {
    const { postingId } = await request.json();

    await prisma.jobBoardIntegration.delete({
      where: { id: postingId },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error removing job posting:', error);
    return NextResponse.json({ error: 'Failed to remove posting' }, { status: 500 });
  }
});
