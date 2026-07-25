import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession } from '@/lib/auth';

/**
 * SIEM-friendly audit log export (JSON / NDJSON).
 * Enterprise buyers pipe this into Splunk / Datadog.
 *
 * GET /api/admin/audit-export?format=ndjson&since=ISO
 */
export async function GET(request: NextRequest) {
  const session = await getSession();
  if (!session?.organizationId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  if (!['ADMIN', 'SUPER_ADMIN', 'OWNER'].includes(session.role)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const format = (searchParams.get('format') || 'json').toLowerCase();
  const since = searchParams.get('since');
  const take = Math.min(Number(searchParams.get('limit') || 1000), 5000);

  const logs = await prisma.userActivityLog.findMany({
    where: {
      user: { organizationId: session.organizationId },
      ...(since ? { createdAt: { gte: new Date(since) } } : {}),
    },
    orderBy: { createdAt: 'desc' },
    take,
    include: { user: { select: { email: true, id: true } } },
  });

  const events = logs.map((l) => ({
    timestamp: l.createdAt.toISOString(),
    org_id: session.organizationId,
    actor_id: l.userId,
    actor_email: l.user.email,
    action: l.action,
    entity_type: l.entityType,
    entity_id: l.entityId,
    ip: l.ipAddress,
    user_agent: l.userAgent,
    metadata: l.metadata,
  }));

  if (format === 'ndjson') {
    const body = events.map((e) => JSON.stringify(e)).join('\n') + (events.length ? '\n' : '');
    return new NextResponse(body, {
      headers: {
        'Content-Type': 'application/x-ndjson',
        'Content-Disposition': 'attachment; filename="audit-export.ndjson"',
      },
    });
  }

  return NextResponse.json({
    exportedAt: new Date().toISOString(),
    organizationId: session.organizationId,
    count: events.length,
    events,
  });
}
