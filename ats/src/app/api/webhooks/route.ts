import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { withOrgPermission } from '@/lib/with-permission';
import type { SessionUser } from '@/lib/auth';
import { assertSafeOutboundUrl } from '@/lib/safe-outbound-url';
import { randomBytes } from 'crypto';
import { webhookSigningMeta } from '@/lib/webhook-outbound';

function maskSecret(secret: string | null | undefined) {
  if (!secret) return '';
  if (secret.length <= 8) return '••••••••';
  return `${secret.slice(0, 4)}…${secret.slice(-4)}`;
}

function parseEvents(events: unknown): string[] {
  if (Array.isArray(events)) return events.map(String).filter(Boolean);
  if (typeof events === 'string' && events.trim()) return [events.trim()];
  return ['*'];
}

export const GET = withOrgPermission('MANAGE_INTEGRATIONS', async (req, _ctx, session: SessionUser) => {
  try {
    const { searchParams } = new URL(req.url);
    const q = searchParams.get('q')?.trim().toLowerCase() || '';
    const status = searchParams.get('status')?.trim().toUpperCase() || 'ALL';

    const webhooks = await prisma.webhook.findMany({
      where: {
        organizationId: session.organizationId!,
        ...(status === 'ACTIVE' ? { isActive: true } : {}),
        ...(status === 'INACTIVE' ? { isActive: false } : {}),
      },
      orderBy: { createdAt: 'desc' },
      include: {
        _count: { select: { eventsLog: true } },
      },
    });

    const mapped = webhooks
      .map((w) => ({
        id: w.id,
        name: w.name,
        url: w.url,
        events: parseEvents(w.events),
        isActive: w.isActive,
        secretMasked: maskSecret(w.secret),
        hasSecret: !!w.secret,
        retryCount: w.retryCount,
        timeout: w.timeout,
        deliveryCount: w._count.eventsLog,
        createdAt: w.createdAt.toISOString(),
        updatedAt: w.updatedAt.toISOString(),
      }))
      .filter((w) => {
        if (!q) return true;
        return (
          w.name.toLowerCase().includes(q) ||
          w.url.toLowerCase().includes(q) ||
          w.events.some((e) => e.toLowerCase().includes(q))
        );
      });

    return NextResponse.json({
      webhooks: mapped,
      total: mapped.length,
      active: mapped.filter((w) => w.isActive).length,
      ...webhookSigningMeta(),
    });
  } catch (error) {
    console.error('Error fetching webhooks:', error);
    return NextResponse.json({ error: 'Failed to fetch webhooks' }, { status: 500 });
  }
});

export const POST = withOrgPermission('MANAGE_INTEGRATIONS', async (request: NextRequest, _ctx, session: SessionUser) => {
  try {
    const body = await request.json();
    const name = String(body.name || '').trim();
    const url = String(body.url || '').trim();
    let secret = String(body.secret || '').trim();
    const events = parseEvents(body.events);

    if (!name) return NextResponse.json({ error: 'Name is required' }, { status: 400 });
    if (!url) return NextResponse.json({ error: 'URL is required' }, { status: 400 });
    const safe = await assertSafeOutboundUrl(url);
    if (!safe.ok) {
      return NextResponse.json({ error: `Unsafe webhook URL: ${safe.error}` }, { status: 400 });
    }
    if (!secret) secret = randomBytes(24).toString('hex');
    if (events.length === 0) {
      return NextResponse.json({ error: 'Select at least one event' }, { status: 400 });
    }

    const webhook = await prisma.webhook.create({
      data: {
        name,
        url: safe.url.toString(),
        secret,
        events,
        headers: body.headers ?? undefined,
        retryCount: Number(body.retryCount) > 0 ? Number(body.retryCount) : 3,
        timeout: Number(body.timeout) > 0 ? Number(body.timeout) : 30,
        organizationId: session.organizationId!,
        isActive: body.isActive !== false,
      },
    });

    return NextResponse.json(
      {
        webhook: {
          id: webhook.id,
          name: webhook.name,
          url: webhook.url,
          events: parseEvents(webhook.events),
          isActive: webhook.isActive,
          secretMasked: maskSecret(webhook.secret),
          hasSecret: true,
          secretOnce: secret,
          retryCount: webhook.retryCount,
          timeout: webhook.timeout,
          deliveryCount: 0,
          createdAt: webhook.createdAt.toISOString(),
          updatedAt: webhook.updatedAt.toISOString(),
        },
      },
      { status: 201 },
    );
  } catch (error) {
    console.error('Error creating webhook:', error);
    return NextResponse.json({ error: 'Failed to create webhook' }, { status: 500 });
  }
});

export const PATCH = withOrgPermission('MANAGE_INTEGRATIONS', async (request: NextRequest, _ctx, session: SessionUser) => {
  try {
    const body = await request.json();
    const id = String(body.id || '').trim();
    if (!id) return NextResponse.json({ error: 'Webhook ID required' }, { status: 400 });

    const existing = await prisma.webhook.findFirst({
      where: { id, organizationId: session.organizationId! },
    });
    if (!existing) return NextResponse.json({ error: 'Webhook not found' }, { status: 404 });

    const data: Record<string, unknown> = {};
    if (body.name !== undefined) {
      const name = String(body.name).trim();
      if (!name) return NextResponse.json({ error: 'Name cannot be empty' }, { status: 400 });
      data.name = name;
    }
    if (body.url !== undefined) {
      const safe = await assertSafeOutboundUrl(String(body.url));
      if (!safe.ok) {
        return NextResponse.json({ error: `Unsafe webhook URL: ${safe.error}` }, { status: 400 });
      }
      data.url = safe.url.toString();
    }
    if (body.secret !== undefined && String(body.secret).trim()) {
      data.secret = String(body.secret).trim();
    }
    if (body.events !== undefined) {
      const events = parseEvents(body.events);
      if (events.length === 0) {
        return NextResponse.json({ error: 'Select at least one event' }, { status: 400 });
      }
      data.events = events;
    }
    if (body.isActive !== undefined) data.isActive = Boolean(body.isActive);
    if (body.retryCount !== undefined) data.retryCount = Math.max(0, Number(body.retryCount) || 0);
    if (body.timeout !== undefined) data.timeout = Math.max(5, Number(body.timeout) || 30);

    const updated = await prisma.webhook.update({
      where: { id },
      data,
      include: { _count: { select: { eventsLog: true } } },
    });

    return NextResponse.json({
      webhook: {
        id: updated.id,
        name: updated.name,
        url: updated.url,
        events: parseEvents(updated.events),
        isActive: updated.isActive,
        secretMasked: maskSecret(updated.secret),
        hasSecret: !!updated.secret,
        retryCount: updated.retryCount,
        timeout: updated.timeout,
        deliveryCount: updated._count.eventsLog,
        createdAt: updated.createdAt.toISOString(),
        updatedAt: updated.updatedAt.toISOString(),
      },
    });
  } catch (error) {
    console.error('Error updating webhook:', error);
    return NextResponse.json({ error: 'Failed to update webhook' }, { status: 500 });
  }
});

export const DELETE = withOrgPermission('MANAGE_INTEGRATIONS', async (request: NextRequest, _ctx, session: SessionUser) => {
  try {
    const { searchParams } = new URL(request.url);
    const body = await request.json().catch(() => ({}));
    const id = searchParams.get('id') || String(body.id || '').trim();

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
