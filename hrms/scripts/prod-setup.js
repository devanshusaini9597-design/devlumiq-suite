#!/usr/bin/env node
/**
 * One-time production database setup for DevLumiq Suite.
 * Detects DB provider from DATABASE_URL, pushes schema, seeds demo data.
 *
 * Usage:
 *   DATABASE_URL="postgresql://..." npm run prod:setup
 */
const { execSync } = require('child_process');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../.env') });
require('dotenv').config({ path: path.join(__dirname, '../.env.local') });

const root = path.join(__dirname, '..');

if (!process.env.DATABASE_URL) {
  console.error('ERROR: DATABASE_URL is not set.');
  process.exit(1);
}

function run(cmd, label) {
  console.log(`\n➤ ${label}...`);
  execSync(cmd, { cwd: root, stdio: 'inherit' });
  console.log(`  ✓ ${label}`);
}

console.log('\n╔══════════════════════════════════════════════════╗');
console.log('║   DevLumiq Suite — Production DB Setup            ║');
console.log('╚══════════════════════════════════════════════════╝');
console.log(`\nDatabase: ${process.env.DATABASE_URL.replace(/:[^:@]+@/, ':****@')}\n`);

run('node scripts/detect-db-provider.js', 'Detect database provider');
run('npx prisma generate', 'Generate Prisma client');
run('npx prisma db push', 'Push schema to database');
try {
  run('npx prisma migrate deploy', 'Apply migrations');
} catch {
  console.log('  ⚠ migrate deploy skipped or partial');
}
run('npx tsx prisma/seed.ts', 'Seed demo workspace (devlumiq-demo)');

console.log('\n✅ HRMS production setup complete.');
console.log('   Demo login: hradmin@demo.devlumiq.com / Demo@1234\n');
