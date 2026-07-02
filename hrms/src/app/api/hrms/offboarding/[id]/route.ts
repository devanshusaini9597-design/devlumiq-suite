import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAuth } from '@/lib/server-auth';

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  try {
    const auth = await requireAuth(request, ['SUPER_ADMIN', 'HR_ADMIN', 'HR_MANAGER']);
    if (!auth) {
      return NextResponse.json({ error: 'Insufficient permissions' }, { status: 403 });
    }
    const { companyId } = auth;

    const body = await request.json();

    const existing = await prisma.offboardingRecord.findFirst({ where: { id, employee: { companyId } } });
    if (!existing) return NextResponse.json({ error: 'Not found' }, { status: 404 });

    let checklist = existing.checklist ? JSON.parse(existing.checklist) : [];

    if (body.taskId && body.taskStatus !== undefined) {
      checklist = checklist.map((t: { id: string; status: string }) =>
        t.id === body.taskId ? { ...t, status: body.taskStatus, completedAt: body.taskStatus === 'COMPLETED' ? new Date().toISOString() : null } : t
      );
    }
    if (body.checklist) checklist = body.checklist;

    const completedTasks = checklist.filter((t: { status: string }) => t.status === 'COMPLETED').length;
    const totalTasks = checklist.length;
    const progressPercentage = totalTasks > 0 ? (completedTasks / totalTasks) * 100 : 0;

    const record = await prisma.offboardingRecord.update({
      where: { id, employee: { companyId } },
      data: {
        ...(body.exitDate !== undefined && { exitDate: new Date(body.exitDate) }),
        ...(body.exitType !== undefined && { exitType: body.exitType }),
        ...(body.reason !== undefined && { reason: body.reason }),
        ...(body.status !== undefined && { status: body.status }),
        ...(body.noticePeriodDays !== undefined && { noticePeriodDays: parseInt(body.noticePeriodDays) }),
        ...(body.lastWorkingDate !== undefined && { lastWorkingDate: body.lastWorkingDate ? new Date(body.lastWorkingDate) : null }),
        ...(body.exitInterviewDone !== undefined && { exitInterviewDone: body.exitInterviewDone }),
        ...(body.exitInterviewNotes !== undefined && { exitInterviewNotes: body.exitInterviewNotes }),
        ...(body.hrPartnerId !== undefined && { hrPartnerId: body.hrPartnerId }),
        ...(body.notes !== undefined && { notes: body.notes }),
        checklist: JSON.stringify(checklist),
        completedTasks,
        totalTasks,
        progressPercentage,
      },
      include: { employee: { select: { id: true, firstName: true, lastName: true } } },
    });

    return NextResponse.json({ data: record });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: 'Failed to update offboarding record' }, { status: 500 });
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

    await prisma.offboardingRecord.delete({ where: { id, employee: { companyId } } });
    return NextResponse.json({ success: true });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: 'Failed to delete offboarding record' }, { status: 500 });
  }
}
