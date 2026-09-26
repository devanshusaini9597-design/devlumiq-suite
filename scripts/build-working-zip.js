#!/usr/bin/env node
/**
 * Zip current working tree (tracked + untracked source) without secrets.
 */
const { execFileSync, spawnSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const os = require('os');

const root = path.resolve(__dirname, '..');
const outName = process.argv[2] || 'devlumiq-suite-portal.zip';
const outPath = path.resolve(root, outName);

const FORBIDDEN = [
  /(^|\/)\.env$/i,
  /(^|\/)\.env\.(?!example$)[^/]*$/i,
  /(^|\/)\.vercel(\/|$)/i,
  /(^|\/)\.suite-secrets\.json$/i,
  /(^|\/)suite\.config\.json$/i,
  /\.db$/i,
  /(^|\/)node_modules(\/|$)/i,
  /(^|\/)\.next(\/|$)/i,
  /(^|\/)\.git(\/|$)/i,
];

function listFiles() {
  const tracked = execFileSync('git', ['ls-files', '-z'], { cwd: root })
    .toString('utf8')
    .split('\0')
    .filter(Boolean);
  const extra = execFileSync('git', ['ls-files', '-o', '--exclude-standard', '-z'], { cwd: root })
    .toString('utf8')
    .split('\0')
    .filter(Boolean);
  return [...new Set([...tracked, ...extra])]
    .map((s) => s.replace(/\\/g, '/'))
    .filter((e) => !FORBIDDEN.some((re) => re.test(e)));
}

function main() {
  const files = listFiles();
  if (fs.existsSync(outPath)) fs.unlinkSync(outPath);

  const staging = fs.mkdtempSync(path.join(os.tmpdir(), 'dlq-zip-'));
  const prefix = path.join(staging, 'devlumiq-suite');
  for (const rel of files) {
    const src = path.join(root, rel);
    if (!fs.existsSync(src) || fs.statSync(src).isDirectory()) continue;
    const dest = path.join(prefix, rel);
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.copyFileSync(src, dest);
  }

  if (process.platform === 'win32') {
    const destEsc = outPath.replace(/'/g, "''");
    const srcEsc = path.join(prefix, '*').replace(/'/g, "''");
    const ps = `
      Compress-Archive -Path '${srcEsc}' -DestinationPath '${destEsc}' -Force
    `;
    const r = spawnSync('powershell', ['-NoProfile', '-Command', ps], {
      encoding: 'utf8',
      maxBuffer: 64 * 1024 * 1024,
    });
    if (r.status !== 0) {
      console.error(r.stderr || r.stdout);
      process.exit(1);
    }
  } else {
    execFileSync('zip', ['-r', outPath, 'devlumiq-suite'], { cwd: staging, stdio: 'inherit' });
  }

  fs.rmSync(staging, { recursive: true, force: true });
  const sizeMb = (fs.statSync(outPath).size / (1024 * 1024)).toFixed(1);
  console.log(`OK: ${outPath} (${sizeMb} MB, ${files.length} files)`);
}

main();
