/**
 * Pull production DB URL via Vercel CLI and run migrate deploy on PostgreSQL schema.
 * Never prints the URL.
 */
const { spawnSync } = require('child_process');
const path = require('path');
const fs = require('fs');

const root = path.join(__dirname, '..');
const schemaPath = path.join(root, 'prisma', 'schema.prisma');

function getEnv(name) {
  const r = spawnSync(
    'npx',
    ['vercel', 'env', 'get', name, 'production'],
    { encoding: 'utf8', shell: true, cwd: root },
  );
  const out = `${r.stdout || ''}`;
  const err = `${r.stderr || ''}`;
  const combined = `${out}\n${err}`;
  const lines = combined
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  for (const l of lines) {
    if (/^(postgres|postgresql|prisma\+postgres)/i.test(l)) {
      return l.replace(/^["']|["']$/g, '');
    }
  }

  const keywords = [
    'Sensitive',
    'permission',
    'denied',
    'decrypt',
    'not found',
    'Unauthorized',
    'Forbidden',
    'ENOTFOUND',
    'postgres',
    'neon',
  ];
  const hit = keywords.filter((k) => new RegExp(k, 'i').test(combined));
  console.log('  debug: status=', r.status, 'lines=', lines.length, 'keywordHits=', hit.join(',') || '(none)');

  return '';
}

const candidates = [
  'POSTGRES_PRISMA_URL',
  'DATABASE_URL_UNPOOLED',
  'POSTGRES_URL_NON_POOLING',
  'DATABASE_URL',
  'POSTGRES_URL',
];

let databaseUrl = '';
let used = '';
for (const name of candidates) {
  console.log('Trying', name);
  const v = getEnv(name);
  if (v && /^(postgres|postgresql|prisma\+postgres)/i.test(v) && v.length > 40) {
    databaseUrl = v;
    used = name;
    break;
  }
}

if (!databaseUrl) {
  console.error('Could not resolve a usable production Postgres URL via vercel env get.');
  console.error(
    'Likely cause: Neon Sensitive env vars are not decryptable to this CLI session.',
  );
  console.error(
    'Fix: In Vercel → ATS project → Settings → Environment Variables, open DATABASE_URL and temporarily turn off Sensitive, then re-run; or paste DATABASE_URL into ats/.env.production.local and run:',
  );
  console.error('  npx prisma migrate deploy --schema prisma/schema.prisma');
  process.exit(1);
}

if (!fs.existsSync(schemaPath)) {
  console.error('Missing', schemaPath);
  process.exit(1);
}

console.log('Using', used, '→ migrate with prisma/schema.prisma');

const r = spawnSync(
  'npx',
  ['prisma', 'migrate', 'deploy', '--schema', 'prisma/schema.prisma'],
  {
    env: { ...process.env, DATABASE_URL: databaseUrl },
    stdio: 'inherit',
    shell: true,
    cwd: root,
  },
);

process.exit(r.status ?? 1);
