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
  console.error('Set it in .env or export it before running prod:setup.');
  process.exit(1);
}

function run(cmd, label) {
  console.log(`\n➤ ${label}...`);
  execSync(cmd, { cwd: root, stdio: 'inherit' });
  console.log(`  ✓ ${label}`);
}

console.log('\n╔══════════════════════════════════════════════════╗');
console.log('║   DevLumiq Suite — Production DB Setup             ║');
console.log('╚══════════════════════════════════════════════════╝');
console.log(`\nDatabase: ${process.env.DATABASE_URL.replace(/:[^:@]+@/, ':****@')}\n`);

run('node scripts/detect-db-provider.js', 'Detect database provider');
run('npx prisma generate', 'Generate Prisma client');
run('npx prisma db push', 'Push schema to database');
try {
  run('npx prisma migrate deploy', 'Apply migrations');
} catch {
  console.log('  ⚠ migrate deploy skipped or partial (db push already synced schema)');
}
run('node prisma/seed.js', 'Seed demo workspace (devlumiq-demo)');

console.log('\n✅ ATS production setup complete.');
console.log('   Demo login: recruiter@demo.devlumiq.com / Demo@1234\n');
