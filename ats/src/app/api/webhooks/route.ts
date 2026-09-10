import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { withOrgPermission } from '@/lib/with-permission';
import type { SessionUser } from '@/lib/auth';
import { assertSafeOutboundUrl } from '@/lib/safe-outbound-url';

export const GET = withOrgPermission('MANAGE_INTEGRATIONS', async (_req, _ctx, session: SessionUser) => {
  try {
    const webhooks = await prisma.webhook.findMany({
      where: { organizationId: session.organizationId! },
      orderBy: { createdAt: 'desc' },
      include: {
        _count: {
          select: { eventsLog: true },
        },
      },
    });

    return NextResponse.json(webhooks);
  } catch (error) {
    console.error('Error fetching webhooks:', error);
    return NextResponse.json({ error: 'Failed to fetch webhooks' }, { status: 500 });
  }
});

export const POST = withOrgPermission('MANAGE_INTEGRATIONS', async (request: NextRequest, _ctx, session: SessionUser) => {
  try {
    const { name, url, secret, events, headers, retryCount, timeout } = await request.json();

    if (!url || typeof url !== 'string') {
      return NextResponse.json({ error: 'url is required' }, { status: 400 });
    }
    const safe = await assertSafeOutboundUrl(url);
    if (!safe.ok) {
      return NextResponse.json({ error: `Unsafe webhook URL: ${safe.error}` }, { status: 400 });
    }

    const webhook = await prisma.webhook.create({
      data: {
        name,
        url: safe.url.toString(),
        secret,
        events,
        headers,
        retryCount: retryCount || 3,
        timeout: timeout || 30,
        organizationId: session.organizationId!,
      },
    });

    return NextResponse.json(webhook);
  } catch (error) {
    console.error('Error creating webhook:', error);
    return NextResponse.json({ error: 'Failed to create webhook' }, { status: 500 });
  }
});

export const DELETE = withOrgPermission('MANAGE_INTEGRATIONS', async (request: NextRequest, _ctx, session: SessionUser) => {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json({ error: 'Webhook ID required' }, { status: 400 });
    }

    const result = await prisma.webhook.deleteMany({
      where: { id, organizationId: session.organizationId! },
    });

    if (result.count === 0) {
      return NextResponse.json({ error: 'Webhook not found' }, { status: 404 });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error deleting webhook:', error);
    return NextResponse.json({ error: 'Failed to delete webhook' }, { status: 500 });
  }
});
