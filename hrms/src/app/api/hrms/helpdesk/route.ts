import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAuth } from '@/lib/server-auth';

function generateTicketCode(): string {
  const num = Math.floor(10000 + Math.random() * 90000);
  return `TKT-${num}`;
}

export async function GET(request: Request) {
  try {
    const auth = await requireAuth(request);
    if (!auth) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const { companyId, role } = auth;

    const { searchParams } = new URL(request.url);
    const employeeId = searchParams.get('employeeId') || '';
    const status = searchParams.get('status') || '';
    const category = searchParams.get('category') || '';
    const priority = searchParams.get('priority') || '';
    const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10));
    const limit = Math.min(parseInt(searchParams.get('limit') || '20', 10), 100);
    const skip = (page - 1) * limit;

    const isAdmin = ['SUPER_ADMIN', 'HR_ADMIN', 'HR_MANAGER'].includes(role);

    const where: Record<string, unknown> = {};
    if (!isAdmin && employeeId) where.employeeId = employeeId;
    if (status) where.status = status;
    if (category) where.category = category;
    if (priority) where.priority = priority;
    where.employee = { ...(where.employee as object || {}), companyId };

    const [tickets, total] = await Promise.all([
      prisma.helpTicket.findMany({
        where,
        include: {
          employee: { select: { id: true, firstName: true, lastName: true, employeeCode: true, department: { select: { name: true } } } },
          _count: { select: { comments: true } },
        },
        orderBy: [{ priority: 'desc' }, { createdAt: 'desc' }],
        skip,
        take: limit,
      }),
      prisma.helpTicket.count({ where }),
    ]);

    return NextResponse.json({ data: tickets, total, page, limit });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: 'Failed to fetch tickets' }, { status: 500 });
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
    const { employeeId, title, description, category, priority = 'MEDIUM' } = body;

    if (companyId) {
      const emp = await prisma.employee.findFirst({
        where: { id: employeeId, companyId },
      });
      if (!emp) {
        return NextResponse.json({ error: 'Employee not found in this company' }, { status: 404 });
      }
    }

    if (!employeeId || !title?.trim() || !description?.trim() || !category) {
      return NextResponse.json({ error: 'employeeId, title, description, category required' }, { status: 400 });
    }

    let ticketCode = generateTicketCode();
    let attempts = 0;
    while (attempts < 5) {
      const exists = await prisma.helpTicket.findFirst({ where: { ticketCode, companyId } });
      if (!exists) break;
      ticketCode = generateTicketCode();
      attempts++;
    }

    const ticket = await prisma.helpTicket.create({
      data: {
        employee: { connect: { id: employeeId } },
        company: { connect: { id: companyId } },
        ticketCode,
        title: title.trim(),
        description: description.trim(),
        category,
        priority,
        status: 'OPEN',
      },
      include: { employee: { select: { id: true, firstName: true, lastName: true } } },
    });

    return NextResponse.json({ data: ticket }, { status: 201 });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: 'Failed to create ticket' }, { status: 500 });
  }
}
