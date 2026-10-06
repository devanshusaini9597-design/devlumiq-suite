/**
 * Source-level checks for operator login + self-healing MySQL schema.
 * Run: node scripts/test-platform-login.mjs
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

function read(rel) {
  return readFileSync(join(root, rel), 'utf8');
}

const sqlMod = read('src/lib/platform-schema-sql.ts');
assert.match(sqlMod, /lastLoginAt/);
assert.match(sqlMod, /mustChangePassword/);
assert.match(sqlMod, /PlatformUserSession/);
assert.match(sqlMod, /CREATE TABLE IF NOT EXISTS/);
assert.match(sqlMod, /parseLoginIntent/);
assert.match(sqlMod, /operatorLoginAllowed/);

const ensure = read('src/lib/ensure-platform-schema.ts');
assert.match(ensure, /applyMysqlSchema/);
assert.match(ensure, /parsePrismaMysqlColumns/);
assert.match(read('src/lib/mysql-from-prisma.ts'), /SHOW COLUMNS FROM/);

const login = read('src/app/api/platform/login/route.ts');
assert.match(login, /ensurePlatformSchema/);
assert.match(login, /loadUserByEmail/);
assert.match(login, /lastLoginAt skipped/);
assert.match(login, /role !== 'SUPER_ADMIN'/);

const boot = read('src/app/api/platform/bootstrap/route.ts');
assert.match(boot, /ensurePlatformSchema/);

const instr = read('src/instrumentation.ts');
assert.match(instr, /ensurePlatformSchema/);

// Pure function checks (duplicated from TS so Node can run without tsx)
function parseLoginIntent(raw) {
  return raw === 'operator' ? 'operator' : 'workspace';
}
function operatorLoginAllowed(role, intent) {
  if (intent === 'operator') return role === 'SUPER_ADMIN';
  return true;
}
function coerceBool(value) {
  return value === true || value === 1 || value === '1';
}

assert.equal(parseLoginIntent('operator'), 'operator');
assert.equal(parseLoginIntent('workspace'), 'workspace');
assert.equal(parseLoginIntent(undefined), 'workspace');
assert.equal(operatorLoginAllowed('SUPER_ADMIN', 'operator'), true);
assert.equal(operatorLoginAllowed('TENANT_ADMIN', 'operator'), false);
assert.equal(operatorLoginAllowed('SUPER_ADMIN', 'workspace'), true);
assert.equal(coerceBool(1), true);
assert.equal(coerceBool(0), false);

console.log('platform login + schema checks passed');
