import { createVerify } from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import { suppressEmail } from '@/lib/email-suppression';
import { logger } from '@/lib/logger';

/**
 * POST /api/webhooks/email/sendgrid
 * SendGrid Event Webhook — bounce, dropped, spamreport.
 *
 * When SENDGRID_WEBHOOK_VERIFICATION_KEY is set (ECDSA public key from
 * SendGrid), verify signed webhook. Otherwise require SENDGRID_WEBHOOK_SECRET
 * via x-sendgrid-webhook-secret or Bearer in production.
 */

type SgEvent = {
  email?: string;
  event?: string;
  reason?: string;
  type?: string;
  organizationId?: string;
};

function assertSharedSecret(req: NextRequest): NextResponse | null {
  const secret = (process.env.SENDGRID_WEBHOOK_SECRET || '').trim();
  if (!secret) {
    if (process.env.NODE_ENV === 'production' && !process.env.SENDGRID_WEBHOOK_VERIFICATION_KEY) {
      return NextResponse.json({ error: 'SendGrid webhook not configured' }, { status: 503 });
    }
    return null;
  }
  const header = (req.headers.get('x-sendgrid-webhook-secret') || '').trim();
  const auth = req.headers.get('authorization') || '';
  const bearer = auth.toLowerCase().startsWith('bearer ') ? auth.slice(7).trim() : '';
  if (header === secret || bearer === secret) return null;
  return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
}

function verifySignedPayload(
  publicKeyPem: string,
  payload: string,
  signature: string,
  timestamp: string,
): boolean {
  try {
    const verifier = createVerify('sha256');
    verifier.update(timestamp + payload);
    verifier.end();
    return verifier.verify(publicKeyPem, Buffer.from(signature, 'base64'));
  } catch (e) {
    logger.error('sendgrid.signature_verify_error', {
      error: e instanceof Error ? e.message : String(e),
    });
    return false;
  }
}

export async function POST(req: NextRequest) {
  const rawBody = await req.text();

  const verifyKey = (process.env.SENDGRID_WEBHOOK_VERIFICATION_KEY || '').trim();
  if (verifyKey) {
    const signature = req.headers.get('x-twilio-email-event-webhook-signature') || '';
    const timestamp = req.headers.get('x-twilio-email-event-webhook-timestamp') || '';
    if (!signature || !timestamp || !verifySignedPayload(verifyKey, rawBody, signature, timestamp)) {
      return NextResponse.json({ error: 'Invalid signature' }, { status: 401 });
    }
  } else {
    const authError = assertSharedSecret(req);
    if (authError) return authError;
  }

  let events: SgEvent[];
  try {
    events = JSON.parse(rawBody);
    if (!Array.isArray(events)) events = [events as SgEvent];
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  let suppressed = 0;
  for (const ev of events) {
    const eventName = String(ev.event || '').toLowerCase();
    const email = ev.email;
    if (!email) continue;

    if (eventName === 'bounce' || eventName === 'dropped') {
      await suppressEmail({
        email,
        reason: 'bounce',
        source: 'sendgrid',
        organizationId: ev.organizationId || null,
        details: { event: eventName, reason: ev.reason, type: ev.type },
      });
      suppressed += 1;
    } else if (eventName === 'spamreport') {
      await suppressEmail({
        email,
        reason: 'complaint',
        source: 'sendgrid',
        organizationId: ev.organizationId || null,
        details: { event: eventName },
      });
      suppressed += 1;
    }
  }

  return NextResponse.json({ ok: true, suppressed });
}
