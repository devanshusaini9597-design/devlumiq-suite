#!/usr/bin/env node
/**
 * During Vercel build: push blog schema when DATABASE_URL is a real remote Postgres.
 * Skips silently for SQLite/placeholder URLs.
 */
const { execSync } = require('child_process');
const path = require('path');

const root = path.join(__dirname, '..');
const url = process.env.DATABASE_URL || '';

if (!url.startsWith('postgres')) {
  console.log('[vercel-build-blog-db] skip — no postgres DATABASE_URL');
  process.exit(0);
}

let host = '';
try { host = new URL(url).hostname; } catch { process.exit(0); }

if (host === 'localhost' || host === '127.0.0.1' || /dummy|user:pass/i.test(url)) {
  console.log('[vercel-build-blog-db] skip — placeholder DATABASE_URL');
  process.exit(0);
}

console.log('[vercel-build-blog-db] pushing schema to remote postgres…');
execSync('npx prisma db push --accept-data-loss', { cwd: root, stdio: 'inherit' });
