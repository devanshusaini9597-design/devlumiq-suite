import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAuth } from '@/lib/server-auth';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const year = parseInt(searchParams.get('year') || String(new Date().getFullYear()), 10);
    const month = parseInt(searchParams.get('month') || String(new Date().getMonth() + 1), 10);
    const auth = await requireAuth(request);
    if (!auth) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const { companyId } = auth;

    const start = new Date(year, month - 1, 1);
    const end = new Date(year, month, 0, 23, 59, 59);

    const [holidays, leaveRequests, attendance] = await Promise.all([
      prisma.holiday.findMany({
        where: { date: { gte: start, lte: end }, companyId },
        orderBy: { date: 'asc' },
      }),
      prisma.leaveRequest.findMany({
        where: {
          status: { in: ['APPROVED', 'PENDING'] },
          OR: [
            { startDate: { gte: start, lte: end } },
            { endDate: { gte: start, lte: end } },
            { AND: [{ startDate: { lte: start } }, { endDate: { gte: end } }] },
          ],
          AND: [
            ...(searchParams.get('departmentId') ? [{ employee: { departmentId: searchParams.get('departmentId')! } }] : []),
            { employee: { companyId } },
          ],
        },
        include: {
          employee: {
            select: {
              id: true, firstName: true, lastName: true,
              department: { select: { id: true, name: true } },
            },
          },
          leaveType: { select: { id: true, name: true, color: true } },
        },
      }),
      prisma.attendance.findMany({
        where: {
          date: { gte: start, lte: end },
          status: { in: ['WORK_FROM_HOME', 'ABSENT'] },
          employee: { companyId },
        },
        include: {
          employee: {
            select: {
              id: true, firstName: true, lastName: true,
              department: { select: { id: true, name: true } },
            },
          },
        },
      }),
    ]);

    const events = [
      ...holidays.map(h => ({
        id: h.id,
        type: 'HOLIDAY' as const,
        title: h.name,
        date: h.date,
        endDate: h.date,
        color: '#f59e0b',
        description: h.description,
        holidayType: h.type,
      })),
      ...leaveRequests.map(l => ({
        id: l.id,
        type: 'LEAVE' as const,
        title: `${l.employee.firstName} ${l.employee.lastName} — ${l.leaveType.name}`,
        date: l.startDate,
        endDate: l.endDate,
        color: l.leaveType.color || '#6366f1',
        status: l.status,
        employee: l.employee,
        leaveType: l.leaveType,
        days: l.days,
      })),
      ...attendance.map(a => ({
        id: a.id,
        type: a.status as 'WORK_FROM_HOME' | 'ABSENT',
        title: `${a.employee.firstName} ${a.employee.lastName} — ${a.status === 'WORK_FROM_HOME' ? 'WFH' : 'Absent'}`,
        date: a.date,
        endDate: a.date,
        color: a.status === 'WORK_FROM_HOME' ? '#10b981' : '#ef4444',
        employee: a.employee,
      })),
    ];

    return NextResponse.json({ data: events, holidays: holidays.length, leaves: leaveRequests.length });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: 'Failed to fetch calendar data' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const auth = await requireAuth(request);
    if (!auth) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const { companyId } = auth;

    const body = await request.json();
    const { title, date, endDate, description, type } = body;
    const holiday = await prisma.holiday.create({
      data: {
        name: title,
        date: new Date(date),
        type: type === 'HOLIDAY' ? 'COMPANY' : 'COMPANY',
        description: description || null,
        recurring: false,
        companyId,
      },
    });
    return NextResponse.json({ data: holiday }, { status: 201 });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: 'Failed to create event' }, { status: 500 });
  }
}
