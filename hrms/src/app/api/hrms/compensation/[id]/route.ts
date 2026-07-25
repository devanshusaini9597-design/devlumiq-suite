import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAuth } from '@/lib/server-auth';
import { enforcePlanFeature } from '@/lib/plan-gate';
import { recordUsage } from '@/lib/usage-meter';
import { assertCompensationReviewInCompany } from '@/lib/tenant-guards';

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  try {
    const auth = await requireAuth(request, ['SUPER_ADMIN', 'HR_ADMIN', 'HR_MANAGER']);
    if (!auth) {
      return NextResponse.json({ error: 'Insufficient permissions' }, { status: 403 });
    }
    const { companyId } = auth;

    const blocked = await enforcePlanFeature(companyId, 'compensation');
    if (blocked) return blocked;
    void recordUsage(companyId, 'api_calls');

    const tenant = await assertCompensationReviewInCompany(id, companyId);
    if (!tenant.ok) return tenant.response;

    const body = await request.json();
    const data: Record<string, unknown> = {};

    if (body.proposedSalary !== undefined) data.proposedSalary = body.proposedSalary ? parseFloat(body.proposedSalary) : null;
    if (body.incrementPct !== undefined) data.incrementPct = body.incrementPct ? parseFloat(body.incrementPct) : null;
    if (body.bonus !== undefined) data.bonus = body.bonus ? parseFloat(body.bonus) : null;
    if (body.bonusType !== undefined) data.bonusType = body.bonusType;
    if (body.bonusReason !== undefined) data.bonusReason = body.bonusReason;
    if (body.notes !== undefined) data.notes = body.notes;
    if (body.status !== undefined) {
      data.status = body.status;
      if (body.status === 'APPROVED') { data.approvedAt = new Date(); data.reviewedBy = body.reviewedBy || null; }
    }
    if (body.reviewedBy !== undefined) data.reviewedBy = body.reviewedBy;

    const review = await prisma.compensationReview.update({ where: { id, employee: { companyId } }, data });
    return NextResponse.json({ data: review });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: 'Failed to update compensation review' }, { status: 500 });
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

    const blocked = await enforcePlanFeature(companyId, 'compensation');
    if (blocked) return blocked;
    void recordUsage(companyId, 'api_calls');

    const tenant = await assertCompensationReviewInCompany(id, companyId);
    if (!tenant.ok) return tenant.response;

    await prisma.compensationReview.delete({ where: { id, employee: { companyId } } });
    return NextResponse.json({ success: true });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: 'Failed to delete compensation review' }, { status: 500 });
  }
}
