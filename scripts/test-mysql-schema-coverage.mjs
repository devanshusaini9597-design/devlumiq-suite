/**
 * Fail if Prisma MySQL scalars are not covered by boot repair, or if ATS/HRMS
 * are not wired to run that repair. Run: node scripts/test-mysql-schema-coverage.mjs
 */
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  alterColumnDef,
  createTableSql,
  extractTsColumnMap,
  missingColumns,
  parsePrismaMysqlColumns,
} from './mysql-from-prisma.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel) => readFileSync(join(root, rel), 'utf8');

function countFields(map) {
  return Object.values(map).reduce((n, cols) => n + Object.keys(cols).length, 0);
}

const landingPrisma = parsePrismaMysqlColumns(read('prisma/schema.mysql.prisma'));
const landingMap = extractTsColumnMap(read('src/lib/platform-schema-sql.ts'));
const landingMissing = missingColumns(landingPrisma, landingMap);
assert.deepEqual(landingMissing, [], `landing MYSQL_LANDING_COLUMNS missing: ${landingMissing.join(', ')}`);

const ensureLanding = read('src/lib/ensure-platform-schema.ts');
assert.match(ensureLanding, /applyMysqlSchema/);
assert.match(ensureLanding, /SHOW COLUMNS|parsePrismaMysqlColumns/);

const applySrc = read('src/lib/mysql-from-prisma.ts');
assert.match(applySrc, /SHOW COLUMNS FROM/);
assert.match(applySrc, /ADD COLUMN/);
assert.match(applySrc, /CREATE TABLE IF NOT EXISTS/);

const atsPrisma = parsePrismaMysqlColumns(read('ats/prisma/schema.mysql.prisma'));
const hrmsPrisma = parsePrismaMysqlColumns(read('hrms/prisma/schema.mysql.prisma'));
assert.ok(atsPrisma.User?.email, 'ATS User.email not parsed');
assert.ok(atsPrisma.User?.lastLoginAt, 'ATS User.lastLoginAt not parsed');
assert.ok(hrmsPrisma.Company?.atsOrgId, 'HRMS Company.atsOrgId not parsed');
assert.ok(hrmsPrisma.AuthUser?.email, 'HRMS AuthUser.email not parsed');

for (const app of ['ats', 'hrms']) {
  const ensure = read(`${app}/src/lib/ensure-app-mysql-schema.ts`);
  assert.match(ensure, /parsePrismaMysqlColumns/);
  assert.match(ensure, /applyMysqlSchema/);
  const instr = read(`${app}/src/instrumentation.ts`);
  assert.match(instr, /ensureAppMysqlSchema/);
  const login = read(`${app}/src/app/api/auth/login/route.ts`);
  assert.match(login, /ensureAppMysqlSchema/);
  const nextCfg = read(`${app}/next.config.mjs`);
  assert.match(nextCfg, /schema\.mysql\.prisma/);
}

const landingNext = read('next.config.mjs');
assert.match(landingNext, /schema\.mysql\.prisma/);

const collect = read('scripts/collect-standalone-deploy.js');
assert.match(collect, /schema\.mysql\.prisma/);
const docker = read('Dockerfile.standalone');
assert.match(docker, /schema\.mysql\.prisma/);

const workflow = read('.github/workflows/build-standalone-linux.yml');
assert.match(workflow, /test-mysql-schema-coverage\.mjs/);

console.log(
  `mysql schema coverage passed (landing ${Object.keys(landingPrisma).length} models/${countFields(landingPrisma)} fields, ats ${Object.keys(atsPrisma).length}/${countFields(atsPrisma)}, hrms ${Object.keys(hrmsPrisma).length}/${countFields(hrmsPrisma)})`,
);

assert.equal(existsSync(join(root, 'scripts/mysql-from-prisma.mjs')), true);
assert.equal(existsSync(join(root, 'scripts/apply-mysql-schema.mjs')), true);
assert.match(read('ats/src/lib/ensure-app-mysql-schema.ts'), /will retry on next request/);
assert.match(read('src/lib/ensure-platform-schema.ts'), /result\.errors === 0/);
assert.match(read('src/lib/mysql-from-prisma.ts'), /findMysqlSchemaFile/);
assert.match(read('ats/src/app/api/auth/login/route.ts'), /isMysqlSchemaGapError/);
assert.match(read('hrms/src/app/api/auth/login/route.ts'), /isMysqlSchemaGapError/);
assert.match(read('src/app/api/register-bundle/route.ts'), /ensurePlatformSchema/);

assert.match(alterColumnDef('VARCHAR(191) NOT NULL'), /DEFAULT ''/);
assert.match(alterColumnDef('INT NOT NULL'), /DEFAULT 0/);
assert.match(alterColumnDef('DATETIME(3) NOT NULL'), /CURRENT_TIMESTAMP/);
assert.equal(alterColumnDef('TINYINT(1) NULL'), 'TINYINT(1) NULL');
assert.match(createTableSql('User', { id: 'VARCHAR(191) NOT NULL', email: 'VARCHAR(191) NOT NULL' }), /CREATE TABLE IF NOT EXISTS `User`/);

const sample = `
model User {
  id        String   @id
  email     String
  lastLoginAt DateTime?
  mustChangePassword Boolean @default(false)
}
`;
const parsed = parsePrismaMysqlColumns(sample);
assert.equal(parsed.User.email, 'VARCHAR(191) NOT NULL');
assert.equal(parsed.User.lastLoginAt, 'DATETIME(3) NULL');
assert.match(parsed.User.mustChangePassword, /TINYINT\(1\) NOT NULL DEFAULT 0/);
