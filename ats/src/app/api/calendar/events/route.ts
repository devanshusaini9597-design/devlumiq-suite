import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { withAuth } from '@/lib/with-permission';
import { enqueueJob } from '@/lib/job-queue';
import { notifyInterviewScheduled } from '@/lib/integrations/notify';
import type { SessionUser } from '@/lib/auth';
import type { Prisma } from '@prisma/client';

async function orgEventWhere(session: SessionUser): Promise<Prisma.InterviewEventWhereInput> {
  const orgId = session.organizationId;
  if (!orgId) {
    return { assignedToId: session.id };
  }

  const [jobIds, candidateIds] = await Promise.all([
    prisma.job.findMany({ where: { companyId: orgId }, select: { id: true } }).then((rows) =>
      rows.map((j) => j.id),
    ),
    prisma.candidate
      .findMany({ where: { organizationId: orgId }, select: { id: true } })
      .then((rows) => rows.map((c) => c.id)),
  ]);

  const clauses: Prisma.InterviewEventWhereInput[] = [{ assignedToId: session.id }];
  if (jobIds.length) clauses.push({ jobId: { in: jobIds } });
  if (candidateIds.length) clauses.push({ candidateId: { in: candidateIds } });

  return { OR: clauses };
}

function serializeEvent(
  e: {
    id: string;
    title: string;
    type: string;
    start: Date;
    end: Date | null;
    location: string | null;
    videoLink: string | null;
    status: string;
    candidateId: string | null;
    jobId: string | null;
    interviewers: unknown;
    prepNotes: string | null;
    agenda: string | null;
    candidate?: { name: string | null; email: string | null } | null;
    job?: { title: string | null } | null;
  },
) {
  return {
    id: e.id,
    title: e.title,
    type: e.type,
    start: e.start.toISOString(),
    end: e.end?.toISOString() ?? null,
    candidate: e.candidate?.name ?? null,
    candidateId: e.candidateId,
    candidateEmail: e.candidate?.email ?? null,
    position: e.job?.title ?? null,
    jobId: e.jobId,
    interviewers: e.interviewers ?? null,
    location: e.location ?? null,
    videoLink: e.videoLink ?? null,
    status: e.status,
    prepNotes: e.prepNotes ?? null,
    agenda: e.agenda ?? null,
  };
}

