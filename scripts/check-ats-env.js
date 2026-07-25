const fs = require('fs');
const path = require('path');
const file = path.join(__dirname, '..', 'ats', '.env.vercel.prod');
const f = fs.readFileSync(file, 'utf8');
for (const k of ['DATABASE_URL', 'POSTGRES_URL', 'POSTGRES_PRISMA_URL', 'POSTGRES_URL_NON_POOLING']) {
  const m = f.match(new RegExp('^' + k + '=(.*)$', 'm'));
  const v = m ? m[1].trim().replace(/^["']|["']$/g, '') : '';
  let host = 'n/a';
  try { host = new URL(v).hostname; } catch {}
  console.log(`${k}: len=${v.length} host=${host}`);
}
