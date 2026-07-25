/**
 * Lightweight background job queue for HRMS (mirrors ATS).
 * Modes: QStash → Upstash Redis REST → inline setImmediate.
 */
export type JobName = 'email.send' | 'notification.slack' | 'notification.teams';

export interface JobPayload {
  name: JobName;
  data: Record<string, unknown>;
  attempts?: number;
  companyId?: string;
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

export async function processJob(payload: JobPayload): Promise<void> {
  const handler = handlers.get(payload.name);
  if (!handler) throw new Error(`No handler registered for job: ${payload.name}`);
  await handler(payload.data);
}

export async function enqueueJob(payload: JobPayload): Promise<EnqueueResult> {
  const id = `job_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
  const body = JSON.stringify({ id, ...payload, enqueuedAt: new Date().toISOString() });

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
    if (!res.ok) throw new Error(`QStash enqueue failed: ${res.status}`);
    return { id, mode: 'qstash' };
  }

  const redisRestUrl = process.env.UPSTASH_REDIS_REST_URL;
  const redisToken = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (redisRestUrl && redisToken) {
    const res = await fetch(
      `${redisRestUrl.replace(/\/$/, '')}/rpush/hrms-job-queue/${encodeURIComponent(body)}`,
      { headers: { Authorization: `Bearer ${redisToken}` } },
    );
    if (!res.ok) throw new Error(`Redis enqueue failed: ${res.status}`);
    return { id, mode: 'redis' };
  }

  setImmediate(() => {
    processJob(payload).catch((err) => {
      console.error(`[hrms-job-queue] inline job failed (${payload.name}):`, err);
    });
  });
  return { id, mode: 'inline' };
}
