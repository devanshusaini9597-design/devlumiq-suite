/**
 * Apply missing MySQL tables/columns while Node keeps running.
 * Usage (from repo root, with DATABASE_URL already set or in the app .env):
 *   node scripts/apply-mysql-schema.mjs
 *   node scripts/apply-mysql-schema.mjs ats
 *   node scripts/apply-mysql-schema.mjs hrms
 *   node scripts/apply-mysql-schema.mjs landing
 */
import { createRequire } from 'node:module';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { applyMysqlSchema, parsePrismaMysqlColumns } from './mysql-from-prisma.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

function loadEnvFile(file) {
  if (!existsSync(file)) return;
  for (const raw of readFileSync(file, 'utf8').split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    const eq = line.indexOf('=');
    if (eq < 1) continue;
    const key = line.slice(0, eq).trim();
    let val = line.slice(eq + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (!process.env[key]) process.env[key] = val;
  }
}

async function applyApp(name, appDir, schemaRel) {
  loadEnvFile(join(appDir, '.env.local'));
  loadEnvFile(join(appDir, '.env'));
  const url = process.env.DATABASE_URL || '';
  if (!url.toLowerCase().startsWith('mysql')) {
    console.log(`[${name}] skipped — DATABASE_URL is not mysql`);
    return { skipped: true };
  }
  const schemaPath = join(appDir, schemaRel);
  if (!existsSync(schemaPath)) {
    throw new Error(`[${name}] missing ${schemaRel}`);
  }
  const require = createRequire(join(appDir, 'package.json'));
  const { PrismaClient } = require('@prisma/client');
  const prisma = new PrismaClient();
  try {
    const result = await applyMysqlSchema(prisma, parsePrismaMysqlColumns(readFileSync(schemaPath, 'utf8')));
    console.log(`[${name}] live schema apply complete (added ${result.added} columns, errors ${result.errors})`);
    if (result.errors) process.exitCode = 1;
    return result;
  } finally {
    await prisma.$disconnect().catch(() => undefined);
  }
}

const which = (process.argv[2] || 'all').toLowerCase();
const jobs = [];
if (which === 'all' || which === 'landing') {
  jobs.push(applyApp('landing', root, 'prisma/schema.mysql.prisma'));
}
if (which === 'all' || which === 'ats') {
  jobs.push(applyApp('ats', join(root, 'ats'), 'prisma/schema.mysql.prisma'));
}
if (which === 'all' || which === 'hrms') {
  jobs.push(applyApp('hrms', join(root, 'hrms'), 'prisma/schema.mysql.prisma'));
}
if (!jobs.length) {
  console.error('Usage: node scripts/apply-mysql-schema.mjs [all|landing|ats|hrms]');
  process.exit(1);
}
await Promise.all(jobs);
