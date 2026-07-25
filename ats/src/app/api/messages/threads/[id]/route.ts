import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { withOrg } from '@/lib/with-permission';
import type { SessionUser } from '@/lib/auth';

export const GET = withOrg(async (
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
  session: SessionUser,
) => {
  try {
    const { id } = await params;
    const thread = await prisma.messageThread.findUnique({
      where: { id },
      include: {
        messages: {
          where: { isDeleted: false },
          orderBy: { sentAt: 'asc' },
        },
        _count: {
          select: {
            messages: {
              where: {
                isDeleted: false,
                isRead: false,
                direction: 'INBOUND',
              },
            },
          },
        },
      },
    });

    if (!thread || thread.organizationId !== session.organizationId) {
      return NextResponse.json({ error: 'Thread not found' }, { status: 404 });
    }

    const unreadMessageIds = thread.messages
      .filter(m => !m.isRead && m.direction === 'INBOUND')
      .map(m => m.id);

    if (unreadMessageIds.length > 0) {
      await prisma.message.updateMany({
        where: { id: { in: unreadMessageIds }, threadId: thread.id },
        data: { isRead: true, readAt: new Date() },
      });
    }

    return NextResponse.json({
      id: thread.id,
      candidateId: thread.candidateId ?? null,
      subject: thread.subject,
      createdAt: thread.createdAt.toISOString(),
      lastMessageAt: thread.lastMessageAt.toISOString(),
      unreadCount: thread._count.messages,
      messages: thread.messages.map((m) => ({
        id: m.id,
        fromName: m.fromName,
        fromEmail: m.fromEmail,
        fromUserId: m.fromUserId,
        toEmail: m.toEmail,
        toPhone: m.toPhone,
        fromPhone: m.fromPhone,
        channel: m.channel,
        body: m.body,
        bodyHtml: m.bodyHtml,
        direction: m.direction,
        status: m.status,
        isRead: m.isRead,
        readAt: m.readAt?.toISOString(),
        attachments: m.attachments,
        sentAt: m.sentAt.toISOString(),
        createdAt: m.createdAt.toISOString(),
      })),
    });
  } catch (e) {
    console.error('GET /api/messages/threads/[id]', e);
    return NextResponse.json({ error: 'Failed to load thread' }, { status: 500 });
  }
});

export const DELETE = withOrg(async (
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
  session: SessionUser,
) => {
  try {
    const { id } = await params;

    const thread = await prisma.messageThread.findFirst({
      where: { id, organizationId: session.organizationId! },
    });

    if (!thread) {
      return NextResponse.json({ error: 'Thread not found' }, { status: 404 });
    }

    await prisma.messageThread.delete({ where: { id: thread.id } });

    return NextResponse.json({ success: true, message: 'Thread deleted' });
  } catch (e) {
    console.error('DELETE /api/messages/threads/[id]', e);
    return NextResponse.json({ error: 'Failed to delete thread' }, { status: 500 });
  }
});
