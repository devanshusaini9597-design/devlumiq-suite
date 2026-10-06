/**
 * Security + encryption contracts: cookies, AES-GCM, Host/open-redirect,
 * webpack client fs isolation, production URLs, headers.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'node:crypto';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel) => readFileSync(join(root, rel), 'utf8');

for (const rel of [
  'src/lib/mysql-from-prisma.ts',
  'ats/src/lib/mysql-from-prisma.ts',
  'hrms/src/lib/mysql-from-prisma.ts',
]) {
  const src = read(rel);
  assert.doesNotMatch(src, /from ['"]node:fs['"]/, `${rel} must not import node:fs (landing webpack)`);
  assert.doesNotMatch(src, /from ['"]node:path['"]/, `${rel} must not import node:path`);
  assert.match(src, /from ['"]fs['"]/, `${rel} should import fs`);
}

assert.match(read('webpack-node-builtins.mjs'), /webpack-empty\.cjs/);
assert.match(read('webpack-node-builtins.mjs'), /commonjs/);
assert.match(read('webpack-empty.cjs'), /existsSync/);
for (const rel of ['next.config.mjs', 'ats/next.config.mjs', 'hrms/next.config.mjs']) {
  const cfg = read(rel);
  assert.match(cfg, /applyNodeBuiltinWebpack/, `${rel} must keep Node fs off the client bundle`);
}

const landingUrls = read('src/lib/platform-urls.ts');
assert.match(landingUrls, /https:\/\/workflow\.mk/);
assert.match(landingUrls, /https:\/\/ats\.workflow\.mk/);
assert.match(landingUrls, /https:\/\/hr\.workflow\.mk/);
assert.match(landingUrls, /isAllowedPublicHost/);
assert.match(landingUrls, /isLocalhostUrl/);
assert.doesNotMatch(
  landingUrls.slice(0, landingUrls.indexOf('export function')),
  /localhost/,
  'PRODUCTION_URLS must not use localhost',
);

for (const rel of ['ats/src/lib/platform-urls.ts', 'hrms/src/lib/platform-urls.ts']) {
  const src = read(rel);
  assert.match(src, /ats\.workflow\.mk/);
  assert.match(src, /hr\.workflow\.mk/);
  assert.doesNotMatch(src, /http:\/\/localhost/);
}

const atsAuth = read('ats/src/lib/auth.ts');
assert.match(atsAuth, /httpOnly:\s*true/);
assert.match(atsAuth, /secure:\s*process\.env\.NODE_ENV === ['"]production['"]/);
assert.match(atsAuth, /sameSite:\s*['"]lax['"]/);

const atsLogin = read('ats/src/app/api/auth/login/route.ts');
assert.match(atsLogin, /sessionCookieOptions/);
assert.match(atsLogin, /httpOnly:\s*true/);

const hrmsLogin = read('hrms/src/app/api/auth/login/route.ts');
assert.match(hrmsLogin, /httpOnly:\s*true/);
assert.match(hrmsLogin, /secure:\s*process\.env\.NODE_ENV === ['"]production['"]/);

for (const rel of ['ats/src/lib/encryption.ts', 'hrms/src/lib/encryption.ts']) {
  const src = read(rel);
  assert.match(src, /aes-256-gcm/);
  assert.match(src, /createCipheriv/);
  assert.match(src, /getAuthTag/);
  assert.match(src, /setAuthTag/);
  assert.match(src, /createHash\('sha256'\)/);
}

const hrmsCreds = read('hrms/src/lib/company-credentials.ts');
assert.match(hrmsCreds, /ENC_PREFIX/);
assert.match(hrmsCreds, /encrypt\(/);
assert.match(hrmsCreds, /Never store credentials in plaintext/);

for (const rel of ['next.config.mjs', 'ats/next.config.mjs', 'hrms/next.config.mjs']) {
  const cfg = read(rel);
  assert.match(cfg, /X-Frame-Options/, `${rel} missing clickjacking header`);
  assert.match(cfg, /X-Content-Type-Options/, `${rel} missing nosniff`);
}

assert.match(read('ats/next.config.mjs'), /Strict-Transport-Security/);
assert.match(read('hrms/next.config.mjs'), /Strict-Transport-Security/);

const atsSafe = read('ats/src/lib/safe-redirect.ts');
assert.match(atsSafe, /safeInternalPath/);
assert.match(atsSafe, /startsWith\('\/'\)/);

const hrmsSafe = read('hrms/src/lib/safe-redirect.ts');
assert.match(hrmsSafe, /safeInternalPath/);

const jwt = process.env.JWT_SECRET || 'x'.repeat(40);
const key = createHash('sha256').update(`workflow-aes-256-gcm:${jwt}`).digest();
const iv = randomBytes(12);
const cipher = createCipheriv('aes-256-gcm', key, iv);
const enc = Buffer.concat([cipher.update('secret-token', 'utf8'), cipher.final()]);
const tag = cipher.getAuthTag();
const packed = Buffer.concat([iv, enc, tag]);
const decipher = createDecipheriv('aes-256-gcm', key, iv);
decipher.setAuthTag(tag);
const out = decipher.update(packed.subarray(12, packed.length - 16)) + decipher.final('utf8');
assert.equal(out, 'secret-token');

console.log('security contracts passed (cookies, AES-256-GCM, webpack fs, production hosts, headers)');
