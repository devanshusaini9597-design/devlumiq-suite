import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAuth } from '@/lib/server-auth';

/** GET /api/hrms/notifications — returns last 50 notifications for the logged-in employee */
export async function GET(request: Request) {
  try {
    const auth = await requireAuth(request);
    if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { companyId, authUser } = auth;

    // Resolve Employee.id from AuthUser.id
    const employee = await prisma.employee.findFirst({
      where: { userId: authUser.id, companyId },
      select: { id: true },
    });
    if (!employee) return NextResponse.json({ data: [], unread: 0 });

    const notifications = await prisma.notification.findMany({
      where: { companyId, recipientId: employee.id },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });

    const unread = notifications.filter(n => !n.isRead).length;
    return NextResponse.json({ data: notifications, unread });
  } catch (e) {
    return NextResponse.json({ error: 'Internal error' }, { status: 500 });
  }
}
