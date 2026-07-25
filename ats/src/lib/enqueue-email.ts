/**
 * Queue outbound email via the background job worker.
 * Falls back to inline sendEmail when the queue mode is inline (dev).
 */
import { enqueueJob } from '@/lib/job-queue';

export async function enqueueEmail(opts: {
  to: string;
  subject: string;
  html: string;
  text?: string;
  organizationId?: string | null;
}): Promise<boolean> {
  try {
    await enqueueJob({
      name: 'email.send',
      organizationId: opts.organizationId ?? undefined,
      data: {
        to: opts.to,
        subject: opts.subject,
        html: opts.html,
        text: opts.text,
        organizationId: opts.organizationId ?? null,
      },
    });
    return true;
  } catch (e) {
    console.error('[enqueue-email]', e);
    // Last-resort sync send so invites are not lost if queue misconfigured
    try {
      const { sendEmail } = await import('@/lib/email');
      return await sendEmail(opts);
    } catch {
      return false;
    }
  }
}
