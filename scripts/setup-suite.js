#!/usr/bin/env node
/**
 * DevLumiq Suite — One-command plug-and-play setup.
 *
 *   node scripts/setup-suite.js
 *   npm run setup          (from repo root)
 *
 * 1. Loads suite.config.json (copy from suite.config.example.json)
 * 2. Generates shared secrets once (.suite-secrets.json)
 * 3. Writes synced .env files for landing + ATS + HRMS
 * 4. npm install (optional) + setup.js per app
 * 5. Links demo ATS↔HRMS orgs for hire sync
 */
const { execSync } = require('child_process');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const { mergeEnvFile } = require('./env-writer');

const root = path.join(__dirname, '..');
const secretsFile = path.join(root, '.suite-secrets.json');
const configFile = path.join(root, 'suite.config.json');
const configExample = path.join(root, 'suite.config.example.json');

const args = new Set(process.argv.slice(2));
const skipInstall = args.has('--no-install');
const skipLink = args.has('--no-link');

function run(cmd, cwd, label) {
  console.log(`\n➤ ${label}...`);
  try {
    execSync(cmd, { cwd, stdio: 'inherit', shell: true });
    console.log(`  ✓ ${label}`);
  } catch {
    console.error(`  ✗ ${label} — failed`);
    process.exit(1);
  }
}

function loadConfig() {
  if (!fs.existsSync(configFile)) {
    if (fs.existsSync(configExample)) {
      fs.copyFileSync(configExample, configFile);
      console.log('✓ Created suite.config.json from example (edit URLs/DB for production)');
    }
  }
  const raw = fs.readFileSync(configFile, 'utf8');
  return JSON.parse(raw);
}

function loadOrCreateSecrets() {
  if (fs.existsSync(secretsFile)) {
    const existing = JSON.parse(fs.readFileSync(secretsFile, 'utf8'));
    let dirty = false;
    if (!existing.platformInstallId) {
      existing.platformInstallId = crypto.randomBytes(16).toString('hex');
      dirty = true;
    }
    if (dirty) {
      fs.writeFileSync(secretsFile, JSON.stringify(existing, null, 2) + '\n');
      console.log('✓ Added platformInstallId → .suite-secrets.json');
    }
    return existing;
  }
  const secrets = {
    jwtSecret: crypto.randomBytes(48).toString('hex'),
    sessionSecret: crypto.randomBytes(48).toString('hex'),
    platformSessionSecret: crypto.randomBytes(48).toString('hex'),
    platformServiceSecret: crypto.randomBytes(32).toString('hex'),
    hrmsSyncSecret: crypto.randomBytes(32).toString('hex'),
    ssoSharedSecret: crypto.randomBytes(32).toString('hex'),
    superAdminBootstrapSecret: crypto.randomBytes(32).toString('hex'),
    blogAdminPassword: crypto.randomBytes(16).toString('base64url'),
    platformInstallId: crypto.randomBytes(16).toString('hex'),
  };
  fs.writeFileSync(secretsFile, JSON.stringify(secrets, null, 2) + '\n');
  console.log('✓ Generated shared secrets → .suite-secrets.json');
  return secrets;
}

