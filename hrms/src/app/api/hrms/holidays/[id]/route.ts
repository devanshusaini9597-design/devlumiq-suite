import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAuth } from '@/lib/server-auth';

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  try {
    const auth = await requireAuth(request, ['SUPER_ADMIN', 'HR_ADMIN', 'HR_MANAGER']);
    if (!auth) return NextResponse.json({ error: 'Insufficient permissions' }, { status: 403 });
    const { companyId } = auth;
    const body = await request.json();

    const updateData: Record<string, unknown> = {};
    if (body.name !== undefined)        updateData.name = body.name;
    if (body.date !== undefined)        updateData.date = new Date(body.date);
    if (body.type !== undefined)        updateData.type = body.type;
    if (body.description !== undefined) updateData.description = body.description ?? null;
    if (body.recurring !== undefined)   updateData.recurring = Boolean(body.recurring);

    const holiday = await prisma.holiday.update({ where: { id, companyId }, data: updateData });
    return NextResponse.json({ data: holiday });
  } catch (err) {
    console.error('[holidays PATCH]', err);
    return NextResponse.json({ error: 'Failed to update holiday' }, { status: 500 });
  }
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  try {
    const auth = await requireAuth(request, ['SUPER_ADMIN', 'HR_ADMIN', 'HR_MANAGER']);
    if (!auth) return NextResponse.json({ error: 'Insufficient permissions' }, { status: 403 });
    const { companyId } = auth;
    await prisma.holiday.delete({ where: { id, companyId } });
    return NextResponse.json({ success: true });
  } catch (err) {
    console.error('[holidays DELETE]', err);
    return NextResponse.json({ error: 'Failed to delete holiday' }, { status: 500 });
  }
}
