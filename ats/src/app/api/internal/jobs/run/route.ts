import { NextRequest, NextResponse } from 'next/server';
import {
  processJob,
  registerJobHandler,
  drainRedisJobs,
  type JobPayload,
} from '@/lib/job-queue';
import { logger } from '@/lib/logger';

let handlersRegistered = false;

function ensureHandlers(): void {
  if (handlersRegistered) return;
  handlersRegistered = true;

  registerJobHandler('email.send', async (data) => {
    const organizationId = data.organizationId ? String(data.organizationId) : null;
    try {
      const { resolveSmtpConfig } = await import('@/lib/org-credentials');
      const smtp = await resolveSmtpConfig(organizationId);
      if (!smtp) {
        logger.info('job.email.send.skipped', {
          reason: 'no_smtp',
          to: data.to,
          subject: data.subject,
        });
        return;
      }
      const { sendEmail } = await import('@/lib/email');
      await sendEmail({
        to: String(data.to || ''),
        subject: String(data.subject || '(no subject)'),
        html: String(data.html || data.body || ''),
        text: data.text ? String(data.text) : undefined,
        organizationId,
      });
    } catch (e) {
      logger.error('job.email.send.failed', {
        error: e instanceof Error ? e.message : String(e),
      });
      throw e;
    }
  });

  registerJobHandler('notification.slack', async (data) => {
    const { notifySlack } = await import('@/lib/integrations/notify');
    await notifySlack(String(data.organizationId || ''), String(data.text || ''), {
      channel: data.channel ? String(data.channel) : undefined,
    });
  });

  registerJobHandler('notification.teams', async (data) => {
    const { notifyTeams } = await import('@/lib/integrations/notify');
    await notifyTeams(String(data.organizationId || ''), String(data.text || ''), {
      title: data.title ? String(data.title) : undefined,
    });
  });

  registerJobHandler('calendar.sync', async (data) => {
    const { syncCalendarEvent } = await import('@/lib/integrations/calendar-sync');
    await syncCalendarEvent(String(data.organizationId || ''), {
      title: String(data.title || 'Interview'),
      description: data.description ? String(data.description) : undefined,
      start: String(data.start || new Date().toISOString()),
      end: data.end ? String(data.end) : undefined,
      location: data.location ? String(data.location) : undefined,
      attendees: Array.isArray(data.attendees) ? data.attendees.map(String) : undefined,
    });
  });

  registerJobHandler('webhook.deliver', async (data) => {
    const url = String(data.url || '');
    if (!url) return;
    const { assertSafeOutboundUrl } = await import('@/lib/safe-outbound-url');
    const safe = await assertSafeOutboundUrl(url);
    if (!safe.ok) {
      throw new Error(`webhook.deliver blocked unsafe URL: ${safe.error}`);
    }
    const payload = data.payload || {};
    const body = JSON.stringify(payload);
    const secret = data.secret ? String(data.secret) : '';
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      'User-Agent': 'DevLumiq-ATS-Webhooks/1.0',
    };
    if (secret) {
      headers['X-Webhook-Secret'] = secret;
      const { createHmac } = await import('crypto');
      const sig = createHmac('sha256', secret).update(body).digest('hex');
      headers['X-DevLumiq-Signature'] = `sha256=${sig}`;
    }
    const { fetchSafeOutbound } = await import('@/lib/safe-outbound-url');
    const res = await fetchSafeOutbound(safe.url.toString(), {
      method: 'POST',
      headers,
      body,
    });
    if (!res.ok) {
      throw new Error(`webhook.deliver failed: HTTP ${res.status}`);
    }
  });

  registerJobHandler('resume.parse', async (data) => {
    const candidateId = String(data.candidateId || '');
    const organizationId = String(data.organizationId || '');
    let rawText = data.rawText ? String(data.rawText) : '';

    if (!rawText && data.fileUrl) {
      const { fetchSafeOutbound } = await import('@/lib/safe-outbound-url');
      const res = await fetchSafeOutbound(String(data.fileUrl));
      if (!res.ok) throw new Error(`Failed to fetch resume file: HTTP ${res.status}`);
      rawText = await res.text();
    }

    if (!candidateId || !organizationId || !rawText) {
      throw new Error('resume.parse requires candidateId, organizationId, and rawText (or fileUrl)');
    }

    const { parseAndPersistResume } = await import('@/lib/resume-parse');
    await parseAndPersistResume({
      candidateId,
      organizationId,
      rawText,
      fileName: data.fileName ? String(data.fileName) : undefined,
      fileUrl: data.fileUrl ? String(data.fileUrl) : undefined,
    });

    logger.info('job.resume.parse.ok', { candidateId, organizationId });
  });

  registerJobHandler('audit.export', async (data) => {
    const organizationId = String(data.organizationId || '');
    if (!organizationId) throw new Error('audit.export requires organizationId');

    const { prisma } = await import('@/lib/prisma');
    const take = Math.min(Number(data.limit || 1000), 5000);
    const since = data.since ? new Date(String(data.since)) : undefined;

    const logs = await prisma.userActivityLog.findMany({
      where: {
        user: { organizationId },
        ...(since ? { createdAt: { gte: since } } : {}),
      },
      orderBy: { createdAt: 'desc' },
      take,
      include: { user: { select: { email: true, id: true } } },
    });

    const callbackUrl = data.callbackUrl ? String(data.callbackUrl) : null;
    const events = logs.map((l) => ({
      timestamp: l.createdAt.toISOString(),
      org_id: organizationId,
      actor_id: l.userId,
      actor_email: l.user.email,
      action: l.action,
      entity_type: l.entityType,
      entity_id: l.entityId,
    }));

    if (callbackUrl) {
      const res = await fetch(callbackUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(data.secret ? { 'X-Webhook-Secret': String(data.secret) } : {}),
        },
        body: JSON.stringify({ organizationId, count: events.length, events }),
      });
      if (!res.ok) throw new Error(`audit.export callback failed: HTTP ${res.status}`);
    }

    logger.info('job.audit.export.ok', { organizationId, count: events.length });
  });
}

