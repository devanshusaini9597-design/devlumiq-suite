#!/usr/bin/env node
/**
 * DevLumiq Suite Landing Site — Setup script.
 * Run: node setup.js
 *
 *   1. Copies .env.example → .env.local (if it doesn't exist)
 *   2. Runs prisma generate (creates Blog CMS client)
 *   3. Runs prisma db push  (creates SQLite blog.db)
 */

const { execSync } = require('child_process');
const fs   = require('fs');
const path = require('path');

const root     = __dirname;
const envFile  = path.join(root, '.env.local');
const envExmpl = path.join(root, '.env.example');

function run(cmd, label) {
  console.log(`\n➤ ${label}...`);
  try {
    execSync(cmd, { cwd: root, stdio: 'inherit' });
    console.log(`  ✓ ${label} — done`);
  } catch {
    console.error(`  ✗ ${label} — failed`);
    process.exit(1);
  }
}

console.log('\n╔══════════════════════════════════════════╗');
console.log('║   DevLumiq Suite Landing — Setup         ║');
console.log('╚══════════════════════════════════════════╝\n');

if (!fs.existsSync(envFile)) {
  fs.copyFileSync(envExmpl, envFile);
  console.log('✓ Created .env.local from .env.example');
  console.log('  ⚠  Set NEXT_PUBLIC_ATS_URL, NEXT_PUBLIC_HRMS_URL, and BLOG_ADMIN_PASSWORD');
  console.log('  Then re-run: node setup.js\n');
  process.exit(0);
}
console.log('✓ .env.local found');

run('node scripts/detect-db-provider.js', 'Select database schema');
run('npx prisma generate', 'Generate Blog CMS Prisma Client');
run('npx prisma db push',  'Create blog.db (SQLite)');
run('node scripts/seed-blog-posts.js', 'Seed demo blog posts');

console.log('\n╔══════════════════════════════════════════╗');
console.log('║   Setup complete!                        ║');
console.log('╠══════════════════════════════════════════╣');
console.log('║   npm run dev  →  http://localhost:3000  ║');
console.log('║   Blog admin:  /admin/login              ║');
console.log('╚══════════════════════════════════════════╝\n');
