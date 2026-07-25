#!/usr/bin/env node
/**
 * Build a Codester/release zip from git-tracked files only.
 *
 * Uses `git archive` so gitignored secrets (.env*, .vercel/, *.db, etc.)
 * cannot leak into the package — unlike Compress-Archive / folder copy.
 *
 * Usage (from repo root):
 *   node scripts/build-codester-zip.js
 *   node scripts/build-codester-zip.js --out my-release.zip
 */
const { execFileSync, spawnSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const args = process.argv.slice(2);
const outIdx = args.indexOf('--out');
const outName =
  (outIdx >= 0 && args[outIdx + 1]) || 'devlumiq-suite-codester.zip';
const outPath = path.resolve(root, outName);

const FORBIDDEN = [
  /(^|\/)\.env$/i,
  /(^|\/)\.env\.(?!example$)[^/]*$/i, // .env.local, .env.production.local, etc. — keep .env.example
  /(^|\/)\.vercel(\/|$)/i,
  /(^|\/)\.suite-secrets\.json$/i,
  /(^|\/)suite\.config\.json$/i,
  /\.db$/i,
  /(^|\/)node_modules(\/|$)/i,
  /(^|\/)\.next(\/|$)/i,
];

function listZipEntries(zipFile) {
  // Prefer git's own listing of what would be archived
  const listed = execFileSync(
    'git',
    ['ls-files', '-z'],
    { cwd: root, encoding: 'buffer', maxBuffer: 64 * 1024 * 1024 },
  );
  return listed
    .toString('utf8')
    .split('\0')
    .map((s) => s.replace(/\\/g, '/'))
    .filter(Boolean);
}

function assertNoSecrets(entries) {
  const bad = entries.filter((e) => FORBIDDEN.some((re) => re.test(e)));
  if (bad.length) {
    console.error('\nRefusing to ship — secret/artifact paths are git-tracked:\n');
    for (const b of bad.slice(0, 40)) console.error('  -', b);
    if (bad.length > 40) console.error(`  ... and ${bad.length - 40} more`);
    console.error(
      '\nRemove them from the index (git rm --cached) and keep them gitignored.\n',
    );
    process.exit(1);
  }
}

function main() {
  process.chdir(root);

  // Ensure we're in a git repo
  try {
    execFileSync('git', ['rev-parse', '--is-inside-work-tree'], {
      stdio: 'pipe',
    });
  } catch {
    console.error('Not a git repository — cannot safely build release zip.');
    process.exit(1);
  }

  const entries = listZipEntries();
  assertNoSecrets(entries);

  if (fs.existsSync(outPath)) fs.unlinkSync(outPath);

  // git archive only includes tracked files → respects .gitignore for untracked secrets
  execFileSync(
    'git',
    [
      'archive',
      '--format=zip',
      '--prefix=devlumiq-suite/',
      `-o`,
      outPath,
      'HEAD',
    ],
    { cwd: root, stdio: 'inherit' },
  );

  // Post-check: unzip listing via PowerShell on Windows, or unzip -l elsewhere
  let zipListing = '';
  if (process.platform === 'win32') {
    const ps = `
      Add-Type -AssemblyName System.IO.Compression.FileSystem;
      [IO.Compression.ZipFile]::OpenRead('${outPath.replace(/'/g, "''")}').Entries |
        ForEach-Object { $_.FullName }
    `;
    const r = spawnSync('powershell', ['-NoProfile', '-Command', ps], {
      encoding: 'utf8',
      maxBuffer: 64 * 1024 * 1024,
    });
    zipListing = r.stdout || '';
    if (r.status !== 0) {
      console.warn('Warning: could not verify zip contents:', r.stderr);
    }
  } else {
    const r = spawnSync('unzip', ['-Z1', outPath], {
      encoding: 'utf8',
      maxBuffer: 64 * 1024 * 1024,
    });
    zipListing = r.stdout || '';
  }

  const zipEntries = zipListing
    .split(/\r?\n/)
    .map((s) => s.replace(/\\/g, '/').replace(/^devlumiq-suite\//, ''))
    .filter(Boolean);

  const leaked = zipEntries.filter((e) => FORBIDDEN.some((re) => re.test(e)));
  if (leaked.length) {
    console.error('\nFATAL: zip contains forbidden paths — deleting archive:\n');
    for (const l of leaked) console.error('  -', l);
    try {
      fs.unlinkSync(outPath);
    } catch {}
    process.exit(1);
  }

  const sizeMb = (fs.statSync(outPath).size / (1024 * 1024)).toFixed(1);
  console.log(`\nOK: wrote ${outPath} (${sizeMb} MB, ${zipEntries.length} entries)`);
  console.log('Verified: no .env / .vercel / secret files in archive.\n');
  console.log(
    'REMINDER: If a previous zip already leaked secrets, rotate JWT_SECRET,',
  );
  console.log(
    'SESSION_SECRET, HRMS_SYNC_SECRET, SSO_SHARED_SECRET, SUPER_ADMIN_BOOTSTRAP_SECRET,',
  );
  console.log('DB passwords, and any Vercel OIDC tokens in production now.\n');
}

main();
