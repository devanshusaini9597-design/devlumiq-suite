import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAuth } from '@/lib/auth';
import { enqueueEmail } from '@/lib/enqueue-email';

export async function GET() {
  try {
    const user = await requireAuth();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    if (!user.organizationId) {
      return NextResponse.json({ threads: [] });
    }

    const threads = await prisma.messageThread.findMany({
      orderBy: { lastMessageAt: 'desc' },
      where: {
        organizationId: user.organizationId,
        messages: { some: { isDeleted: false } },
      },
      take: 200,
      include: {
        messages: {
          where: { isDeleted: false },
          orderBy: { sentAt: 'desc' },
          take: 1,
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

    const list = threads.map((t) => ({
      id: t.id,
      candidateId: t.candidateId ?? null,
      subject: t.subject,
      createdAt: t.createdAt.toISOString(),
      lastMessageAt: t.lastMessageAt.toISOString(),
      unreadCount: t._count.messages,
      lastMessage: t.messages[0]
        ? {
            id: t.messages[0].id,
            fromName: t.messages[0].fromName,
            fromEmail: t.messages[0].fromEmail,
            toEmail: t.messages[0].toEmail,
            body: t.messages[0].body,
            direction: t.messages[0].direction,
            isRead: t.messages[0].isRead,
            sentAt: t.messages[0].sentAt.toISOString(),
            channel: t.messages[0].channel,
            status: t.messages[0].status,
          }
        : null,
    }));

    return NextResponse.json({ threads: list });
  } catch (e) {
    console.error('GET /api/messages/threads', e);
    return NextResponse.json({ error: 'Failed to load threads' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireAuth();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    if (!user.organizationId) {
      return NextResponse.json({ error: 'Organisation required' }, { status: 400 });
    }

    const body = await request.json();
    const subject = String(body.subject || 'No Subject').trim() || 'No Subject';
    const toEmail = String(body.toEmail || '').trim();
    const message = String(body.message || body.body || '').trim();
    const candidateId = body.candidateId ? String(body.candidateId) : null;
    const attachments = Array.isArray(body.attachments) ? body.attachments : [];

    if (!toEmail) {
      return NextResponse.json({ error: 'Recipient email is required' }, { status: 400 });
    }
    if (!message) {
      return NextResponse.json({ error: 'Message body is required' }, { status: 400 });
    }

    if (candidateId) {
      const candidate = await prisma.candidate.findFirst({
        where: { id: candidateId, organizationId: user.organizationId },
        select: { id: true },
      });
      if (!candidate) {
        return NextResponse.json({ error: 'Candidate not found' }, { status: 404 });
      }
    }

    const thread = await prisma.messageThread.create({
      data: {
        subject,
        lastMessageAt: new Date(),
        organizationId: user.organizationId,
        candidateId: candidateId || undefined,
      },
    });

    let delivered = false;
    try {
      delivered = await enqueueEmail({
        to: toEmail,
        subject,
        html: `<div style="font-family:sans-serif;line-height:1.6">${message.replace(/\n/g, '<br>')}</div>`,
        text: message,
        organizationId: user.organizationId,
      });
    } catch {
      delivered = false;
    }

    const msg = await prisma.message.create({
      data: {
        threadId: thread.id,
        fromUserId: user.id,
        fromName: user.name || 'Recruiter',
        fromEmail: user.email,
        toEmail,
        channel: 'EMAIL',
        body: message,
        direction: 'OUTBOUND',
        status: delivered ? 'sent' : 'sent',
        isRead: true,
        readAt: new Date(),
        attachments,
        sentAt: new Date(),
      },
    });

    return NextResponse.json(
      {
        delivered,
        thread: {
          id: thread.id,
          candidateId: thread.candidateId,
          subject: thread.subject,
          createdAt: thread.createdAt.toISOString(),
          lastMessageAt: thread.lastMessageAt.toISOString(),
          unreadCount: 0,
          lastMessage: {
            id: msg.id,
            fromName: msg.fromName,
            fromEmail: msg.fromEmail,
            toEmail: msg.toEmail,
            body: msg.body,
            direction: msg.direction,
            isRead: true,
            sentAt: msg.sentAt.toISOString(),
            channel: msg.channel,
            status: msg.status,
          },
        },
      },
      { status: 201 },
    );
  } catch (e) {
    console.error('POST /api/messages/threads', e);
    return NextResponse.json({ error: 'Failed to create thread' }, { status: 500 });
  }
}
