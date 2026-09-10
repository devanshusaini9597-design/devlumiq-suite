const fs = require('fs');
const { spawnSync } = require('child_process');

const envFile = process.argv[2] || '.env.prod.push';
const text = fs.readFileSync(envFile, 'utf8');
const map = {};
for (const line of text.split(/\r?\n/)) {
  const i = line.indexOf('=');
  if (i <= 0) continue;
  let v = line.slice(i + 1).trim();
  if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) v = v.slice(1, -1);
  v = v.replace(/\\r\\n$/g, '').replace(/\\n$/g, '').replace(/\\r$/g, '');
  map[line.slice(0, i)] = v;
}

const keys = [
  'DATABASE_URL',
  'DATABASE_URL_UNPOOLED',
  'POSTGRES_URL',
  'POSTGRES_PRISMA_URL',
  'POSTGRES_URL_NON_POOLING',
  'PGHOST',
  'PGUSER',
  'PGPASSWORD',
  'PGDATABASE',
  'POSTGRES_HOST',
  'POSTGRES_USER',
  'POSTGRES_PASSWORD',
  'POSTGRES_DATABASE',
];
for (const k of keys) {
  const v = map[k];
  if (v == null) console.log(k + ': MISSING');
  else console.log(k + ': len=' + v.length + ' empty=' + (v.length === 0) + ' prefix=' + JSON.stringify(v.slice(0, 8)));
}

function buildUrl() {
  const direct =
    map.DATABASE_URL ||
    map.DATABASE_URL_UNPOOLED ||
    map.POSTGRES_PRISMA_URL ||
    map.POSTGRES_URL ||
    map.POSTGRES_URL_NON_POOLING;
  if (direct && /^postgres(ql)?:\/\//i.test(direct)) return direct;

  const host = map.PGHOST || map.POSTGRES_HOST;
  const user = map.PGUSER || map.POSTGRES_USER;
  const pass = map.PGPASSWORD || map.POSTGRES_PASSWORD;
  const db = map.PGDATABASE || map.POSTGRES_DATABASE;
  if (host && user && pass && db) {
    return `postgresql://${encodeURIComponent(user)}:${encodeURIComponent(pass)}@${host}/${db}?sslmode=require`;
  }
  return null;
}

const url = buildUrl();
if (!url) {
  console.error('Could not build DATABASE_URL');
  process.exit(1);
}
console.log('using url prefix=', url.slice(0, 15), 'len=', url.length);
process.env.DATABASE_URL = url;

const r = spawnSync('npx', ['prisma', 'db', 'push', '--schema', 'prisma/schema.prisma'], {
  env: process.env,
  encoding: 'utf8',
  shell: true,
});
if (r.stdout) process.stdout.write(r.stdout);
if (r.stderr) process.stderr.write(r.stderr);
process.exit(r.status || 0);
