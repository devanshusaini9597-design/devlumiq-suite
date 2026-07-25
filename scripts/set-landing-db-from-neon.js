#!/usr/bin/env node
/**
 * Set landing DATABASE_URL on Vercel from Neon (no secrets logged).
 * Usage: node scripts/set-landing-db-from-neon.js <project-id> [database-name]
 */
const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const projectId = process.argv[2] || 'silent-cloud-83586792';
const dbName = process.argv[3] || 'devlumiq_landing_blog';
const tmp = path.join(root, '.db-url.tmp');

const url = execSync(
  `npx neonctl connection-string --project-id ${projectId} --database-name ${dbName} --prisma`,
  { cwd: root, encoding: 'utf8' },
).trim();

if (!url.startsWith('postgres')) {
  console.error('✗ Invalid connection string from neonctl');
  process.exit(1);
}

fs.writeFileSync(tmp, url + '\n', 'utf8');

// Update local pull file for push script
const landingEnv = path.join(root, '.env.vercel.prod');
let lines = [`DATABASE_URL="${url}"`];
if (fs.existsSync(landingEnv)) {
  for (const line of fs.readFileSync(landingEnv, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^([^#=]+)=(.*)$/);
    if (m && m[1].trim() !== 'DATABASE_URL') lines.push(line);
  }
}
fs.writeFileSync(landingEnv, lines.join('\n') + '\n', 'utf8');

try {
  execSync('vercel env rm DATABASE_URL production --yes', { cwd: root, stdio: 'pipe' });
} catch {}

execSync(`vercel env add DATABASE_URL production --force --sensitive < "${tmp}"`, {
  cwd: root,
  shell: true,
  stdio: 'inherit',
});

fs.unlinkSync(tmp);
console.log(`✓ DATABASE_URL updated on Vercel (host: ${new URL(url).hostname})`);

process.env.DATABASE_URL = url;
execSync('node scripts/push-blog-db-prod.js', { cwd: root, stdio: 'inherit', env: process.env });
