import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAuth } from '@/lib/server-auth';
import { notifyMany } from '@/lib/hrms-notify';

/**
 * POST /api/hrms/leave/bulk
 * Body: { ids: string[], action: 'APPROVED' | 'REJECTED', approverComments?: string }
 * Only SUPER_ADMIN, HR_ADMIN, HR_MANAGER, MANAGER can bulk-approve.
 */
export async function POST(request: Request) {
  try {
    const auth = await requireAuth(request, ['SUPER_ADMIN', 'HR_ADMIN', 'HR_MANAGER', 'MANAGER']);
    if (!auth) return NextResponse.json({ error: 'Insufficient permissions' }, { status: 403 });
    const { companyId, authUser } = auth;

    const body = await request.json();
    const { ids, action, approverComments } = body as {
      ids: string[];
      action: 'APPROVED' | 'REJECTED';
      approverComments?: string;
    };

    if (!Array.isArray(ids) || ids.length === 0) {
      return NextResponse.json({ error: 'ids must be a non-empty array' }, { status: 400 });
    }
    if (action !== 'APPROVED' && action !== 'REJECTED') {
      return NextResponse.json({ error: 'action must be APPROVED or REJECTED' }, { status: 400 });
    }
    if (action === 'REJECTED' && !approverComments?.trim()) {
      return NextResponse.json({ error: 'approverComments required for rejection' }, { status: 400 });
    }

    const approver = await prisma.employee.findFirst({
      where: { userId: authUser.id, companyId },
      select: { id: true },
    });

    // Fetch affected leave requests (for employee IDs + type names)
    const affected = await prisma.leaveRequest.findMany({
      where: { id: { in: ids }, employee: { companyId }, status: 'PENDING' },
      select: { employeeId: true, days: true, leaveType: { select: { name: true } } },
    });

    const result = await prisma.leaveRequest.updateMany({
      where: {
        id: { in: ids },
        employee: { companyId },
        status: 'PENDING',
      },
      data: {
        status: action,
        approverComments: approverComments?.trim() ?? null,
        level1ApproverId: approver?.id ?? null,
      },
    });

    // Fire in-app notifications for each affected employee (fire-and-forget)
    notifyMany(affected.map(r => ({
      companyId,
      recipientId: r.employeeId,
      type: action === 'APPROVED' ? 'success' : 'warning',
      title: action === 'APPROVED' ? 'Leave approved' : 'Leave rejected',
      message: `Your ${r.leaveType.name} request (${r.days} day(s)) was ${action.toLowerCase()}.`,
      href: '/hrms/leave/my',
    }))).catch(() => {});

    return NextResponse.json({
      success: true,
      updated: result.count,
      action,
    });
  } catch (err) {
    console.error('[leave/bulk POST]', err);
    return NextResponse.json({ error: 'Bulk action failed' }, { status: 500 });
  }
}
