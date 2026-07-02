import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAuth } from '@/lib/server-auth';
import { sendEmail, generateExpenseStatusEmail } from '@/lib/email';
import { createNotification } from '@/lib/hrms-notify';

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  try {
    const auth = await requireAuth(request);
    if (!auth) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const { companyId } = auth;

    const body = await request.json();
    const { action, ...fields } = body;

    let data: Record<string, unknown> = {};

    if (action === 'submit') {
      data = { status: 'SUBMITTED', submittedAt: new Date() };
    } else if (action === 'approve') {
      data = { status: 'APPROVED', approvedAt: new Date(), approvedBy: fields.approvedBy };
    } else if (action === 'reject') {
      data = { status: 'REJECTED', rejectedBy: fields.rejectedBy, rejectionReason: fields.rejectionReason };
    } else if (action === 'pay') {
      data = { status: 'PAID', paidAt: new Date() };
    } else {
      if (fields.title !== undefined) data.title = fields.title;
      if (fields.description !== undefined) data.description = fields.description;
      if (fields.category !== undefined) data.category = fields.category;
      if (fields.amount !== undefined) data.amount = parseFloat(fields.amount);
      if (fields.receiptUrl !== undefined) data.receiptUrl = fields.receiptUrl;
      if (fields.expenseDate !== undefined) data.expenseDate = new Date(fields.expenseDate);
      if (fields.notes !== undefined) data.notes = fields.notes;
    }

    const claim = await prisma.expenseClaim.update({
      where: { id, employee: { companyId } },
      data,
      include: { employee: { select: { id: true, firstName: true, lastName: true, email: true } } },
    });

    if ((action === 'approve' || action === 'reject') && claim.employee?.email) {
      const status = action === 'approve' ? 'APPROVED' : 'REJECTED';
      const emailPayload = generateExpenseStatusEmail(
        `${claim.employee.firstName} ${claim.employee.lastName}`,
        claim.title,
        Number(claim.amount),
        claim.currency ?? 'USD',
        status,
        claim.rejectionReason ?? null,
      );
      sendEmail({ to: claim.employee.email, subject: emailPayload.subject, html: emailPayload.html, text: emailPayload.text }).catch(() => {});
      createNotification({
        companyId,
        recipientId: claim.employee.id,
        type: action === 'approve' ? 'success' : 'warning',
        title: action === 'approve' ? 'Expense approved' : 'Expense rejected',
        message: `Your expense "${claim.title}" (${claim.currency ?? ''} ${Number(claim.amount).toFixed(2)}) was ${action === 'approve' ? 'approved' : 'rejected'}.`,
        href: '/hrms/expenses',
      }).catch(() => {});
    }

    return NextResponse.json({ data: claim });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: 'Failed to update expense claim' }, { status: 500 });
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

    await prisma.expenseClaim.delete({ where: { id, employee: { companyId } } });
    return NextResponse.json({ success: true });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: 'Failed to delete expense claim' }, { status: 500 });
  }
}
