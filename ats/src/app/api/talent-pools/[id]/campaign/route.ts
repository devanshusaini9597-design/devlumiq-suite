import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { withPermission } from '@/lib/with-permission';
import { validateCsrf } from '@/lib/csrf';
import { sendEmail } from '@/lib/email';
import { requireOrgId } from '@/lib/tenant-guards';
import {
  findOrCreateCandidateThread,
  appendOutboundMessage,
  normalizePhone,
  isValidE164,
  sendTwilioSms,
  twilioConfigured,
} from '@/lib/messaging';

type Ctx = { params: Promise<{ id: string }> };

/**
 * POST /api/talent-pools/[id]/campaign
 * Body: { channel: 'EMAIL' | 'SMS', subject?, message, memberIds? }
 */
export const POST = withPermission('USE_EMAIL_TEMPLATES', async (req: NextRequest, ctx: Ctx, session) => {
  const csrfError = validateCsrf(req);
  if (csrfError) return csrfError;

  try {
    const org = requireOrgId(session.organizationId);
    if (!org.ok) return org.response;
    const orgId = org.orgId;

    const { id: poolId } = await ctx.params;

    const pool = await prisma.talentPool.findFirst({
      where: { id: poolId, organizationId: orgId },
    });
    if (!pool) return NextResponse.json({ error: 'Pool not found' }, { status: 404 });

    const body = await req.json();
    const channel = body.channel === 'SMS' ? 'SMS' : 'EMAIL';
    const message = typeof body.message === 'string' ? body.message.trim() : '';
    const subject =
      typeof body.subject === 'string' ? body.subject.trim() : 'Opportunity from our team';
    const memberIds: string[] | null = Array.isArray(body.memberIds) ? body.memberIds : null;

    if (!message) {
      return NextResponse.json({ error: 'message is required' }, { status: 400 });
    }

    if (channel === 'SMS' && !twilioConfigured()) {
      return NextResponse.json(
        {
          error: 'SMS is not configured. Set TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, and TWILIO_PHONE_NUMBER.',
          code: 'SMS_NOT_CONFIGURED',
        },
        { status: 503 },
      );
    }

    const members = await prisma.talentPoolMember.findMany({
      where: {
        poolId,
        ...(memberIds ? { id: { in: memberIds } } : {}),
        candidate: { talentPoolConsent: true },
      },
      include: {
        candidate: {
          select: {
            id: true,
            name: true,
            email: true,
            phone: true,
            smsOptIn: true,
          },
        },
      },
      take: 200,
    });

    const sent: string[] = [];
    const skipped: Array<{ id: string; reason: string }> = [];
    const failed: Array<{ id: string; reason: string }> = [];

    for (const m of members) {
      const c = m.candidate;
      const text = message
        .replace(/\{\{candidateName\}\}/gi, c.name)
        .replace(/\{\{name\}\}/gi, c.name)
        .replace(/\{\{poolName\}\}/gi, pool.name);

      try {
        if (channel === 'EMAIL') {
          if (!c.email) {
            skipped.push({ id: c.id, reason: 'no_email' });
            continue;
          }
          const ok = await sendEmail({
            to: c.email,
            subject: subject.replace(/\{\{candidateName\}\}/gi, c.name),
            html: `<p>${text.replace(/\n/g, '<br/>')}</p>`,
            text,
          });
          if (!ok) {
            failed.push({ id: c.id, reason: 'email_send_failed' });
            continue;
          }
          const thread = await findOrCreateCandidateThread({
            candidateId: c.id,
            organizationId: orgId,
            subject: `Pool campaign · ${pool.name}`,
          });
          await appendOutboundMessage({
            threadId: thread.id,
            fromUserId: session.id,
            fromName: session.name,
            fromEmail: session.email,
            channel: 'EMAIL',
            body: text,
            toEmail: c.email,
            metadata: { talentPoolId: poolId, campaign: true },
          });
        } else {
          if (!c.smsOptIn || !c.phone) {
            skipped.push({ id: c.id, reason: !c.smsOptIn ? 'no_sms_opt_in' : 'no_phone' });
            continue;
          }
          const to = normalizePhone(c.phone);
          if (!isValidE164(to)) {
            skipped.push({ id: c.id, reason: 'invalid_phone' });
            continue;
          }
          const { sid } = await sendTwilioSms(to, text.slice(0, 1600));
          const thread = await findOrCreateCandidateThread({
            candidateId: c.id,
            organizationId: orgId,
            subject: `Pool SMS · ${pool.name}`,
          });
          await appendOutboundMessage({
            threadId: thread.id,
            fromUserId: session.id,
            fromName: session.name,
            fromEmail: session.email,
            channel: 'SMS',
            body: text.slice(0, 1600),
            toPhone: to,
            fromPhone: process.env.TWILIO_PHONE_NUMBER || null,
            externalId: sid,
            metadata: { talentPoolId: poolId, campaign: true },
          });
        }

        await prisma.talentPoolMember.update({
          where: { id: m.id },
          data: { lastContactedAt: new Date() },
        });

        sent.push(c.id);
      } catch (e: unknown) {
        failed.push({
          id: c.id,
          reason: e instanceof Error ? e.message : 'failed',
        });
      }
    }

    return NextResponse.json({
      sent: sent.length,
      skipped: skipped.length,
      failed: failed.length,
      details: { sent, skipped, failed },
    });
  } catch (e) {
    console.error('POST talent-pools campaign', e);
    return NextResponse.json({ error: 'Campaign failed' }, { status: 500 });
  }
});
