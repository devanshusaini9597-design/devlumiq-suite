import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAuth } from '@/lib/server-auth';

export async function GET(request: Request) {
  try {
    const auth = await requireAuth(request);
    if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    const { companyId } = auth;

    const url = new URL(request.url);
    const year = url.searchParams.get('year');

    const where: Record<string, unknown> = { companyId };
    if (year) {
      const y = parseInt(year);
      where.date = { gte: new Date(`${y}-01-01`), lte: new Date(`${y}-12-31`) };
    }

    const holidays = await prisma.holiday.findMany({
      where,
      orderBy: { date: 'asc' },
    });

    return NextResponse.json({ data: holidays, total: holidays.length });
  } catch (err) {
    console.error('[holidays GET]', err);
    return NextResponse.json({ error: 'Failed to fetch holidays' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const auth = await requireAuth(request, ['SUPER_ADMIN', 'HR_ADMIN', 'HR_MANAGER']);
    if (!auth) return NextResponse.json({ error: 'Insufficient permissions' }, { status: 403 });
    const { companyId } = auth;

    const body = await request.json();
    const { name, date, type = 'COMPANY', description, recurring = false } = body;

    if (!name || !date) {
      return NextResponse.json({ error: 'name and date are required' }, { status: 400 });
    }

    const holiday = await prisma.holiday.create({
      data: {
        name,
        date: new Date(date),
        type,
        description: description ?? null,
        recurring: Boolean(recurring),
        companyId,
      },
    });

    return NextResponse.json({ data: holiday }, { status: 201 });
  } catch (err) {
    console.error('[holidays POST]', err);
    return NextResponse.json({ error: 'Failed to create holiday' }, { status: 500 });
  }
}
