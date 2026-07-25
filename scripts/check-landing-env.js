const fs = require('fs');
const path = require('path');
const file = path.join(__dirname, '..', '.env.vercel.prod');
if (!fs.existsSync(file)) { console.log('missing'); process.exit(0); }
const f = fs.readFileSync(file, 'utf8');
for (const line of f.split(/\r?\n/)) {
  const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
  if (!m) continue;
  const k = m[1];
  const v = m[2].trim().replace(/^["']|["']$/g, '');
  console.log(`${k}: len=${v.length}`);
}
