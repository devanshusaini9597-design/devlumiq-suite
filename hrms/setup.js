#!/usr/bin/env node
/**
 * DevLumiq Suite — One-command setup script.
 * Run: node setup.js
 *
 * What this does:
 *   1. Copies .env.example → .env (if .env doesn't exist)
 *   2. Detects MySQL vs PostgreSQL from DATABASE_URL and auto-selects schema
 *   3. Runs prisma generate
 *   4. Runs prisma db push
 *   5. Seeds demo data (only on empty databases)
 */

const { execSync } = require('child_process');
const fs   = require('fs');
const path = require('path');

const root       = __dirname;
const envFile    = path.join(root, '.env');
const envExample = path.join(root, '.env.example');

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
console.log('║   DevLumiq Suite — Setup                  ║');
console.log('╚══════════════════════════════════════════╝\n');

// ── Step 1: .env file ────────────────────────────────────────────────────────
if (!fs.existsSync(envFile)) {
  if (fs.existsSync(envExample)) {
    fs.copyFileSync(envExample, envFile);
    console.log('✓ Created .env from .env.example');
    console.log('  ⚠  Edit .env and set DATABASE_URL before continuing.');
    console.log('  Then re-run: node setup.js\n');
    process.exit(0);
  } else {
    console.error('✗ .env.example not found. Create a .env file with your DATABASE_URL.');
    process.exit(1);
  }
}
console.log('✓ .env found');

// ── Step 2: Auto-detect database provider and switch schema ──────────────────
run('node scripts/detect-db-provider.js', 'Select database schema');

// ── Step 3–4: Generate and push ──────────────────────────────────────────────
run('npx prisma generate', 'Generate Prisma Client');
run('npx prisma db push',  'Sync database schema');

// ── Step 5: Seed demo data ───────────────────────────────────────────────────
// HRMS seed uses tsx
try {
  const { PrismaClient } = require('@prisma/client');
  const prismaCheck = new PrismaClient();
  prismaCheck.$connect().then(async () => {
    const userCount    = await prismaCheck.authUser.count().catch(() => 0);
    const companyCount = await prismaCheck.company.count().catch(() => 0);
    await prismaCheck.$disconnect();

    if (userCount > 0 || companyCount > 0) {
      console.log('\n⚠️  Database already has data — skipping full seed.');
      console.log('   Ensuring demo accounts exist (safe upsert)...');
      run('npm run ensure:demo', 'Ensure demo users');
    } else {
      run('npm run db:seed', 'Seed demo data');
    }

    console.log('\n╔══════════════════════════════════════════╗');
    console.log('║   Setup complete!                        ║');
    console.log('╠══════════════════════════════════════════╣');
    console.log('║                                          ║');
    console.log('║   Start:  npm run dev (or npm start)     ║');
    console.log('║   Open:   http://localhost:3000          ║');
    console.log('╚══════════════════════════════════════════╝\n');
  }).catch((err) => {
    console.error('\n✗ Database connection failed:', err.message);
    console.error('  Check your DATABASE_URL in .env\n');
    process.exit(1);
  });
} catch {
  run('npm run db:seed', 'Seed demo data');
}
