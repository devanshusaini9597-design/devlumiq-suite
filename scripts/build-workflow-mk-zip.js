#!/usr/bin/env node
/**
 * Build a clean Workflow.mk product zip from the current working tree
 * (tracked + untracked source), excluding secrets and build artifacts.
 */
const { execFileSync, spawnSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const os = require('os');

const root = path.resolve(__dirname, '..');
const outPath = path.resolve('c:/Users/hp/Downloads/Workflow-MK-Suite.zip');
const folderName = 'Workflow-MK-Suite';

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
  /(^|\/)\.cursor(\/|$)/i,
  /\.zip$/i,
  /\.tsbuildinfo$/i,
  /(^|\/)next-env\.d\.ts$/i,
  /(^|\/)agent-transcripts(\/|$)/i,
];

function listFiles() {
  const tracked = execFileSync('git', ['ls-files', '-z'], { cwd: root })
    .toString('utf8')
    .split('\0')
    .filter(Boolean);
  const extra = execFileSync('git', ['ls-files', '-o', '--exclude-standard', '-z'], {
    cwd: root,
  })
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

  const staging = fs.mkdtempSync(path.join(os.tmpdir(), 'wmk-zip-'));
  const prefix = path.join(staging, folderName);
  let copied = 0;
  for (const rel of files) {
    const src = path.join(root, rel);
    if (!fs.existsSync(src) || fs.statSync(src).isDirectory()) continue;
    const dest = path.join(prefix, rel);
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.copyFileSync(src, dest);
    copied++;
  }

  // Compress the folder itself so zip root is Workflow-MK-Suite/
  const destEsc = outPath.replace(/'/g, "''");
  const srcEsc = prefix.replace(/'/g, "''");
  const ps = `Compress-Archive -Path '${srcEsc}' -DestinationPath '${destEsc}' -Force`;
  const r = spawnSync('powershell', ['-NoProfile', '-Command', ps], {
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
  });
  if (r.status !== 0) {
    console.error(r.stderr || r.stdout);
    process.exit(1);
  }

  // Verify no secrets leaked
  const listPs = `
    Add-Type -AssemblyName System.IO.Compression.FileSystem;
    [IO.Compression.ZipFile]::OpenRead('${destEsc}').Entries | ForEach-Object { $_.FullName }
  `;
  const list = spawnSync('powershell', ['-NoProfile', '-Command', listPs], {
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
  });
  const entries = (list.stdout || '')
    .split(/\r?\n/)
    .map((s) => s.replace(/\\/g, '/'))
    .filter(Boolean);
  const leaked = entries.filter((e) =>
    FORBIDDEN.some((re) => re.test(e.replace(/^Workflow-MK-Suite\//, ''))),
  );
  if (leaked.length) {
    console.error('FATAL: forbidden paths in zip:');
    leaked.slice(0, 20).forEach((l) => console.error(' ', l));
    try {
      fs.unlinkSync(outPath);
    } catch {}
    process.exit(1);
  }

  fs.rmSync(staging, { recursive: true, force: true });
  const sizeMb = (fs.statSync(outPath).size / (1024 * 1024)).toFixed(1);
  console.log(`OK: ${outPath}`);
  console.log(`Size: ${sizeMb} MB`);
  console.log(`Files copied: ${copied}`);
  console.log(`Zip entries: ${entries.length}`);
  console.log(`Root folder: ${folderName}/`);
  console.log('Verified: no .env / secrets / node_modules / .next');
}

main();
