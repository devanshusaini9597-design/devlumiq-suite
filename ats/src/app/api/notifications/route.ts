import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { withAuth } from '@/lib/with-permission';
import type { SessionUser } from '@/lib/auth';

/** GET /api/notifications — latest 20 notifications for the current user only */
export const GET = withAuth(async (_req: NextRequest, _ctx, session: SessionUser) => {
  try {
    const userId = session.id;

    const notifications = await prisma.notification.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: 20,
    });
    const unreadCount = await prisma.notification.count({
      where: { userId, isRead: false },
    });
    return NextResponse.json({ notifications, unreadCount });
  } catch (e) {
    console.error('GET /api/notifications', e);
    return NextResponse.json({ notifications: [], unreadCount: 0 });
  }
});

/** PATCH /api/notifications — mark own notifications as read */
export const PATCH = withAuth(async (request: NextRequest, _ctx, session: SessionUser) => {
  try {
    const userId = session.id;
    const body = await request.json().catch(() => ({}));
    const id = (body as { id?: string })?.id;

    if (id) {
      const result = await prisma.notification.updateMany({
        where: { id, userId },
        data: { isRead: true },
      });
      if (result.count === 0) {
        return NextResponse.json({ error: 'Notification not found' }, { status: 404 });
      }
    } else {
      await prisma.notification.updateMany({
        where: { userId, isRead: false },
        data: { isRead: true },
      });
    }

    return NextResponse.json({ success: true });
  } catch (e) {
    console.error('PATCH /api/notifications', e);
    return NextResponse.json({ error: 'Failed to update notifications' }, { status: 500 });
  }
});
