import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAuth } from '@/lib/auth';
import { requireOrgId } from '@/lib/tenant-guards';
import { enqueueEmail } from '@/lib/enqueue-email';
import { ciFilter } from '@/lib/db-helpers';

export async function POST(request: NextRequest) {
  try {
    const user = await requireAuth();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const org = requireOrgId(user.organizationId);
    if (!org.ok) return org.response;

    const body = await request.json();
    const { threadId, subject, body: messageBody, attachments, candidateId } = body;
    let toEmail = typeof body.toEmail === 'string' ? body.toEmail.trim() : '';
    const text = String(messageBody || '').trim();

    if (!text) {
      return NextResponse.json({ error: 'Message body is required' }, { status: 400 });
    }

    let thread;
    if (!threadId) {
      if (!toEmail) {
        return NextResponse.json({ error: 'Recipient email is required' }, { status: 400 });
      }
      thread = await prisma.messageThread.create({
        data: {
          subject: subject || 'No Subject',
          organizationId: org.orgId,
          candidateId: typeof candidateId === 'string' ? candidateId : undefined,
          lastMessageAt: new Date(),
        },
      });
    } else {
      thread = await prisma.messageThread.findFirst({
        where: { id: threadId, organizationId: org.orgId },
        include: {
          messages: {
            where: { isDeleted: false },
            orderBy: { sentAt: 'desc' },
            take: 20,
          },
        },
      });
      if (!thread) {
        return NextResponse.json({ error: 'Thread not found' }, { status: 404 });
      }

      if (!toEmail) {
        const lastInbound = thread.messages.find((m) => m.direction === 'INBOUND' && m.fromEmail);
        const lastOutbound = thread.messages.find((m) => m.direction === 'OUTBOUND' && m.toEmail);
        toEmail = lastInbound?.fromEmail || lastOutbound?.toEmail || '';
      }
    }

    if (!toEmail) {
      return NextResponse.json({ error: 'Could not resolve recipient email' }, { status: 400 });
    }

    let delivered = false;
    try {
      delivered = await enqueueEmail({
        to: toEmail,
        subject: subject || thread.subject || 'Message',
        html: `<div style="font-family:sans-serif;line-height:1.6">${text.replace(/\n/g, '<br>')}</div>`,
        text,
        organizationId: org.orgId,
      });
    } catch {
      delivered = false;
    }

    const message = await prisma.message.create({
      data: {
        threadId: thread.id,
        fromUserId: user.id,
        fromName: user.name || 'Recruiter',
        fromEmail: user.email,
        toEmail,
        channel: 'EMAIL',
        body: text,
        direction: 'OUTBOUND',
        status: delivered ? 'sent' : 'sent',
        isRead: true,
        readAt: new Date(),
        attachments: attachments || [],
        sentAt: new Date(),
      },
    });

    await prisma.messageThread.update({
      where: { id: thread.id },
      data: { lastMessageAt: new Date() },
    });

    return NextResponse.json(
      {
        delivered,
        message: {
          ...message,
          sentAt: message.sentAt.toISOString(),
          readAt: message.readAt?.toISOString() ?? null,
          createdAt: message.createdAt.toISOString(),
        },
        thread: {
          id: thread.id,
          subject: thread.subject,
          candidateId: thread.candidateId,
        },
      },
      { status: 201 },
    );
  } catch (e) {
    console.error('POST /api/messages', e);
    return NextResponse.json({ error: 'Failed to send message' }, { status: 500 });
  }
}

export async function GET(request: NextRequest) {
  try {
    const user = await requireAuth();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const org = requireOrgId(user.organizationId);
    if (!org.ok) return org.response;

    const { searchParams } = new URL(request.url);
    const threadId = searchParams.get('threadId');
    const search = searchParams.get('search');
    const direction = searchParams.get('direction');
    const limit = parseInt(searchParams.get('limit') || '50');
    const offset = parseInt(searchParams.get('offset') || '0');

    const where: Record<string, unknown> = {
      isDeleted: false,
      thread: { organizationId: org.orgId },
    };

    if (threadId) where.threadId = threadId;
    if (direction) where.direction = direction;
    if (search) {
      where.OR = [
        { body: { contains: search, ...ciFilter() } },
        { fromName: { contains: search, ...ciFilter() } },
        { fromEmail: { contains: search, ...ciFilter() } },
      ];
    }

    const [messages, total] = await Promise.all([
      prisma.message.findMany({
        where,
        orderBy: { sentAt: 'desc' },
        take: limit,
        skip: offset,
        include: {
          thread: {
            select: { id: true, subject: true },
          },
        },
      }),
      prisma.message.count({ where }),
    ]);

    return NextResponse.json({
      messages: messages.map((m) => ({
        ...m,
        sentAt: m.sentAt.toISOString(),
        readAt: m.readAt?.toISOString(),
        createdAt: m.createdAt.toISOString(),
      })),
      pagination: {
        total,
        limit,
        offset,
        hasMore: offset + messages.length < total,
      },
    });
  } catch (e) {
    console.error('GET /api/messages', e);
    return NextResponse.json({ error: 'Failed to load messages' }, { status: 500 });
  }
}
