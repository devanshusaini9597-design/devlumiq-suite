/**
 * Fail the build if cPanel Prisma engines, SMTP From, or Workflow branding
 * are missing. Run: node scripts/test-production-readiness.mjs
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel) => readFileSync(join(root, rel), 'utf8');

const ENGINE_TARGETS = [
  'rhel-openssl-1.1.x',
  'rhel-openssl-3.0.x',
  'debian-openssl-3.0.x',
  'debian-openssl-1.1.x',
];

for (const rel of [
  'prisma/schema.mysql.prisma',
  'ats/prisma/schema.mysql.prisma',
  'hrms/prisma/schema.mysql.prisma',
]) {
  const schema = read(rel);
  for (const engine of ENGINE_TARGETS) {
    assert.match(schema, new RegExp(engine.replace(/\./g, '\\.')), `${rel} missing binaryTarget ${engine}`);
  }
}

const collect = read('scripts/collect-standalone-deploy.js');
assert.match(collect, /overlayPrismaRuntime/);
assert.match(collect, /rhel-openssl-1\.1\.x/);
assert.match(collect, /node_modules', '\.prisma'/);

for (const rel of ['next.config.mjs', 'ats/next.config.mjs', 'hrms/next.config.mjs']) {
  const cfg = read(rel);
  assert.match(cfg, /\.prisma\/client/, `${rel} must trace Prisma query engines into standalone`);
  assert.match(cfg, /applyNodeBuiltinWebpack/, `${rel} must disable client webpack fs`);
}

const hrmsEmail = read('hrms/src/lib/email.ts');
assert.match(hrmsEmail, /SMTP_FROM/);
assert.doesNotMatch(hrmsEmail, /noreply@devlumiq\.com/);
assert.doesNotMatch(hrmsEmail, /hr\.devlumiq\.com/);

const atsEnv = read('ats/src/lib/env.ts');
assert.doesNotMatch(atsEnv, /noreply@devlumiq\.com/);
assert.match(atsEnv, /SMTP_FROM/);

const platformEmail = read('src/lib/platform-email.ts');
assert.match(platformEmail, /SMTP_FROM/);
assert.doesNotMatch(platformEmail, /noreply@devlumiq\.com/);

for (const rel of ['src/lib/product.ts', 'ats/src/lib/product.ts', 'hrms/src/lib/product.ts']) {
  const product = read(rel);
  assert.match(product, /SUITE_NAME = 'Workflow'/);
  assert.match(product, /supportMailbox/);
  assert.match(product, /support@devlumiq\\.com/);
}

assert.doesNotMatch(read('ats/src/app/(marketing)/contact/page.tsx'), /support@devlumiq\.com/);
assert.doesNotMatch(read('hrms/src/app/sections/Footer.tsx'), /hello@devlumiq\.com/);
assert.doesNotMatch(read('hrms/src/app/sections/Pricing.tsx'), /mailto:support@devlumiq\.com/);
assert.doesNotMatch(read('ats/src/lib/translations.ts'), /support@devlumiq\.com/);
assert.doesNotMatch(read('hrms/src/lib/translations.ts'), /support@devlumiq\.com/);
assert.doesNotMatch(read('src/lib/landing-section-translations.ts'), /support@devlumiq\.com/);
assert.doesNotMatch(read('src/lib/integrations-framework.ts'), /docs\.devlumiq\.com/);
assert.match(read('src/lib/platform-urls.ts'), /isAllowedPublicHost/);
assert.match(read('src/lib/platform-urls.ts'), /getAtsInternalUrl/);

const workflow = read('.github/workflows/build-standalone-linux.yml');
assert.match(workflow, /test-production-readiness\.mjs/);

console.log('production readiness passed (prisma engines, SMTP From, Workflow branding)');
