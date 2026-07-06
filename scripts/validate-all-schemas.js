#!/usr/bin/env node
/** Validate Prisma schemas for each app × provider */
const { execSync } = require('child_process');
const path = require('path');

const apps = [
  { dir: 'ats', providers: ['postgresql', 'mysql', 'sqlite'] },
  { dir: 'hrms', providers: ['postgresql', 'mysql', 'sqlite'] },
  { dir: '.', providers: ['postgresql', 'mysql', 'sqlite'] },
];

const urls = {
  postgresql: 'postgresql://u:p@localhost:5432/test',
  mysql: 'mysql://u:p@localhost:3306/test',
  sqlite: 'file:./dev.db',
};

let failed = false;

for (const { dir, providers } of apps) {
  const root = path.join(__dirname, '..', dir === '.' ? '' : dir);
  const detect = path.join(root, dir === '.' ? 'scripts/detect-db-provider.js' : 'scripts/detect-db-provider.js');
  console.log(`\n=== ${dir === '.' ? 'landing' : dir} ===`);
  for (const provider of providers) {
    process.env.DATABASE_URL = urls[provider];
    try {
      execSync(`node "${detect}"`, { cwd: root, stdio: 'pipe', env: process.env });
      execSync('npx prisma validate', { cwd: root, stdio: 'pipe', env: process.env });
      console.log(`  ✓ ${provider}`);
    } catch (e) {
      failed = true;
      const out = (e.stdout || e.stderr || '').toString();
      console.error(`  ✗ ${provider}`);
      console.error(out.slice(0, 800));
    }
  }
}

process.exit(failed ? 1 : 0);
