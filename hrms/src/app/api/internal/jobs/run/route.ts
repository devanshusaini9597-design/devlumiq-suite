import { NextRequest, NextResponse } from 'next/server';
import { processJob, registerJobHandler, type JobPayload } from '@/lib/job-queue';

let handlersRegistered = false;

function ensureHandlers(): void {
  if (handlersRegistered) return;
  handlersRegistered = true;

  registerJobHandler('email.send', async (data) => {
    const hasSmtp = !!(process.env.SMTP_HOST && process.env.SMTP_USER);
    if (!hasSmtp) return;
    const { sendEmail } = await import('@/lib/email');
    await sendEmail({
      to: String(data.to || ''),
      subject: String(data.subject || '(no subject)'),
      html: String(data.html || data.body || ''),
      text: data.text ? String(data.text) : undefined,
    });
  });

  registerJobHandler('notification.slack', async (data) => {
    const { notifySlack } = await import('@/lib/integrations/notify');
    await notifySlack(String(data.companyId || ''), String(data.text || ''), {
      channel: data.channel ? String(data.channel) : undefined,
    });
  });

  registerJobHandler('notification.teams', async (data) => {
    const { notifyTeams } = await import('@/lib/integrations/notify');
    await notifyTeams(String(data.companyId || ''), String(data.text || ''), {
      title: data.title ? String(data.title) : undefined,
    });
  });
}

export async function POST(request: NextRequest) {
  ensureHandlers();

  const secret = process.env.JOB_WORKER_SECRET?.trim();
  if (!secret) {
    if (process.env.NODE_ENV === 'production') {
      return NextResponse.json({ error: 'JOB_WORKER_SECRET is not configured' }, { status: 503 });
    }
  } else {
    const provided = request.headers.get('X-Job-Secret') || '';
    if (provided !== secret) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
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
      companyId: body.companyId,
    });
    return NextResponse.json({ ok: true, id: body.id, name: body.name });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : 'Job failed' },
      { status: 500 },
    );
  }
}
