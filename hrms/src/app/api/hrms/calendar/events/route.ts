import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAuth } from '@/lib/server-auth';


export async function GET(request: Request) {
  try {
    const auth = await requireAuth(request);
    if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    const { companyId } = auth;
    const { searchParams } = new URL(request.url);

    const year  = parseInt(searchParams.get('year')  || String(new Date().getFullYear()), 10);
    const month = parseInt(searchParams.get('month') || String(new Date().getMonth() + 1), 10);
    const start = new Date(year, month - 1, 1);
    const end   = new Date(year, month, 0, 23, 59, 59);

    const events = await prisma.calendarEvent.findMany({
      where: {
        companyId,
        OR: [
          { startDate: { gte: start, lte: end } },
          { endDate:   { gte: start, lte: end } },
          { AND: [{ startDate: { lte: start } }, { endDate: { gte: end } }] },
        ],
      },
      include: {
        createdBy: { select: { id: true, firstName: true, lastName: true } },
        attendees: { include: { employee: { select: { id: true, firstName: true, lastName: true, photoUrl: true } } } },
      },
      orderBy: { startDate: 'asc' },
    });

    return NextResponse.json({ data: events });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: 'Failed to fetch events' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const auth = await requireAuth(request);
    if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    const { companyId, authUser } = auth;

    const me = await prisma.employee.findFirst({ where: { userId: authUser.id, companyId }, select: { id: true } });

    const body = await request.json();
    const { title, description, type, startDate, endDate, location, allDay, attendeeIds } = body;

    if (!title?.trim() || !startDate) {
      return NextResponse.json({ error: 'title and startDate are required' }, { status: 400 });
    }

    const event = await prisma.calendarEvent.create({
      data: {
        title: title.trim(),
        description: description?.trim() || null,
        type: type || 'EVENT',
        startDate: new Date(startDate),
        endDate: endDate ? new Date(endDate) : new Date(startDate),
        location: location?.trim() || null,
        allDay: allDay ?? true,
        companyId,
        createdById: me?.id || null,
        attendees: attendeeIds?.length
          ? { create: (attendeeIds as string[]).map((empId: string) => ({ employeeId: empId, rsvpStatus: 'PENDING' })) }
          : undefined,
      },
      include: {
        createdBy: { select: { id: true, firstName: true, lastName: true } },
        attendees: { include: { employee: { select: { id: true, firstName: true, lastName: true, photoUrl: true } } } },
      },
    });

    return NextResponse.json({ data: event }, { status: 201 });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: 'Failed to create event' }, { status: 500 });
  }
}
