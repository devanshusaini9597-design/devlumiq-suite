#!/usr/bin/env node
/**
 * Lightweight multi-tenant load smoke test for HRMS.
 *
 * Usage:
 *   BASE_URL=http://localhost:3000 node scripts/load-test-tenants.mjs
 *
 * Optional:
 *   CONCURRENCY=20 REQUESTS=200 ENDPOINT=/api/auth/session
 *
 * This is NOT a full k6 suite — it verifies the API stays responsive under
 * concurrent anonymous/health traffic and reports latency percentiles.
 * For authenticated multi-tenant soak tests, point ENDPOINT at a public
 * health route or use a dedicated test token.
 */

const BASE_URL = (process.env.BASE_URL || 'http://localhost:3000').replace(/\/$/, '');
const ENDPOINT = process.env.ENDPOINT || '/api/auth/session';
const CONCURRENCY = Math.max(1, parseInt(process.env.CONCURRENCY || '20', 10));
const REQUESTS = Math.max(CONCURRENCY, parseInt(process.env.REQUESTS || '200', 10));

async function oneRequest() {
  const start = performance.now();
  try {
    const res = await fetch(`${BASE_URL}${ENDPOINT}`, {
      headers: { Accept: 'application/json' },
    });
    const ms = performance.now() - start;
    return { ok: res.status < 500, status: res.status, ms };
  } catch (err) {
    const ms = performance.now() - start;
    return { ok: false, status: 0, ms, error: String(err?.message || err) };
  }
}

function percentile(sorted, p) {
  if (!sorted.length) return 0;
  const idx = Math.min(sorted.length - 1, Math.ceil((p / 100) * sorted.length) - 1);
  return sorted[idx];
}

async function run() {
  console.log(`HRMS load smoke → ${BASE_URL}${ENDPOINT}`);
  console.log(`concurrency=${CONCURRENCY} requests=${REQUESTS}`);

  const results = [];
  let inFlight = 0;
  let launched = 0;

  await new Promise((resolve) => {
    const launch = () => {
      while (inFlight < CONCURRENCY && launched < REQUESTS) {
        inFlight++;
        launched++;
        oneRequest().then((r) => {
          results.push(r);
          inFlight--;
          if (results.length >= REQUESTS) resolve();
          else launch();
        });
      }
    };
    launch();
  });

  const times = results.map((r) => r.ms).sort((a, b) => a - b);
  const ok = results.filter((r) => r.ok).length;
  const fail = results.length - ok;
  const avg = times.reduce((a, b) => a + b, 0) / (times.length || 1);

  console.log('--- results ---');
  console.log(`ok=${ok} fail=${fail}`);
  console.log(`avg=${avg.toFixed(1)}ms p50=${percentile(times, 50).toFixed(1)}ms p95=${percentile(times, 95).toFixed(1)}ms p99=${percentile(times, 99).toFixed(1)}ms`);
  console.log(`max=${times[times.length - 1]?.toFixed(1) ?? 0}ms`);

  if (fail > REQUESTS * 0.05) {
    console.error('FAIL: >5% of requests returned 5xx or network errors');
    process.exit(1);
  }
  console.log('PASS');
}

run().catch((e) => {
  console.error(e);
  process.exit(1);
});
