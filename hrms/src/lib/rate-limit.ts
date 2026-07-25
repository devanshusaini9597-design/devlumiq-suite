/**
 * Rate limiter for auth endpoints.
 *
 * Adapts automatically:
 *   - Upstash Redis (production): set UPSTASH_REDIS_REST_URL + UPSTASH_REDIS_REST_TOKEN
 *   - In-memory fallback (local dev / CI): works out of the box, resets on cold-start
 *
 * To enable Redis on Vercel:
 *   1. Create an Upstash Redis database at https://console.upstash.com
 *   2. Add UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN to Vercel env vars
 *   3. npm install @upstash/redis  (already a peer dep via @upstash/ratelimit)
 */

// ── In-memory fallback store ───────────────────────────────────────────────
interface RateLimitEntry {
  attempts: number;
  firstAttempt: number;
  blockedUntil: number | null;
}

const memStore = new Map<string, RateLimitEntry>();

const MAX_ATTEMPTS = 5;
const WINDOW_MS = 15 * 60 * 1000;       // 15 minutes
const BLOCK_DURATION_MS = 30 * 60 * 1000; // 30 minutes

// ── Upstash Redis adapter (optional) ──────────────────────────────────────
async function redisCheck(
  key: string,
  max: number,
  windowMs: number,
  blockMs: number,
): Promise<{ allowed: boolean; remaining: number; retryAfter?: number } | null> {
  const url   = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) return null; // fall through to in-memory

  try {
    const now = Date.now();
    const windowSec = Math.ceil(windowMs / 1000);
    const blockSec  = Math.ceil(blockMs  / 1000);

    // Atomic MULTI/EXEC via Upstash REST pipeline
    const pipeRes = await fetch(`${url}/pipeline`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify([
        ['INCR', key],
        ['TTL',  key],
      ]),
    });
    if (!pipeRes.ok) return null;
    const [[, count], [, ttl]] = (await pipeRes.json()) as [[string, number], [string, number]];

    if (ttl === -1) {
      // First hit — set expiry
      await fetch(`${url}/expire/${key}/${windowSec}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
    }

    if (count > max) {
      // If newly over limit, extend key to block duration
      if (count === max + 1) {
        await fetch(`${url}/expire/${key}/${blockSec}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
      }
      const retryAfter = ttl > 0 ? ttl : blockSec;
      return { allowed: false, remaining: 0, retryAfter };
    }

    return { allowed: true, remaining: max - count };
  } catch {
    return null; // Redis unavailable — fall through to in-memory
  }
}

// ── In-memory implementation ───────────────────────────────────────────────
function memCheck(
  key: string,
  max: number,
  window: number,
  block: number,
): { allowed: boolean; remaining: number; retryAfter?: number } {
  const now = Date.now();
  const entry = memStore.get(key);

  if (entry && now - entry.firstAttempt > window) memStore.delete(key);

  const current = memStore.get(key);
  if (current) {
    if (current.blockedUntil && now < current.blockedUntil) {
      return { allowed: false, remaining: 0, retryAfter: Math.ceil((current.blockedUntil - now) / 1000) };
    }
    if (now >= current.firstAttempt + window) {
      memStore.set(key, { attempts: 1, firstAttempt: now, blockedUntil: null });
      return { allowed: true, remaining: max - 1 };
    }
    if (current.attempts >= max) {
      current.blockedUntil = now + block;
      return { allowed: false, remaining: 0, retryAfter: Math.ceil(block / 1000) };
    }
    current.attempts++;
    return { allowed: true, remaining: max - current.attempts };
  }

  memStore.set(key, { attempts: 1, firstAttempt: now, blockedUntil: null });
  return { allowed: true, remaining: max - 1 };
}

// ── Public API ─────────────────────────────────────────────────────────────
export async function checkRateLimit(
  key: string,
  opts?: { maxAttempts?: number; windowMs?: number; blockMs?: number }
): Promise<{ allowed: boolean; remaining: number; retryAfter?: number }> {
  const max    = opts?.maxAttempts ?? MAX_ATTEMPTS;
  const window = opts?.windowMs    ?? WINDOW_MS;
  const block  = opts?.blockMs     ?? BLOCK_DURATION_MS;

  const redis = await redisCheck(key, max, window, block);
  if (redis) return redis;

  return memCheck(key, max, window, block);
}

export function getRateLimitKey(request: Request, prefix: string): string {
  const cf = request.headers.get('cf-connecting-ip')?.trim();
  const forwarded = request.headers.get('x-forwarded-for');
  const ip = cf || forwarded?.split(',')[0]?.trim() || '127.0.0.1';
  return `${prefix}:${ip}`;
}
