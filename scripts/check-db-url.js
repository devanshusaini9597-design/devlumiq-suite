#!/usr/bin/env node
const fs = require('fs');
const path = require('path');

function check(file, label) {
  if (!fs.existsSync(file)) {
    console.log(`${label}: missing-file`);
    return;
  }
  const keys = ['DATABASE_URL', 'POSTGRES_URL', 'POSTGRES_URL_NON_POOLING', 'POSTGRES_PRISMA_URL', 'DATABASE_URL_UNPOOLED'];
  for (const key of keys) {
    let val = '';
    for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
      const m = line.match(new RegExp(`^${key}=(.*)$`));
      if (m) val = m[1].trim().replace(/^["']|["']$/g, '').replace(/\r$/, '');
    }
    if (!val) continue;
    const host = (() => { try { return new URL(val).hostname; } catch { return 'invalid'; } })();
    const bad = !val || host === 'localhost' || /dummy|user:pass/i.test(val) || val.length < 20;
    console.log(`${label} ${key}: ${bad ? 'placeholder' : `ok host=${host}`}`);
  }
}

check(path.join(__dirname, '..', '.env.vercel.prod'), 'landing');
check(path.join(__dirname, '..', 'ats', '.env.vercel.prod'), 'ats');
