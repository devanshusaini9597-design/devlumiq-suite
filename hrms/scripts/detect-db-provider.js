#!/usr/bin/env node
/**
 * Select Prisma schema from DATABASE_URL before generate/build.
 * Supports: postgresql | mysql | sqlite
 */
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');

function loadEnvFile(filePath) {
  if (!fs.existsSync(filePath)) return;
  for (const line of fs.readFileSync(filePath, 'utf8').split('\n')) {
    const m = line.match(/^\s*DATABASE_URL\s*=\s*["']?([^"'\s#]+)["']?/);
    if (m && !process.env.DATABASE_URL) process.env.DATABASE_URL = m[1];
  }
}

loadEnvFile(path.join(root, '.env'));
loadEnvFile(path.join(root, '.env.local'));

function detectProvider(url) {
  const u = (url || '').toLowerCase();
  if (u.startsWith('mysql://') || u.startsWith('mysql2://')) return 'mysql';
  if (u.startsWith('file:') || u.startsWith('sqlite:')) return 'sqlite';
  if (u.startsWith('postgresql://') || u.startsWith('postgres://')) return 'postgresql';
  return 'postgresql';
}

const provider = detectProvider(process.env.DATABASE_URL);
const SCHEMA_MAP = {
  mysql: 'prisma/schema.mysql.prisma',
  sqlite: 'prisma/schema.sqlite.prisma',
  postgresql: null,
};

const pkgPath = path.join(root, 'package.json');
const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
pkg.prisma = pkg.prisma || {};

const schemaRel = SCHEMA_MAP[provider];
if (schemaRel) {
  const schemaAbs = path.join(root, schemaRel);
  if (!fs.existsSync(schemaAbs)) {
    console.error(`[db] Missing schema for ${provider}: ${schemaRel}`);
    process.exit(1);
  }
  pkg.prisma.schema = schemaRel;
} else {
  delete pkg.prisma.schema;
}

fs.writeFileSync(pkgPath, JSON.stringify(pkg, null, 2) + '\n');
console.log(`[db] DevLumiq Suite → ${provider} (${schemaRel || 'prisma/schema.prisma'})`);
