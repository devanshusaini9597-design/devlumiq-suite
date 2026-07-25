const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const envPath = path.join(__dirname, '..', '.env.vercel.prod');
const text = fs.readFileSync(envPath, 'utf8');

function get(name) {
  const re = new RegExp('^' + name + '=(.*)$', 'm');
  const m = text.match(re);
  if (!m) return null;
  let v = m[1].trim();
  if (
    (v.startsWith('"') && v.endsWith('"')) ||
    (v.startsWith("'") && v.endsWith("'"))
  ) {
    v = v.slice(1, -1);
  }
  // Vercel sometimes escapes quotes
  v = v.replace(/\\n/g, '\n');
  return v;
}

const databaseUrl =
  get('POSTGRES_PRISMA_URL') ||
  get('DATABASE_URL_UNPOOLED') ||
  get('POSTGRES_URL_NON_POOLING') ||
  get('DATABASE_URL') ||
  get('POSTGRES_URL');

if (!databaseUrl) {
  console.error('No database URL found in .env.vercel.prod');
  process.exit(1);
}

console.log('Using DB URL length=', databaseUrl.length);
console.log('Scheme=', databaseUrl.split(':')[0]);

const r = spawnSync('npx', ['prisma', 'migrate', 'deploy'], {
  env: { ...process.env, DATABASE_URL: databaseUrl },
  stdio: 'inherit',
  shell: true,
});

process.exit(r.status ?? 1);
