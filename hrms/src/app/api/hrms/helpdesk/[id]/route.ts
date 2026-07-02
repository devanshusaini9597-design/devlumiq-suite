import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAuth } from '@/lib/server-auth';

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  try {
    const auth = await requireAuth(request);
    if (!auth) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const { companyId } = auth;

    const ticket = await prisma.helpTicket.findFirst({
      where: { id, employee: { companyId } },
      include: {
        employee: { select: { id: true, firstName: true, lastName: true, employeeCode: true } },
        comments: { orderBy: { createdAt: 'asc' } },
      },
    });
    if (!ticket) return NextResponse.json({ error: 'Not found' }, { status: 404 });
    return NextResponse.json({ data: ticket });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: 'Failed to fetch ticket' }, { status: 500 });
  }
}

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  try {
    const auth = await requireAuth(request);
    if (!auth) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const { companyId } = auth;

    const body = await request.json();

    if (body.action === 'comment') {
      const author = await prisma.employee.findFirst({
        where: { id: body.authorId, companyId },
        select: { id: true },
      });
      if (!author) {
        return NextResponse.json({ error: 'Employee not found in company' }, { status: 404 });
      }
      const comment = await prisma.ticketComment.create({
        data: { ticketId: id, companyId, authorId: body.authorId, content: body.content, isInternal: body.isInternal ?? false },
      });
      return NextResponse.json({ data: comment });
    }

    const data: Record<string, unknown> = {};
    if (body.status !== undefined) {
      data.status = body.status;
      if (body.status === 'RESOLVED') { data.resolvedAt = new Date(); data.resolution = body.resolution || null; }
      if (body.status === 'CLOSED') data.closedAt = new Date();
    }
    if (body.priority !== undefined) data.priority = body.priority;
    if (body.assignedTo !== undefined) data.assignedTo = body.assignedTo;
    if (body.category !== undefined) data.category = body.category;

    const ticket = await prisma.helpTicket.update({ where: { id, employee: { companyId } }, data });
    return NextResponse.json({ data: ticket });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: 'Failed to update ticket' }, { status: 500 });
  }
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  try {
    const auth = await requireAuth(request, ['SUPER_ADMIN', 'HR_ADMIN', 'HR_MANAGER']);
    if (!auth) {
      return NextResponse.json({ error: 'Insufficient permissions' }, { status: 403 });
    }
    const { companyId } = auth;

    await prisma.helpTicket.delete({ where: { id, employee: { companyId } } });
    return NextResponse.json({ success: true });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: 'Failed to delete ticket' }, { status: 500 });
  }
}