function configureEnvs(config, secrets) {
  const { urls, database, productName } = config;
  const suiteName = productName || 'DevLumiq Suite';
  const atsName = suiteName;
  const hrmsName = suiteName;

  const force = ['DATABASE_URL', 'JWT_SECRET', 'SESSION_SECRET', 'HRMS_SYNC_SECRET', 'SSO_SHARED_SECRET',
    'SUPER_ADMIN_BOOTSTRAP_SECRET', 'NEXT_PUBLIC_APP_URL', 'NEXT_PUBLIC_ATS_URL', 'NEXT_PUBLIC_HRMS_URL',
    'NEXT_PUBLIC_LANDING_URL', 'HRMS_INTERNAL_URL', 'ATS_URL', 'ATS_INTERNAL_URL', 'BLOG_ADMIN_PASSWORD',
    'PLATFORM_SESSION_SECRET', 'PLATFORM_SERVICE_SECRET', 'SESSION_COOKIE_DOMAIN', 'PLATFORM_INSTALL_ID',
    'NEXT_PUBLIC_PRODUCT_NAME', 'NEXT_PUBLIC_SHOW_SOURCE_LANDING', 'NEXT_PUBLIC_SHOW_DEMO_LOGIN', 'ALLOW_DEMO_LOGIN', 'FROM_NAME', 'HRMS_DEFAULT_BILLING_MODE'];

  // Landing
  mergeEnvFile({
    destPath: path.join(root, '.env.local'),
    examplePath: path.join(root, '.env.example'),
    forceKeys: force,
    updates: {
      DATABASE_URL: database.landing,
      NEXT_PUBLIC_ATS_URL: urls.ats,
      NEXT_PUBLIC_HRMS_URL: urls.hrms,
      NEXT_PUBLIC_LANDING_URL: urls.landing,
      NEXT_PUBLIC_PRODUCT_NAME: suiteName,
      NEXT_PUBLIC_SHOW_SOURCE_LANDING: 'false',
      NEXT_PUBLIC_SHOW_DEMO_LOGIN: 'false',
      ALLOW_DEMO_LOGIN: 'false',
      ATS_INTERNAL_URL: urls.ats,
      HRMS_INTERNAL_URL: urls.hrms,
      HRMS_SYNC_SECRET: secrets.hrmsSyncSecret,
      PLATFORM_SERVICE_SECRET: secrets.platformServiceSecret,
      PLATFORM_SESSION_SECRET: secrets.platformSessionSecret,
      JWT_SECRET: secrets.jwtSecret,
      SESSION_SECRET: secrets.sessionSecret,
      SUPER_ADMIN_BOOTSTRAP_SECRET: secrets.superAdminBootstrapSecret,
      SESSION_COOKIE_DOMAIN: config.cookieDomain || '',
      BLOG_ADMIN_PASSWORD: secrets.blogAdminPassword,
      PLATFORM_INSTALL_ID: secrets.platformInstallId,
      // Vendor hub (your sales demo): set PLATFORM_VENDOR_MODE=true on Vercel.
      // Client installs: set PLATFORM_LICENSE_KEY + PLATFORM_VENDOR_HUB_URL instead.
      PLATFORM_VENDOR_MODE: config.vendorMode ? 'true' : 'false',
      PLATFORM_VENDOR_HUB_URL: config.vendorHubUrl || '',
      PLATFORM_LICENSE_KEY: config.licenseKey || '',
    },
  });
  console.log('✓ Landing .env.local');

  // ATS
  mergeEnvFile({
    destPath: path.join(root, 'ats', '.env'),
    examplePath: path.join(root, 'ats', '.env.example'),
    forceKeys: force,
    updates: {
      DATABASE_URL: database.ats,
      JWT_SECRET: secrets.jwtSecret,
      NEXT_PUBLIC_APP_URL: urls.ats,
      NEXT_PUBLIC_PRODUCT_NAME: atsName,
      HRMS_INTERNAL_URL: urls.hrms,
      HRMS_SYNC_SECRET: secrets.hrmsSyncSecret,
      SSO_SHARED_SECRET: secrets.ssoSharedSecret,
      PLATFORM_SERVICE_SECRET: secrets.platformServiceSecret,
      PLATFORM_SESSION_SECRET: secrets.platformSessionSecret,
      NEXT_PUBLIC_LANDING_URL: urls.landing,
      LANDING_URL: urls.landing,
      SUPER_ADMIN_BOOTSTRAP_SECRET: secrets.superAdminBootstrapSecret,
      SESSION_COOKIE_DOMAIN: config.cookieDomain || '',
      FROM_NAME: atsName,
      NEXT_PUBLIC_SHOW_DEMO_LOGIN: 'false',
      ALLOW_DEMO_LOGIN: 'false',
    },
  });
  console.log('✓ ATS .env');

  // HRMS
  mergeEnvFile({
    destPath: path.join(root, 'hrms', '.env'),
    examplePath: path.join(root, 'hrms', '.env.example'),
    forceKeys: force,
    updates: {
      DATABASE_URL: database.hrms,
      SESSION_SECRET: secrets.sessionSecret,
      NEXT_PUBLIC_APP_URL: urls.hrms,
      NEXT_PUBLIC_PRODUCT_NAME: hrmsName,
      ATS_URL: urls.ats,
      HRMS_SYNC_SECRET: secrets.hrmsSyncSecret,
      SSO_SHARED_SECRET: secrets.ssoSharedSecret,
      PLATFORM_SERVICE_SECRET: secrets.platformServiceSecret,
      PLATFORM_SESSION_SECRET: secrets.platformSessionSecret,
      NEXT_PUBLIC_LANDING_URL: urls.landing,
      LANDING_URL: urls.landing,
      SUPER_ADMIN_BOOTSTRAP_SECRET: secrets.superAdminBootstrapSecret,
      SESSION_COOKIE_DOMAIN: config.cookieDomain || '',
      HRMS_DEFAULT_BILLING_MODE: 'SAAS',
      FROM_NAME: hrmsName,
      NEXT_PUBLIC_SHOW_DEMO_LOGIN: 'false',
      ALLOW_DEMO_LOGIN: 'false',
    },
  });
  console.log('✓ HRMS .env');
}

