#!/usr/bin/env node
/**
 * Provision a dedicated landing blog database on the existing Neon instance (from ATS env).
 * Creates DB if needed, updates landing Vercel DATABASE_URL, pushes schema, seeds posts.
 *
 * Prereq: ats/.env.vercel.prod from `vercel env pull` in the ats folder.
 * Run from repo root: node scripts/provision-landing-blog-db.js
 */
const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const atsEnv = path.join(root, 'ats', '.env.vercel.prod');
const LANDING_DB = 'devlumiq_landing_blog';

function loadEnv(file) {
  if (!fs.existsSync(file)) return {};
  const out = {};
  for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^([^#=]+)=(.*)$/);
    if (m) out[m[1].trim()] = m[2].trim().replace(/^["']|["']$/g, '').replace(/\r$/, '');
  }
  return out;
}

function landingUrlFromBase(baseUrl, dbName) {
  const u = new URL(baseUrl);
  u.pathname = `/${dbName}`;
  return u.toString();
}

async function main() {
  const ats = loadEnv(atsEnv);
  const baseUrl =
    ats.POSTGRES_URL_NON_POOLING ||
    ats.DATABASE_URL_UNPOOLED ||
    ats.POSTGRES_PRISMA_URL ||
    ats.DATABASE_URL ||
    ats.POSTGRES_URL;

  if (!baseUrl || baseUrl.includes('localhost') || /dummy|user:pass/i.test(baseUrl)) {
    console.error('✗ No valid Neon URL in ats/.env.vercel.prod — pull ATS production env first.');
    process.exit(1);
  }

  const host = new URL(baseUrl).hostname;
  if (host === 'localhost' || host === '127.0.0.1') {
    console.error('✗ ATS DATABASE_URL is not a remote Neon host.');
    process.exit(1);
  }

  console.log(`➤ Provisioning landing blog DB "${LANDING_DB}" on Neon (${host})…`);

  // Ensure pg is available
  try {
    require.resolve('pg');
  } catch {
    console.log('  Installing pg (one-time)…');
    execSync('npm install pg --no-save', { cwd: root, stdio: 'inherit' });
  }
  const { Client } = require('pg');

  const dbName = ats.POSTGRES_DATABASE || 'neondb';
  const adminUrl = landingUrlFromBase(baseUrl, dbName);
  const landingUrl = landingUrlFromBase(baseUrl, LANDING_DB);

  const admin = new Client({ connectionString: adminUrl, ssl: { rejectUnauthorized: false } });
  await admin.connect();
  const exists = await admin.query('SELECT 1 FROM pg_database WHERE datname = $1', [LANDING_DB]);
  if (exists.rowCount === 0) {
    await admin.query(`CREATE DATABASE ${LANDING_DB}`);
    console.log(`  ✓ Created database ${LANDING_DB}`);
  } else {
    console.log(`  ✓ Database ${LANDING_DB} already exists`);
  }
  await admin.end();

  // Write landing env file for push script (gitignored)
  const landingEnvPath = path.join(root, '.env.vercel.prod');
  const lines = [`DATABASE_URL="${landingUrl}"`];
  const existingLanding = loadEnv(landingEnvPath);
  for (const [k, v] of Object.entries(existingLanding)) {
    if (k !== 'DATABASE_URL') lines.push(`${k}="${v}"`);
  }
  fs.writeFileSync(landingEnvPath, lines.join('\n') + '\n', 'utf8');
  console.log('  ✓ Wrote .env.vercel.prod with landing DATABASE_URL');

  // Update Vercel production env
  console.log('  Updating Vercel DATABASE_URL (production)…');
  try {
    execSync('vercel env rm DATABASE_URL production --yes', { cwd: root, stdio: 'pipe' });
  } catch {
    /* ok */
  }
  execSync(`cmd /c echo ${landingUrl}| vercel env add DATABASE_URL production --force --sensitive`, {
    cwd: root,
    stdio: 'inherit',
    shell: true,
  });

  process.env.DATABASE_URL = landingUrl;
  execSync('node scripts/push-blog-db-prod.js', { cwd: root, stdio: 'inherit', env: process.env });

  console.log('\n✓ Landing blog DB provisioned and seeded. Run: vercel --prod --yes');
}

main().catch((err) => {
  console.error('✗ Provision failed:', err.message);
  process.exit(1);
});
