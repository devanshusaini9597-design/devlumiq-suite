import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
  registerJobHandler,
  processJob,
  enqueueJob,
  hasAsyncQueue,
  type JobName,
} from '@/lib/job-queue';

describe('job-queue', () => {
  const originalFetch = global.fetch;

  beforeEach(() => {
    vi.unstubAllEnvs();
    delete process.env.QSTASH_TOKEN;
    delete process.env.NEXT_PUBLIC_APP_URL;
    delete process.env.UPSTASH_REDIS_REST_URL;
    delete process.env.UPSTASH_REDIS_REST_TOKEN;
    delete process.env.JOB_WORKER_SECRET;
  });

  afterEach(() => {
    global.fetch = originalFetch;
  });

  it('processJob invokes registered handler', async () => {
    const name = 'email.send' as JobName;
    const handler = vi.fn(async () => {});
    registerJobHandler(name, handler);
    await processJob({ name, data: { to: 'a@b.com', subject: 'Hi' } });
    expect(handler).toHaveBeenCalledWith({ to: 'a@b.com', subject: 'Hi' });
  });

  it('processJob throws when no handler', async () => {
    await expect(
      processJob({ name: 'audit.export' as JobName, data: {} }),
    ).rejects.toThrow(/No handler registered/);
  });

  it('enqueueJob uses inline mode without QStash/Redis', async () => {
    registerJobHandler('email.send', async () => {});
    const result = await enqueueJob({
      name: 'email.send',
      data: { to: 'x@y.com', subject: 't', html: '<p>hi</p>' },
    });
    expect(result.mode).toBe('inline');
    expect(result.id).toMatch(/^job_/);
    expect(hasAsyncQueue()).toBe(false);
  });

  it('enqueueJob uses QStash when configured', async () => {
    process.env.QSTASH_TOKEN = 'qstash_test';
    process.env.NEXT_PUBLIC_APP_URL = 'https://ats.example.com';
    process.env.JOB_WORKER_SECRET = 'worker_secret';
    expect(hasAsyncQueue()).toBe(true);

    global.fetch = vi.fn().mockResolvedValue({ ok: true }) as any;
    const result = await enqueueJob({
      name: 'webhook.deliver',
      data: { url: 'https://hooks.example.com', payload: { ok: true } },
    });
    expect(result.mode).toBe('qstash');
    expect(global.fetch).toHaveBeenCalledWith(
      expect.stringContaining('qstash.upstash.io'),
      expect.objectContaining({
        method: 'POST',
        headers: expect.objectContaining({
          Authorization: 'Bearer qstash_test',
          'X-Job-Secret': 'worker_secret',
        }),
      }),
    );
  });

  it('enqueueJob uses Redis REST when configured', async () => {
    process.env.UPSTASH_REDIS_REST_URL = 'https://redis.example.com';
    process.env.UPSTASH_REDIS_REST_TOKEN = 'redis_token';
    expect(hasAsyncQueue()).toBe(true);

    global.fetch = vi.fn().mockResolvedValue({ ok: true }) as any;
    const result = await enqueueJob({
      name: 'email.send',
      data: { to: 'a@b.com', subject: 'Hi', html: '<p>x</p>' },
    });
    expect(result.mode).toBe('redis');
    expect(global.fetch).toHaveBeenCalledWith(
      expect.stringContaining('/rpush/job-queue/'),
      expect.objectContaining({
        headers: { Authorization: 'Bearer redis_token' },
      }),
    );
  });
});