function printDone(config, secrets) {
  const { urls } = config;
  console.log('\n╔══════════════════════════════════════════════════════════╗');
  console.log('║   DevLumiq Suite — Plug & Play setup complete            ║');
  console.log('╠══════════════════════════════════════════════════════════╣');
  console.log(`║   Landing   →  ${urls.landing.padEnd(40)}║`);
  console.log(`║   ATS       →  ${urls.ats.padEnd(40)}║`);
  console.log(`║   HRMS      →  ${urls.hrms.padEnd(40)}║`);
  console.log('╠══════════════════════════════════════════════════════════╣');
  console.log('║   Start (3 terminals):                                   ║');
  console.log('║     npm run dev:landing   (port 3000)                    ║');
  console.log('║     npm run dev:ats       (port 3001)                    ║');
  console.log('║     npm run dev:hrms      (port 3002)                    ║');
  console.log('╠══════════════════════════════════════════════════════════╣');
  console.log('║   Register:              /register → /portal              ║');
  console.log('║   Unified login:         /login                           ║');
  console.log('║   Super Admin:           /setup then /super-admin         ║');
  console.log('║   Blog admin:            /admin/login                       ║');
  console.log(`║   Install ID:            ${String(secrets.platformInstallId || '').slice(0, 16).padEnd(40)}║`);
  console.log('║   Client license: set PLATFORM_LICENSE_KEY + HUB_URL        ║');
  console.log('╠══════════════════════════════════════════════════════════╣');
  console.log('║   Production: edit suite.config.json (MySQL URLs)        ║');
  console.log('║   Then re-run: npm run setup                             ║');
  console.log('╚══════════════════════════════════════════════════════════╝\n');
}

function main() {
  console.log('\n╔══════════════════════════════════════════╗');
  console.log('║   DevLumiq Suite — Plug & Play Setup     ║');
  console.log('╚══════════════════════════════════════════╝\n');

  const config = loadConfig();
  const secrets = loadOrCreateSecrets();
  configureEnvs(config, secrets);

  if (config.installDependencies !== false && !skipInstall) {
    run('npm install', root, 'Install landing dependencies');
    run('npm install', path.join(root, 'ats'), 'Install ATS dependencies');
    run('npm install', path.join(root, 'hrms'), 'Install HRMS dependencies');
  }

  run('node setup.js', path.join(root, 'ats'), 'ATS database setup');
  run('node setup.js', path.join(root, 'hrms'), 'HRMS database setup');
  run('node setup.js', root, 'Landing database setup');

  if (config.linkDemoOrgs !== false && !skipLink) {
    run('node scripts/link-demo-orgs.js', root, 'Link demo ATS ↔ HRMS orgs');
  }

  printDone(config, secrets);
}

main();
