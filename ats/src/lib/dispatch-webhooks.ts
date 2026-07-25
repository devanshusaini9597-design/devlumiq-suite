/**
 * Fan-out org-configured outbound webhooks via the background job queue.
 * Avoids blocking the request cycle on customer endpoint latency.
 */
import { prisma } from '@/lib/prisma';
import { enqueueJob } from '@/lib/job-queue';
import { logger } from '@/lib/logger';

function eventMatches(subscribed: unknown, event: string): boolean {
  if (!Array.isArray(subscribed)) return false;
  return subscribed.map(String).includes(event) || subscribed.map(String).includes('*');
}

export async function dispatchOrgWebhooks(
  organizationId: string,
  event: string,
  payload: Record<string, unknown>,
): Promise<{ enqueued: number }> {
  if (!organizationId || !event) return { enqueued: 0 };

  const hooks = await prisma.webhook.findMany({
    where: { organizationId, isActive: true },
    select: { id: true, url: true, secret: true, events: true },
  });

  let enqueued = 0;
  const body = {
    event,
    timestamp: new Date().toISOString(),
    organizationId,
    data: payload,
  };

  for (const hook of hooks) {
    if (!eventMatches(hook.events, event)) continue;
    try {
      await enqueueJob({
        name: 'webhook.deliver',
        organizationId,
        data: {
          url: hook.url,
          secret: hook.secret,
          webhookId: hook.id,
          payload: body,
        },
      });
      enqueued += 1;
    } catch (err) {
      logger.error('dispatch.webhook.enqueue_failed', {
        webhookId: hook.id,
        error: err instanceof Error ? err.message : String(err),
      });
    }
  }

  return { enqueued };
}
