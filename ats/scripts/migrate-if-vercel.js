/**
 * On Vercel builds, apply pending Prisma migrations before next build.
 * Uses decrypted production DATABASE_URL available only in the cloud build env.
 * Locally this is a no-op unless FORCE_MIGRATE_DEPLOY=1.
 */
const { spawnSync } = require('child_process');
const path = require('path');

const onVercel = process.env.VERCEL === '1' || process.env.VERCEL === 'true';
const forced = process.env.FORCE_MIGRATE_DEPLOY === '1';

if (!onVercel && !forced) {
  console.log('[migrate-if-vercel] skip (not on Vercel)');
  process.exit(0);
}

const url = process.env.DATABASE_URL || process.env.POSTGRES_PRISMA_URL || '';
if (!url || !/^(postgres|postgresql|prisma\+postgres)/i.test(url)) {
  console.error('[migrate-if-vercel] No Postgres DATABASE_URL in environment');
  process.exit(1);
}

function sleepSync(ms) {
  spawnSync('sleep', [String(Math.ceil(ms / 1000))], { stdio: 'ignore' });
}

function runMigrate() {
  return spawnSync(
    'npx',
    ['prisma', 'migrate', 'deploy', '--schema', 'prisma/schema.prisma'],
    {
      stdio: 'inherit',
      shell: true,
      cwd: path.join(__dirname, '..'),
      env: {
        ...process.env,
        // Neon/serverless can hold advisory locks across idle connections
        PRISMA_SCHEMA_DISABLE_ADVISORY_LOCK: '1',
      },
    },
  );
}

const maxAttempts = 4;
const delaysMs = [0, 8000, 15000, 25000];

console.log('[migrate-if-vercel] Running prisma migrate deploy…');

for (let i = 0; i < maxAttempts; i++) {
  const wait = delaysMs[i] ?? 20000;
  if (wait > 0) {
    console.log(`[migrate-if-vercel] retry ${i}/${maxAttempts - 1} after ${wait}ms…`);
    sleepSync(wait);
  }
  const r = runMigrate();
  if ((r.status ?? 1) === 0) process.exit(0);
  if (i === maxAttempts - 1) process.exit(r.status ?? 1);
}
