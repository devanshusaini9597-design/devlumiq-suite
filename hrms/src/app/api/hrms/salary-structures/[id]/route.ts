import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAuth } from '@/lib/server-auth';

const CAN_WRITE = ['SUPER_ADMIN', 'HR_ADMIN', 'PAYROLL_ADMIN'];

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const auth = await requireAuth(request);
    if (!auth) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const { companyId } = auth;
    const { id } = await params;

    const s = await prisma.salaryStructure.findFirst({
      where: {
        id,
        companyId,
      },
      include: { _count: { select: { employees: true } } },
    });
    if (!s) return NextResponse.json({ error: 'Not found' }, { status: 404 });
    return NextResponse.json({
      data: { ...s, components: JSON.parse(s.components), assignedCount: s._count.employees },
    });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const auth = await requireAuth(request, CAN_WRITE);
    if (!auth) {
      return NextResponse.json({ error: 'Insufficient permissions' }, { status: 403 });
    }
    const { companyId } = auth;
    const { id } = await params;
    const body = await request.json();

    const existing = await prisma.salaryStructure.findFirst({
      where: {
        id,
        companyId,
      },
    });
    if (!existing) return NextResponse.json({ error: 'Not found' }, { status: 404 });

    const updated = await prisma.salaryStructure.update({
      where: { id },
      data: {
        ...(body.name        !== undefined ? { name: body.name } : {}),
        ...(body.code        !== undefined ? { code: body.code } : {}),
        ...(body.description !== undefined ? { description: body.description } : {}),
        ...(body.components  !== undefined ? { components: JSON.stringify(body.components) } : {}),
        ...(body.effectiveFrom !== undefined ? { effectiveFrom: new Date(body.effectiveFrom) } : {}),
        ...(body.effectiveTill !== undefined ? { effectiveTill: body.effectiveTill ? new Date(body.effectiveTill) : null } : {}),
        ...(body.active      !== undefined ? { active: body.active } : {}),
      },
      include: { _count: { select: { employees: true } } },
    });

    return NextResponse.json({
      data: { ...updated, components: JSON.parse(updated.components), assignedCount: updated._count.employees },
    });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const auth = await requireAuth(request, CAN_WRITE);
    if (!auth) {
      return NextResponse.json({ error: 'Insufficient permissions' }, { status: 403 });
    }
    const { companyId } = auth;
    const { id } = await params;

    const s = await prisma.salaryStructure.findFirst({
      where: {
        id,
        companyId,
      },
      include: { _count: { select: { employees: true } } },
    });
    if (!s) return NextResponse.json({ error: 'Not found' }, { status: 404 });
    if (s._count.employees > 0) {
      return NextResponse.json({
        error: `Cannot delete — ${s._count.employees} employee(s) are assigned to this structure. Reassign them first.`,
      }, { status: 409 });
    }

    await prisma.salaryStructure.delete({ where: { id } });
    return NextResponse.json({ message: 'Deleted' });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
