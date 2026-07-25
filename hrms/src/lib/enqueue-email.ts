/**
 * Queue outbound email via the background job worker.
 * Falls back to sync sendEmail when enqueue fails.
 */
import { enqueueJob } from '@/lib/job-queue';

export async function enqueueEmail(opts: {
  to: string;
  subject: string;
  html: string;
  text?: string;
  companyId?: string | null;
}): Promise<boolean> {
  try {
    await enqueueJob({
      name: 'email.send',
      companyId: opts.companyId ?? undefined,
      data: {
        to: opts.to,
        subject: opts.subject,
        html: opts.html,
        text: opts.text,
      },
    });
    return true;
  } catch (e) {
    console.error('[hrms-enqueue-email]', e);
    try {
      const { sendEmail } = await import('@/lib/email');
      return await sendEmail(opts);
    } catch {
      return false;
    }
  }
}
