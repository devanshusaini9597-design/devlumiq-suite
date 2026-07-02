import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAuth } from '@/lib/server-auth';

export async function GET(request: Request) {
  try {
    const auth = await requireAuth(request);
    if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    const { companyId } = auth;

    const shifts = await prisma.shift.findMany({
      where: { companyId },
      orderBy: { name: 'asc' },
      include: { _count: { select: { employees: true } } },
    });

    return NextResponse.json({ data: shifts, total: shifts.length });
  } catch (err) {
    console.error('[shifts GET]', err);
    return NextResponse.json({ error: 'Failed to fetch shifts' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const auth = await requireAuth(request, ['SUPER_ADMIN', 'HR_ADMIN', 'HR_MANAGER']);
    if (!auth) return NextResponse.json({ error: 'Insufficient permissions' }, { status: 403 });
    const { companyId } = auth;

    const body = await request.json();
    const { name, startTime, endTime, gracePeriod = 10, breakDuration = 30, isNightShift = false, workingDays } = body;

    if (!name || !startTime || !endTime) {
      return NextResponse.json({ error: 'name, startTime, and endTime are required' }, { status: 400 });
    }

    const shift = await prisma.shift.create({
      data: {
        name,
        startTime,
        endTime,
        gracePeriod: Number(gracePeriod),
        breakDuration: Number(breakDuration),
        isNightShift: Boolean(isNightShift),
        workingDays: JSON.stringify(workingDays ?? [1, 2, 3, 4, 5]),
        companyId,
      },
    });

    return NextResponse.json({ data: shift }, { status: 201 });
  } catch (err) {
    console.error('[shifts POST]', err);
    return NextResponse.json({ error: 'Failed to create shift' }, { status: 500 });
  }
}
