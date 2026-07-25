#!/usr/bin/env node
/**
 * Sync schema.mysql.prisma and schema.sqlite.prisma from schema.prisma.
 * Keeps multi-DB variants in lockstep after additive merges.
 */
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..', 'prisma');
const pgPath = path.join(root, 'schema.prisma');
const pg = fs.readFileSync(pgPath, 'utf8');

function swapProvider(src, provider) {
  return src.replace(
    /datasource db \{\s*\n\s*provider = "postgresql"/,
    `datasource db {\n  provider = "${provider}"`,
  );
}

const mysql = swapProvider(pg, 'mysql');
fs.writeFileSync(path.join(root, 'schema.mysql.prisma'), mysql);

let sqlite = swapProvider(pg, 'sqlite');
sqlite = sqlite.replace(/ @db\.Decimal\(\d+\s*,\s*\d+\)/g, '');
fs.writeFileSync(path.join(root, 'schema.sqlite.prisma'), sqlite);

const checks = ['ProctoringSession', 'TalentPool', 'MessageChannel', 'InterviewTranscript', 'PushSubscription', 'SsoProvider', 'TenantModule', 'mfaRequired', 'EmailSuppression', 'UsageMeter', 'deletedAt'];
for (const c of checks) {
  if (!mysql.includes(c) || !sqlite.includes(c)) {
    console.error(`[sync-schema] Missing ${c} in a variant`);
    process.exit(1);
  }
}
if (sqlite.includes('@db.Decimal')) {
  console.error('[sync-schema] SQLite still has @db.Decimal');
  process.exit(1);
}

console.log('[sync-schema] Wrote schema.mysql.prisma + schema.sqlite.prisma from schema.prisma');
