import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAuth } from '@/lib/server-auth';

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const auth = await requireAuth(request);
    if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    const { companyId } = auth;
    const { id } = await params;

    const existing = await prisma.calendarEvent.findFirst({ where: { id, companyId } });
    if (!existing) return NextResponse.json({ error: 'Event not found' }, { status: 404 });

    const body = await request.json();
    const { title, description, type, startDate, endDate, location, allDay, attendeeIds } = body;

    const event = await prisma.calendarEvent.update({
      where: { id },
      data: {
        title: title?.trim() ?? existing.title,
        description: description?.trim() ?? existing.description,
        type: type ?? existing.type,
        startDate: startDate ? new Date(startDate) : existing.startDate,
        endDate: endDate ? new Date(endDate) : (startDate ? new Date(startDate) : existing.endDate),
        location: location?.trim() ?? existing.location,
        allDay: allDay ?? existing.allDay,
        ...(Array.isArray(attendeeIds) && {
          attendees: {
            deleteMany: {},
            create: (attendeeIds as string[]).map((empId: string) => ({ employeeId: empId, rsvpStatus: 'PENDING' })),
          },
        }),
      },
      include: {
        createdBy: { select: { id: true, firstName: true, lastName: true } },
        attendees: { include: { employee: { select: { id: true, firstName: true, lastName: true, photoUrl: true } } } },
      },
    });

    return NextResponse.json({ data: event });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: 'Failed to update event' }, { status: 500 });
  }
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const auth = await requireAuth(request);
    if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    const { companyId } = auth;
    const { id } = await params;

    const existing = await prisma.calendarEvent.findFirst({ where: { id, companyId } });
    if (!existing) return NextResponse.json({ error: 'Event not found' }, { status: 404 });

    await prisma.calendarEvent.delete({ where: { id } });
    return NextResponse.json({ message: 'Event deleted' });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: 'Failed to delete event' }, { status: 500 });
  }
}
