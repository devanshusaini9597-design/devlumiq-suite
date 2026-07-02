import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAuth } from '@/lib/server-auth';

const VALID_STATUS = ['ACCEPTED', 'DECLINED', 'MAYBE'] as const;

// PATCH /api/hrms/calendar/events/[id]/rsvp
// Body: { status: 'ACCEPTED' | 'DECLINED' | 'MAYBE' }
export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const auth = await requireAuth(request);
    if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    const { companyId, authUser } = auth;
    const { id: eventId } = await params;

    const me = await prisma.employee.findFirst({ where: { userId: authUser.id, companyId }, select: { id: true } });
    if (!me) return NextResponse.json({ error: 'Employee record not found' }, { status: 404 });

    const event = await prisma.calendarEvent.findFirst({ where: { id: eventId, companyId } });
    if (!event) return NextResponse.json({ error: 'Event not found' }, { status: 404 });

    const body = await request.json();
    const status = body.status as string;

    if (!VALID_STATUS.includes(status as typeof VALID_STATUS[number])) {
      return NextResponse.json({ error: `status must be one of: ${VALID_STATUS.join(', ')}` }, { status: 400 });
    }

    const attendee = await prisma.eventAttendee.upsert({
      where: { eventId_employeeId: { eventId, employeeId: me.id } },
      update: { rsvpStatus: status, respondedAt: new Date() },
      create: { eventId, employeeId: me.id, rsvpStatus: status, respondedAt: new Date() },
      include: { employee: { select: { id: true, firstName: true, lastName: true } } },
    });

    return NextResponse.json({ data: attendee });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: 'Failed to update RSVP' }, { status: 500 });
  }
}
