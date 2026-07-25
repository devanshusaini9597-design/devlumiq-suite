import { NextRequest, NextResponse } from 'next/server';
import { suppressEmail } from '@/lib/email-suppression';
import { logger } from '@/lib/logger';

/**
 * POST /api/webhooks/email/ses
 * Amazon SES → SNS notifications for Bounce / Complaint.
 * Also handles SNS SubscriptionConfirmation.
 *
 * Auth: when SES_WEBHOOK_SECRET is set, require header x-ses-webhook-secret
 * (or Authorization Bearer) to match. SNS ConfirmSubscribe has no secret
 * until confirmed — allow ConfirmSubscribe without secret in non-production
 * or when messageType is SubscriptionConfirmation.
 */
function assertSecret(req: NextRequest): NextResponse | null {
  const secret = (process.env.SES_WEBHOOK_SECRET || '').trim();
  if (!secret) {
    if (process.env.NODE_ENV === 'production') {
      return NextResponse.json({ error: 'SES webhook secret not configured' }, { status: 503 });
    }
    return null;
  }
  const header = (req.headers.get('x-ses-webhook-secret') || '').trim();
  const auth = req.headers.get('authorization') || '';
  const bearer = auth.toLowerCase().startsWith('bearer ') ? auth.slice(7).trim() : '';
  if (header === secret || bearer === secret) return null;
  return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
}

async function confirmSnsSubscription(subscribeUrl: string) {
  try {
    await fetch(subscribeUrl, { method: 'GET' });
  } catch (e) {
    logger.error('ses.sns_confirm_failed', {
      error: e instanceof Error ? e.message : String(e),
    });
  }
}

export async function POST(req: NextRequest) {
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  const type = String(body.Type || body.type || '');
  if (type === 'SubscriptionConfirmation' && typeof body.SubscribeURL === 'string') {
    await confirmSnsSubscription(body.SubscribeURL);
    return NextResponse.json({ ok: true, confirmed: true });
  }

  const authError = assertSecret(req);
  if (authError) return authError;

  // SNS wraps the SES notification in Message (stringified JSON)
  let notification: Record<string, unknown> = body;
  if (typeof body.Message === 'string') {
    try {
      notification = JSON.parse(body.Message);
    } catch {
      notification = body;
    }
  }

  const notifType = String(notification.notificationType || notification.eventType || '');
  const mail = (notification.mail || {}) as { destination?: string[]; commonHeaders?: { to?: string[] } };
  const destinations: string[] =
    mail.destination ||
    mail.commonHeaders?.to ||
    [];

  if (notifType === 'Bounce') {
    const bounce = (notification.bounce || {}) as {
      bounceType?: string;
      bouncedRecipients?: { emailAddress?: string }[];
    };
    const recipients =
      bounce.bouncedRecipients?.map((r) => r.emailAddress).filter(Boolean) as string[] ||
      destinations;
    for (const email of recipients) {
      if (!email) continue;
      await suppressEmail({
        email,
        reason: 'bounce',
        source: 'ses',
        details: { bounceType: bounce.bounceType, notificationType: notifType },
      });
    }
    return NextResponse.json({ ok: true, suppressed: recipients.length });
  }

  if (notifType === 'Complaint') {
    const complaint = (notification.complaint || {}) as {
      complainedRecipients?: { emailAddress?: string }[];
    };
    const recipients =
      complaint.complainedRecipients?.map((r) => r.emailAddress).filter(Boolean) as string[] ||
      destinations;
    for (const email of recipients) {
      if (!email) continue;
      await suppressEmail({
        email,
        reason: 'complaint',
        source: 'ses',
        details: { notificationType: notifType },
      });
    }
    return NextResponse.json({ ok: true, suppressed: recipients.length });
  }

  return NextResponse.json({ ok: true, ignored: notifType || 'unknown' });
}
