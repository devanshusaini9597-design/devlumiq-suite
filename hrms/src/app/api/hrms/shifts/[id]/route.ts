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
    if (body.name !== undefined)         updateData.name = body.name;
    if (body.startTime !== undefined)    updateData.startTime = body.startTime;
    if (body.endTime !== undefined)      updateData.endTime = body.endTime;
    if (body.gracePeriod !== undefined)  updateData.gracePeriod = Number(body.gracePeriod);
    if (body.breakDuration !== undefined) updateData.breakDuration = Number(body.breakDuration);
    if (body.isNightShift !== undefined) updateData.isNightShift = Boolean(body.isNightShift);
    if (body.workingDays !== undefined)  updateData.workingDays = JSON.stringify(body.workingDays);

    const shift = await prisma.shift.update({ where: { id, companyId }, data: updateData });
    return NextResponse.json({ data: shift });
  } catch (err) {
    console.error('[shifts PATCH]', err);
    return NextResponse.json({ error: 'Failed to update shift' }, { status: 500 });
  }
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  try {
    const auth = await requireAuth(request, ['SUPER_ADMIN', 'HR_ADMIN', 'HR_MANAGER']);
    if (!auth) return NextResponse.json({ error: 'Insufficient permissions' }, { status: 403 });
    const { companyId } = auth;

    const linked = await prisma.employee.count({ where: { shiftId: id, companyId } });
    if (linked > 0) {
      return NextResponse.json({ error: `Cannot delete — ${linked} employee(s) are on this shift` }, { status: 409 });
    }

    await prisma.shift.delete({ where: { id, companyId } });
    return NextResponse.json({ success: true });
  } catch (err) {
    console.error('[shifts DELETE]', err);
    return NextResponse.json({ error: 'Failed to delete shift' }, { status: 500 });
  }
}
