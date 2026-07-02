#!/usr/bin/env node
/**
 * Workflow.mk ATS — One-command setup script.
 * Run: node setup.js
 *
 * What this does:
 *   1. Copies .env.example → .env (if .env doesn't exist)
 *   2. Detects MySQL vs PostgreSQL from DATABASE_URL and auto-selects schema
 *   3. Runs prisma generate
 *   4. Runs prisma db push
 *   5. Runs prisma migrate deploy
 *   6. Seeds demo data (only on empty databases)
 */

const { execSync } = require('child_process');
const fs   = require('fs');
const path = require('path');

const root       = __dirname;
const envFile    = path.join(root, '.env');
const envExample = path.join(root, '.env.example');
const pkgFile    = path.join(root, 'package.json');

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
console.log('║   Workflow.mk ATS — Setup                   ║');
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
const envContent = fs.readFileSync(envFile, 'utf8');
const dbUrlMatch = envContent.match(/^DATABASE_URL\s*=\s*["']?([^"'\s]+)["']?/m);
const dbUrl      = dbUrlMatch ? dbUrlMatch[1] : '';
const isMySQL    = dbUrl.startsWith('mysql://') || dbUrl.startsWith('mysql2://');

const schemaDefault = path.join(root, 'prisma', 'schema.prisma');
const schemaMySQL   = path.join(root, 'prisma', 'schema.mysql.prisma');

if (isMySQL && fs.existsSync(schemaMySQL)) {
  console.log('✓ MySQL detected — using prisma/schema.mysql.prisma');
  const pkg = JSON.parse(fs.readFileSync(pkgFile, 'utf8'));
  pkg.prisma = pkg.prisma || {};
  pkg.prisma.schema = 'prisma/schema.mysql.prisma';
  fs.writeFileSync(pkgFile, JSON.stringify(pkg, null, 2) + '\n');
  console.log('  ✓ Updated package.json → prisma.schema = "prisma/schema.mysql.prisma"');
} else {
  console.log('✓ PostgreSQL detected — using prisma/schema.prisma');
  const pkg = JSON.parse(fs.readFileSync(pkgFile, 'utf8'));
  if (pkg.prisma && pkg.prisma.schema) {
    delete pkg.prisma.schema;
    fs.writeFileSync(pkgFile, JSON.stringify(pkg, null, 2) + '\n');
  }
}

// ── Step 3: Generate Prisma Client ───────────────────────────────────────────
run('npx prisma generate', 'Generate Prisma Client');

// ── Step 4: Sync schema to database ──────────────────────────────────────────
run('npx prisma db push', 'Sync database schema');

// ── Step 5: Apply migrations ─────────────────────────────────────────────────
run('npx prisma migrate deploy', 'Apply database migrations');

// ── Step 6: Seed demo data (skip if DB already has data) ─────────────────────
const { PrismaClient } = require('@prisma/client');
const prismaCheck = new PrismaClient();
prismaCheck.$connect().then(async () => {
  const userCount    = await prismaCheck.user.count().catch(() => 0);
  const companyCount = await prismaCheck.company.count().catch(() => 0);
  await prismaCheck.$disconnect();

  if (userCount > 0 || companyCount > 0) {
    console.log('\n⚠️  Database already has data — skipping seed.');
    console.log('   To wipe and start fresh: npm run db:reset');
  } else {
    run('node prisma/seed.js', 'Seed demo data');
  }

  console.log('\n╔══════════════════════════════════════════╗');
  console.log('║   Setup complete!                        ║');
  console.log('╠══════════════════════════════════════════╣');
  console.log('║                                          ║');
  console.log('║   Start:  npm run dev (or npm start)     ║');
  console.log('║   Open:   https://ats.workflow.mk        ║');
  console.log('║                                          ║');
  console.log('║   Demo accounts (password: Demo@1234):   ║');
  console.log('║   admin@ats.workflow.mk  → ADMIN         ║');
  console.log('║   recruiter@ats.workflow.mk → RECRUITER  ║');
  console.log('╚══════════════════════════════════════════╝\n');
}).catch((err) => {
  console.error('\n✗ Database connection failed:', err.message);
  console.error('  Check your DATABASE_URL in .env\n');
  process.exit(1);
});
