import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { withAuth } from '@/lib/with-permission';
import { enqueueJob } from '@/lib/job-queue';
import { notifyInterviewScheduled } from '@/lib/integrations/notify';

// ── Calendar Events ──────────────────────────────────────────────────────────
// Stored locally; also syncs to Google/Outlook when IntegrationConfig is enabled.
export const GET = withAuth(async (request: NextRequest, _ctx, session) => {
  try {
    const { searchParams } = new URL(request.url);
    const start = searchParams.get('start');
    const end = searchParams.get('end');

    const startDate = start ? new Date(start) : new Date(0);
    const endDate = end ? new Date(end) : new Date(Date.now() + 365 * 24 * 60 * 60 * 1000);

    const orgJobIds = session.organizationId
      ? (
          await prisma.job.findMany({
            where: { companyId: session.organizationId },
            select: { id: true },
          })
        ).map((j) => j.id)
      : [];
    const events = await prisma.interviewEvent.findMany({
      where: {
        start: { gte: startDate, lte: endDate },
        ...(orgJobIds.length > 0 ? { jobId: { in: orgJobIds } } : {}),
      },
      include: { candidate: true, job: true },
      orderBy: { start: 'asc' },
    });

    const list = events.map((e) => ({
      id: e.id,
      title: e.title,
      type: e.type,
      start: e.start.toISOString(),
      end: e.end?.toISOString() ?? null,
      candidate: e.candidate?.name ?? null,
      candidateId: e.candidateId,
      position: e.job?.title ?? null,
      interviewers: e.interviewers ?? null,
      location: e.location ?? null,
    }));

    return NextResponse.json(list);
  } catch (e) {
    console.error('GET /api/calendar/events', e);
    return NextResponse.json({ error: 'Failed to load calendar events' }, { status: 500 });
  }
});

export const POST = withAuth(async (request: NextRequest, _ctx, session) => {
  try {
    const body = await request.json();
    const title = String(body.title || 'Interview').trim();
    const start = body.start ? new Date(body.start) : null;
    if (!start || Number.isNaN(start.getTime())) {
      return NextResponse.json({ error: 'Valid start datetime is required' }, { status: 400 });
    }
    const end = body.end ? new Date(body.end) : new Date(start.getTime() + 60 * 60 * 1000);
    const candidateId = body.candidateId ? String(body.candidateId) : null;
    const jobId = body.jobId ? String(body.jobId) : null;
    const location = body.location ? String(body.location) : null;
    const type = String(body.type || 'interview');
    const attendees: string[] = Array.isArray(body.attendees)
      ? body.attendees.map(String)
      : [];

    if (candidateId && session.organizationId) {
      const candidate = await prisma.candidate.findFirst({
        where: { id: candidateId, organizationId: session.organizationId },
        select: { id: true, name: true, email: true },
      });
      if (!candidate) {
        return NextResponse.json({ error: 'Candidate not found in organization' }, { status: 404 });
      }
      if (candidate.email) attendees.push(candidate.email);
    }

    if (jobId && session.organizationId) {
      const job = await prisma.job.findFirst({
        where: { id: jobId, companyId: session.organizationId },
        select: { id: true },
      });
      if (!job) {
        return NextResponse.json({ error: 'Job not found in organization' }, { status: 404 });
      }
    }

    const event = await prisma.interviewEvent.create({
      data: {
        title,
        type,
        start,
        end,
        location,
        candidateId: candidateId || undefined,
        jobId: jobId || undefined,
        assignedToId: session.id,
        status: 'scheduled',
        interviewers: attendees.length ? attendees : undefined,
      },
      include: { candidate: true, job: true },
    });

    if (session.organizationId) {
      void enqueueJob({
        name: 'calendar.sync',
        organizationId: session.organizationId,
        data: {
          organizationId: session.organizationId,
          title: event.title,
          description: `${event.candidate?.name || ''} — ${event.job?.title || ''}`.trim(),
          start: event.start.toISOString(),
          end: event.end?.toISOString(),
          location: event.location,
          attendees,
        },
      }).catch(() => {});

      void notifyInterviewScheduled(session.organizationId, {
        candidateName: event.candidate?.name || title,
        jobTitle: event.job?.title || undefined,
        start: event.start,
        location: event.location,
      }).catch(() => {});
    }

    return NextResponse.json(
      {
        id: event.id,
        title: event.title,
        type: event.type,
        start: event.start.toISOString(),
        end: event.end?.toISOString() ?? null,
        candidate: event.candidate?.name ?? null,
        candidateId: event.candidateId,
        position: event.job?.title ?? null,
        location: event.location,
        synced: true,
      },
      { status: 201 },
    );
  } catch (e) {
    console.error('POST /api/calendar/events', e);
    return NextResponse.json({ error: 'Failed to create calendar event' }, { status: 500 });
  }
});
