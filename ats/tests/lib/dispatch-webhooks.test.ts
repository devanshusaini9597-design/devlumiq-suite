import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('@/lib/prisma', () => ({
  prisma: {
    webhook: { findMany: vi.fn() },
  },
}));

vi.mock('@/lib/job-queue', () => ({
  enqueueJob: vi.fn().mockResolvedValue({ id: 'job_1', mode: 'inline' }),
}));

vi.mock('@/lib/logger', () => ({
  logger: { error: vi.fn(), info: vi.fn() },
}));

import { prisma } from '@/lib/prisma';
import { enqueueJob } from '@/lib/job-queue';
import { dispatchOrgWebhooks } from '@/lib/dispatch-webhooks';

describe('dispatchOrgWebhooks', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('enqueues webhook.deliver for matching active hooks', async () => {
    vi.mocked(prisma.webhook.findMany).mockResolvedValue([
      {
        id: 'wh-1',
        url: 'https://example.com/hook',
        secret: 'sec',
        events: ['candidate.updated', 'application.created'],
      },
      {
        id: 'wh-2',
        url: 'https://example.com/other',
        secret: 'sec2',
        events: ['interview.scheduled'],
      },
    ] as any);

    const result = await dispatchOrgWebhooks('org-1', 'candidate.updated', {
      id: 'cand-1',
    });

    expect(result.enqueued).toBe(1);
    expect(enqueueJob).toHaveBeenCalledTimes(1);
    expect(enqueueJob).toHaveBeenCalledWith(
      expect.objectContaining({
        name: 'webhook.deliver',
        organizationId: 'org-1',
        data: expect.objectContaining({
          url: 'https://example.com/hook',
          secret: 'sec',
          webhookId: 'wh-1',
        }),
      }),
    );
  });

  it('supports wildcard event subscriptions', async () => {
    vi.mocked(prisma.webhook.findMany).mockResolvedValue([
      {
        id: 'wh-all',
        url: 'https://example.com/all',
        secret: null,
        events: ['*'],
      },
    ] as any);

    const result = await dispatchOrgWebhooks('org-1', 'stage.changed', { stage: 'Interview' });
    expect(result.enqueued).toBe(1);
  });

  it('returns zero when organizationId is empty', async () => {
    const result = await dispatchOrgWebhooks('', 'candidate.updated', {});
    expect(result.enqueued).toBe(0);
    expect(prisma.webhook.findMany).not.toHaveBeenCalled();
  });
});
