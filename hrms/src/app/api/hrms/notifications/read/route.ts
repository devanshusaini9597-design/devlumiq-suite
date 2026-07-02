import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAuth } from '@/lib/server-auth';

/**
 * PATCH /api/hrms/notifications/read
 * Body: { ids?: string[] }  — if omitted, marks ALL as read for this employee.
 */
export async function PATCH(request: Request) {
  try {
    const auth = await requireAuth(request);
    if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { companyId, authUser } = auth;

    const employee = await prisma.employee.findFirst({
      where: { userId: authUser.id, companyId },
      select: { id: true },
    });
    if (!employee) return NextResponse.json({ updated: 0 });

    const body = await request.json().catch(() => ({}));
    const ids: string[] | undefined = body?.ids;

    const where = ids?.length
      ? { companyId, recipientId: employee.id, id: { in: ids } }
      : { companyId, recipientId: employee.id, isRead: false };

    const { count } = await prisma.notification.updateMany({
      where,
      data: { isRead: true },
    });

    return NextResponse.json({ updated: count });
  } catch {
    return NextResponse.json({ error: 'Internal error' }, { status: 500 });
  }
}
