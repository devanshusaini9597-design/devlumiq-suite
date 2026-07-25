#!/usr/bin/env node
/**
 * Push Blog CMS schema to production DB using .env.vercel.prod (never logs secrets).
 * Run: node scripts/push-blog-db-prod.js
 */
const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const root = __dirname.replace(/[/\\]scripts$/, '');
const envFile = path.join(root, '.env.vercel.prod');

if (!fs.existsSync(envFile)) {
  console.error('✗ Missing .env.vercel.prod — run: vercel env pull .env.vercel.prod --environment=production --yes');
  process.exit(1);
}

for (const line of fs.readFileSync(envFile, 'utf8').split(/\r?\n/)) {
  const m = line.match(/^([^#=]+)=(.*)$/);
  if (m) process.env[m[1].trim()] = m[2].trim().replace(/^["']|["']$/g, '').replace(/\r$/, '');
}

if (!process.env.DATABASE_URL) {
  console.error('✗ DATABASE_URL not found in .env.vercel.prod');
  process.exit(1);
}

const provider = process.env.DATABASE_URL.startsWith('file:')
  ? 'sqlite'
  : process.env.DATABASE_URL.startsWith('mysql')
    ? 'mysql'
    : 'postgresql';

console.log(`➤ Blog CMS db push (${provider})…`);

function run(cmd, label) {
  console.log(`  ${label}…`);
  execSync(cmd, { cwd: root, stdio: 'inherit', env: process.env });
}

run('node scripts/detect-db-provider.js', 'Select schema');
run('npx prisma generate', 'Generate client');
run('npx prisma db push', 'Push schema');
run('node scripts/seed-blog-posts.js', 'Seed blog posts (if empty)');

console.log('\n✓ Production blog database ready');
