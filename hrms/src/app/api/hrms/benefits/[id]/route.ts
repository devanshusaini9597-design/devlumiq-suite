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
    const { type: entityType } = body;

    if (entityType === 'enrollment') {
      const enrollment = await prisma.benefitEnrollment.update({
        where: { id, employee: { companyId } },
        data: {
          ...(body.status !== undefined && { status: body.status }),
          ...(body.expiresAt !== undefined && { expiresAt: body.expiresAt ? new Date(body.expiresAt) : null }),
          ...(body.notes !== undefined && { notes: body.notes }),
        },
        include: { plan: true },
      });
      return NextResponse.json({ data: enrollment });
    }

    const plan = await prisma.benefitPlan.update({
      where: { id, companyId },
      data: {
        ...(body.name !== undefined && { name: body.name }),
        ...(body.type !== undefined && { type: body.type }),
        ...(body.provider !== undefined && { provider: body.provider }),
        ...(body.description !== undefined && { description: body.description }),
        ...(body.coverageAmount !== undefined && { coverageAmount: body.coverageAmount ? parseFloat(body.coverageAmount) : null }),
        ...(body.premiumEmployee !== undefined && { premiumEmployee: body.premiumEmployee ? parseFloat(body.premiumEmployee) : null }),
        ...(body.premiumEmployer !== undefined && { premiumEmployer: body.premiumEmployer ? parseFloat(body.premiumEmployer) : null }),
        ...(body.isActive !== undefined && { isActive: body.isActive }),
      },
    });
    return NextResponse.json({ data: plan });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: 'Failed to update benefit' }, { status: 500 });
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

    await prisma.benefitPlan.delete({ where: { id, companyId } });
    return NextResponse.json({ success: true });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: 'Failed to delete benefit plan' }, { status: 500 });
  }
}
