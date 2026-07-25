/**
 * Lightweight background job queue (serverless-friendly).
 *
 * Modes (auto-selected):
 *   1. QStash (Upstash) — set QSTASH_TOKEN + NEXT_PUBLIC_APP_URL
 *   2. Upstash Redis REST list — set UPSTASH_REDIS_REST_URL + UPSTASH_REDIS_REST_TOKEN
 *      (BullMQ-compatible JSON payload; drain with a cron hitting /api/internal/jobs/run
 *       or an external worker that RPOP `job-queue` and POSTs each job)
 *   3. Inline / setImmediate fallback — local/dev when no queue backend is configured
 *
 * Workers: POST /api/internal/jobs/run with X-Job-Secret header (= JOB_WORKER_SECRET).
 *
 * Note: We intentionally avoid a BullMQ process dependency so Vercel/serverless
 * deploys work with QStash. For long-lived Node hosts you can still point REDIS_URL
 * at Upstash and use the REST path above, or swap in BullMQ later without changing
 * JobPayload / handler registration.
 */

export type JobName =
  | 'email.send'
  | 'webhook.deliver'
  | 'resume.parse'
  | 'notification.slack'
  | 'notification.teams'
  | 'calendar.sync'
  | 'audit.export';

export interface JobPayload {
  name: JobName;
  data: Record<string, unknown>;
  attempts?: number;
  organizationId?: string;
}

export interface EnqueueResult {
  id: string;
  mode: 'qstash' | 'redis' | 'inline';
}

type Handler = (data: Record<string, unknown>) => Promise<void>;

const handlers = new Map<JobName, Handler>();

export function registerJobHandler(name: JobName, handler: Handler): void {
  handlers.set(name, handler);
}

/** True when a durable remote queue backend is configured (not inline). */
export function hasAsyncQueue(): boolean {
  if (process.env.QSTASH_TOKEN && process.env.NEXT_PUBLIC_APP_URL) return true;
  if (process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN) return true;
  return false;
}

export async function processJob(payload: JobPayload): Promise<void> {
  const handler = handlers.get(payload.name);
  if (!handler) {
    throw new Error(`No handler registered for job: ${payload.name}`);
  }
  await handler(payload.data);
}

export async function enqueueJob(payload: JobPayload): Promise<EnqueueResult> {
  const id = `job_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
  const envelope = { id, ...payload, enqueuedAt: new Date().toISOString() };
  const body = JSON.stringify(envelope);

  const qstashToken = process.env.QSTASH_TOKEN;
  if (qstashToken && process.env.NEXT_PUBLIC_APP_URL) {
    const target = `${process.env.NEXT_PUBLIC_APP_URL.replace(/\/$/, '')}/api/internal/jobs/run`;
    const headers: Record<string, string> = {
      Authorization: `Bearer ${qstashToken}`,
      'Content-Type': 'application/json',
    };
    const workerSecret = process.env.JOB_WORKER_SECRET?.trim();
    if (workerSecret) headers['X-Job-Secret'] = workerSecret;

    const res = await fetch('https://qstash.upstash.io/v2/publish/' + encodeURIComponent(target), {
      method: 'POST',
      headers,
      body,
    });
    if (!res.ok) {
      throw new Error(`QStash enqueue failed: ${res.status}`);
    }
    return { id, mode: 'qstash' };
  }

  const redisRestUrl = process.env.UPSTASH_REDIS_REST_URL;
  const redisToken = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (redisRestUrl && redisToken) {
    const res = await fetch(
      `${redisRestUrl.replace(/\/$/, '')}/rpush/job-queue/${encodeURIComponent(body)}`,
      { headers: { Authorization: `Bearer ${redisToken}` } },
    );
    if (!res.ok) {
      throw new Error(`Redis enqueue failed: ${res.status}`);
    }
    return { id, mode: 'redis' };
  }

  // Inline fallback — do not block the response beyond next tick
  setImmediate(() => {
    processJob(payload).catch((err) => {
      console.error(`[job-queue] inline job failed (${payload.name}):`, err);
    });
  });
  return { id, mode: 'inline' };
}

/**
 * Drain up to `limit` jobs from the Upstash Redis list (`job-queue`).
 * Call from a cron (e.g. every minute) against POST /api/internal/jobs/run?drain=1
 * when using Redis mode instead of QStash push.
 */
export async function drainRedisJobs(limit = 10): Promise<{ processed: number; errors: number }> {
  const redisRestUrl = process.env.UPSTASH_REDIS_REST_URL;
  const redisToken = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!redisRestUrl || !redisToken) {
    return { processed: 0, errors: 0 };
  }

  let processed = 0;
  let errors = 0;
  const base = redisRestUrl.replace(/\/$/, '');

  for (let i = 0; i < limit; i++) {
    const res = await fetch(`${base}/lpop/job-queue`, {
      headers: { Authorization: `Bearer ${redisToken}` },
    });
    if (!res.ok) break;
    const json = (await res.json()) as { result?: string | null };
    if (!json.result) break;

    try {
      const payload = JSON.parse(json.result) as JobPayload;
      await processJob({
        name: payload.name,
        data: payload.data || {},
        attempts: payload.attempts,
        organizationId: payload.organizationId,
      });
      processed += 1;
    } catch {
      errors += 1;
    }
  }

  return { processed, errors };
}
