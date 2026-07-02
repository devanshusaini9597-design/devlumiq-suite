import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAuth } from '@/lib/server-auth';

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  try {
    const auth = await requireAuth(request, ['SUPER_ADMIN', 'HR_ADMIN', 'HR_MANAGER', 'RECRUITER']);
    if (!auth) return NextResponse.json({ error: 'Insufficient permissions' }, { status: 403 });
    const { companyId } = auth;
    const body = await request.json();

    const updateData: Record<string, unknown> = {};
    if (body.title !== undefined) updateData.name = body.title;
    if (body.type  !== undefined) updateData.type = body.type;
    if (body.date  !== undefined) updateData.date = new Date(body.date);
    if (body.endDate !== undefined) updateData.endDate = body.endDate ? new Date(body.endDate) : null;
    if (body.description !== undefined) updateData.description = body.description ?? null;

    const updated = await prisma.holiday.update({
      where: { id, companyId },
      data: updateData,
    });
    return NextResponse.json({ data: updated });
  } catch {
    return NextResponse.json({ error: 'Failed to update event' }, { status: 500 });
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

    await prisma.holiday.delete({ where: { id, companyId } });
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: 'Event not found' }, { status: 404 });
  }
}
