import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { withOrg } from '@/lib/with-permission';
import type { SessionUser } from '@/lib/auth';

export const POST = withOrg(async (request: NextRequest, _ctx, session: SessionUser) => {
  try {
    const orgId = session.organizationId!;
    const body = await request.json();
    const { messageIds, threadId, markAll = false } = body;

    const threadScope = { thread: { organizationId: orgId } };
    let where: Record<string, unknown> = { ...threadScope };

    if (markAll) {
      where = {
        ...threadScope,
        isRead: false,
        direction: 'INBOUND',
        isDeleted: false,
      };
    } else if (messageIds && messageIds.length > 0) {
      where = {
        ...threadScope,
        id: { in: messageIds },
        isRead: false,
      };
    } else if (threadId) {
      const thread = await prisma.messageThread.findFirst({
        where: { id: threadId, organizationId: orgId },
      });
      if (!thread) {
        return NextResponse.json({ error: 'Thread not found' }, { status: 404 });
      }
      where = {
        ...threadScope,
        threadId,
        isRead: false,
        direction: 'INBOUND',
      };
    } else {
      return NextResponse.json({ error: 'No messages specified' }, { status: 400 });
    }

    const result = await prisma.message.updateMany({
      where,
      data: {
        isRead: true,
        readAt: new Date(),
      },
    });

    return NextResponse.json({
      success: true,
      markedAsRead: result.count,
    });
  } catch (e) {
    console.error('POST /api/messages/read', e);
    return NextResponse.json({ error: 'Failed to mark as read' }, { status: 500 });
  }
});