function authorizeWorker(request: NextRequest): NextResponse | null {
  const secret = process.env.JOB_WORKER_SECRET?.trim();
  if (!secret) {
    if (process.env.NODE_ENV === 'production') {
      return NextResponse.json(
        { error: 'JOB_WORKER_SECRET is not configured' },
        { status: 503 },
      );
    }
    return null;
  }
  const provided = request.headers.get('X-Job-Secret') || '';
  if (provided !== secret) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  return null;
}

/**
 * Worker endpoint for background jobs.
 * Auth: X-Job-Secret must equal process.env.JOB_WORKER_SECRET.
 * Fail-closed in production when JOB_WORKER_SECRET is unset.
 *
 * Modes:
 *   - Body with `{ name, data }` — process one job (QStash push target)
 *   - `?drain=1` — LPOP up to N jobs from Upstash Redis list
 */
export async function POST(request: NextRequest) {
  ensureHandlers();

  const authError = authorizeWorker(request);
  if (authError) return authError;

  if (request.nextUrl.searchParams.get('drain') === '1') {
    const limit = Math.min(
      Number(request.nextUrl.searchParams.get('limit') || 10),
      50,
    );
    const result = await drainRedisJobs(limit);
    return NextResponse.json({ ok: true, ...result });
  }

  try {
    const body = (await request.json()) as JobPayload & { id?: string };
    if (!body?.name) {
      return NextResponse.json({ error: 'Job name required' }, { status: 400 });
    }
    await processJob({
      name: body.name,
      data: body.data || {},
      attempts: body.attempts,
      organizationId: body.organizationId,
    });
    return NextResponse.json({ ok: true, id: body.id, name: body.name });
  } catch (e) {
    logger.error('job.run.failed', {
      error: e instanceof Error ? e.message : String(e),
    });
    return NextResponse.json(
      { error: e instanceof Error ? e.message : 'Job failed' },
      { status: 500 },
    );
  }
}