export const GET = withAuth(async (request: NextRequest, _ctx, session) => {
  try {
    const { searchParams } = new URL(request.url);
    const start = searchParams.get('start');
    const end = searchParams.get('end');
    const type = searchParams.get('type');
    const status = searchParams.get('status');

    const startDate = start ? new Date(start) : new Date(0);
    const endDate = end ? new Date(end) : new Date(Date.now() + 365 * 24 * 60 * 60 * 1000);

    const orgWhere = await orgEventWhere(session);

    const events = await prisma.interviewEvent.findMany({
      where: {
        AND: [
          orgWhere,
          { start: { gte: startDate, lte: endDate } },
          type && type !== 'ALL' ? { type } : {},
          status && status !== 'ALL' ? { status } : {},
        ],
      },
      include: {
        candidate: { select: { name: true, email: true } },
        job: { select: { title: true } },
      },
      orderBy: { start: 'asc' },
      take: 500,
    });

    return NextResponse.json(events.map(serializeEvent));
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
    const location = body.location ? String(body.location).trim() : null;
    const videoLink = body.videoLink ? String(body.videoLink).trim() : null;
    const type = String(body.type || 'video');
    const status = String(body.status || 'scheduled');
    const prepNotes = body.prepNotes ? String(body.prepNotes).trim() : null;
    const agenda = body.agenda ? String(body.agenda).trim() : null;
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

    const durationMins = Math.max(15, Math.round((end.getTime() - start.getTime()) / 60000));

    const event = await prisma.interviewEvent.create({
      data: {
        title,
        type,
        start,
        end,
        location,
        videoLink,
        status,
        prepNotes,
        agenda,
        duration: durationMins,
        candidateId: candidateId || undefined,
        jobId: jobId || undefined,
        assignedToId: session.id,
        interviewers: attendees.length ? attendees : undefined,
      },
      include: {
        candidate: { select: { name: true, email: true } },
        job: { select: { title: true } },
      },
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

    return NextResponse.json(serializeEvent(event), { status: 201 });
  } catch (e) {
    console.error('POST /api/calendar/events', e);
    return NextResponse.json({ error: 'Failed to create calendar event' }, { status: 500 });
  }
});

export const PATCH = withAuth(async (request: NextRequest, _ctx, session) => {
  try {
    const body = await request.json();
    const id = typeof body.id === 'string' ? body.id : '';
    if (!id) return NextResponse.json({ error: 'id required' }, { status: 400 });

    const orgWhere = await orgEventWhere(session);
    const existing = await prisma.interviewEvent.findFirst({
      where: { AND: [{ id }, orgWhere] },
    });
    if (!existing) return NextResponse.json({ error: 'Not found' }, { status: 404 });

    const data: Prisma.InterviewEventUpdateInput = {};
    if (body.title !== undefined) data.title = String(body.title).trim() || existing.title;
    if (body.type !== undefined) data.type = String(body.type);
    if (body.status !== undefined) data.status = String(body.status);
    if (body.location !== undefined) data.location = body.location ? String(body.location).trim() : null;
    if (body.videoLink !== undefined) data.videoLink = body.videoLink ? String(body.videoLink).trim() : null;
    if (body.prepNotes !== undefined) data.prepNotes = body.prepNotes ? String(body.prepNotes).trim() : null;
    if (body.agenda !== undefined) data.agenda = body.agenda ? String(body.agenda).trim() : null;
    if (body.start !== undefined) {
      const start = new Date(body.start);
      if (Number.isNaN(start.getTime())) {
        return NextResponse.json({ error: 'Invalid start' }, { status: 400 });
      }
      data.start = start;
    }
    if (body.end !== undefined) {
      const end = body.end ? new Date(body.end) : null;
      if (end && Number.isNaN(end.getTime())) {
        return NextResponse.json({ error: 'Invalid end' }, { status: 400 });
      }
      data.end = end;
      if (body.start !== undefined || body.end !== undefined) {
        const s = body.start !== undefined ? new Date(body.start) : existing.start;
        const e = end ?? existing.end ?? new Date(s.getTime() + 60 * 60 * 1000);
        data.duration = Math.max(15, Math.round((e.getTime() - s.getTime()) / 60000));
      }
    }

    if (body.candidateId !== undefined) {
      const candidateId = body.candidateId ? String(body.candidateId) : null;
      if (candidateId && session.organizationId) {
        const ok = await prisma.candidate.findFirst({
          where: { id: candidateId, organizationId: session.organizationId },
          select: { id: true },
        });
        if (!ok) return NextResponse.json({ error: 'Candidate not found' }, { status: 404 });
      }
      data.candidate = candidateId ? { connect: { id: candidateId } } : { disconnect: true };
    }

    if (body.jobId !== undefined) {
      const jobId = body.jobId ? String(body.jobId) : null;
      if (jobId && session.organizationId) {
        const ok = await prisma.job.findFirst({
          where: { id: jobId, companyId: session.organizationId },
          select: { id: true },
        });
        if (!ok) return NextResponse.json({ error: 'Job not found' }, { status: 404 });
      }
      data.job = jobId ? { connect: { id: jobId } } : { disconnect: true };
    }

    const updated = await prisma.interviewEvent.update({
      where: { id },
      data,
      include: {
        candidate: { select: { name: true, email: true } },
        job: { select: { title: true } },
      },
    });

    return NextResponse.json(serializeEvent(updated));
  } catch (e) {
    console.error('PATCH /api/calendar/events', e);
    return NextResponse.json({ error: 'Failed to update calendar event' }, { status: 500 });
  }
});

export const DELETE = withAuth(async (request: NextRequest, _ctx, session) => {
  try {
    const { searchParams } = new URL(request.url);
    const body = await request.json().catch(() => ({}));
    const id = searchParams.get('id') || (typeof body.id === 'string' ? body.id : '');
    if (!id) return NextResponse.json({ error: 'id required' }, { status: 400 });

    const orgWhere = await orgEventWhere(session);
    const existing = await prisma.interviewEvent.findFirst({
      where: { AND: [{ id }, orgWhere] },
    });
    if (!existing) return NextResponse.json({ error: 'Not found' }, { status: 404 });

    await prisma.interviewEvent.delete({ where: { id } });
    return NextResponse.json({ ok: true, deleted: true });
  } catch (e) {
    console.error('DELETE /api/calendar/events', e);
    return NextResponse.json({ error: 'Failed to delete calendar event' }, { status: 500 });
  }
});
