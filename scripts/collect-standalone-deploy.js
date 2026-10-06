#!/usr/bin/env node
/**
 * Collect Next.js standalone outputs into deploy-standalone/ for Linux upload.
 * Run after: landing, ats, hrms have been built with output: 'standalone'.
 */
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const outRoot = path.join(root, 'deploy-standalone');

function rmrf(p) {
  fs.rmSync(p, { recursive: true, force: true });
}

function mkdirp(p) {
  fs.mkdirSync(p, { recursive: true });
}

function copyDir(src, dest) {
  if (!fs.existsSync(src)) {
    throw new Error(`Missing: ${src}`);
  }
  mkdirp(dest);
  fs.cpSync(src, dest, { recursive: true });
}

function findServerJs(dir) {
  const direct = path.join(dir, 'server.js');
  if (fs.existsSync(direct)) return dir;
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const e of entries) {
    if (!e.isDirectory()) continue;
    const nested = path.join(dir, e.name, 'server.js');
    if (fs.existsSync(nested)) return path.join(dir, e.name);
  }
  return dir;
}

function hasRhelEngine(dir) {
  if (!fs.existsSync(dir)) return false;
  return fs.readdirSync(dir).some((f) => f.includes('rhel-openssl-1.1.x') && f.endsWith('.node'));
}

function overlayPrismaRuntime(appRoot, dest) {
  const pairs = [
    [path.join(appRoot, 'node_modules', '.prisma'), path.join(dest, 'node_modules', '.prisma')],
    [path.join(appRoot, 'node_modules', '@prisma', 'client'), path.join(dest, 'node_modules', '@prisma', 'client')],
    [path.join(appRoot, 'src', 'generated', 'prisma'), path.join(dest, 'src', 'generated', 'prisma')],
  ];
  for (const [src, d] of pairs) {
    if (!fs.existsSync(src)) continue;
    mkdirp(path.dirname(d));
    fs.cpSync(src, d, { recursive: true });
    console.log(`[collect] prisma runtime ${path.relative(root, src)} → ${path.relative(outRoot, d)}`);
  }
  const engineDirs = [
    path.join(dest, 'node_modules', '.prisma', 'client'),
    path.join(dest, 'src', 'generated', 'prisma'),
  ];
  const prismaDir = path.join(dest, 'prisma');
  mkdirp(prismaDir);
  for (const dir of engineDirs) {
    if (!fs.existsSync(dir)) continue;
    for (const f of fs.readdirSync(dir)) {
      if (!f.includes('libquery_engine') || !f.endsWith('.node')) continue;
      fs.copyFileSync(path.join(dir, f), path.join(prismaDir, f));
    }
  }
  const ok = engineDirs.some((dir) => hasRhelEngine(dir));
  if (!ok) {
    throw new Error(
      `CloudLinux Prisma engine missing after collect (${path.relative(root, dest)}). Need libquery_engine-rhel-openssl-1.1.x.so.node`,
    );
  }
}

function collectApp(name, standaloneSrc, staticSrc, publicSrc) {
  const dest = path.join(outRoot, name);
  console.log(`[collect] ${name} from ${standaloneSrc}`);
  copyDir(standaloneSrc, dest);
  const serverDir = findServerJs(dest);
  const staticDest = path.join(serverDir, '.next', 'static');
  mkdirp(path.join(serverDir, '.next'));
  copyDir(staticSrc, staticDest);
  if (fs.existsSync(publicSrc)) {
    copyDir(publicSrc, path.join(serverDir, 'public'));
  }
  // If Next nested server under a subfolder, flatten for simpler start scripts
  if (serverDir !== dest) {
    const tmp = dest + '.__flat';
    rmrf(tmp);
    fs.renameSync(serverDir, tmp);
    rmrf(dest);
    fs.renameSync(tmp, dest);
  }
  if (!fs.existsSync(path.join(dest, 'server.js'))) {
    throw new Error(`No server.js after collect for ${name}`);
  }
  overlayPrismaRuntime(appRootByName[name], dest);
  const schemaSrc = schemaByApp[name];
  if (schemaSrc && fs.existsSync(schemaSrc)) {
    const schemaDestDir = path.join(dest, 'prisma');
    mkdirp(schemaDestDir);
    fs.copyFileSync(schemaSrc, path.join(schemaDestDir, 'schema.mysql.prisma'));
    fs.copyFileSync(schemaSrc, path.join(dest, 'schema.mysql.prisma'));
  }
}

const schemaByApp = {
  landing: path.join(root, 'prisma', 'schema.mysql.prisma'),
  ats: path.join(root, 'ats', 'prisma', 'schema.mysql.prisma'),
  hrms: path.join(root, 'hrms', 'prisma', 'schema.mysql.prisma'),
};

const appRootByName = {
  landing: root,
  ats: path.join(root, 'ats'),
  hrms: path.join(root, 'hrms'),
};

rmrf(outRoot);
mkdirp(outRoot);

collectApp(
  'landing',
  path.join(root, '.next', 'standalone'),
  path.join(root, '.next', 'static'),
  path.join(root, 'public')
);

collectApp(
  'ats',
  path.join(root, 'ats', '.next', 'standalone'),
  path.join(root, 'ats', '.next', 'static'),
  path.join(root, 'ats', 'public')
);

collectApp(
  'hrms',
  path.join(root, 'hrms', '.next', 'standalone'),
  path.join(root, 'hrms', '.next', 'static'),
  path.join(root, 'hrms', 'public')
);

const startSh = path.join(root, 'scripts', 'standalone-server', 'start-all.sh');
const readme = path.join(root, 'scripts', 'standalone-server', 'README-UPLOAD.txt');
fs.copyFileSync(startSh, path.join(outRoot, 'start-all.sh'));
fs.copyFileSync(readme, path.join(outRoot, 'README-UPLOAD.txt'));
try {
  fs.chmodSync(path.join(outRoot, 'start-all.sh'), 0o755);
} catch (_) {}

console.log(`[collect] Done → ${outRoot}`);
