#!/usr/bin/env node
/** Generate schema.sqlite.prisma from schema.prisma for each app */
const fs = require('fs');
const path = require('path');

function makeSqlite(src, dest) {
  let c = fs.readFileSync(src, 'utf8');
  c = c.replace(/provider\s*=\s*"postgresql"/, 'provider = "sqlite"');
  c = c.replace(/\n\s*\/\/[^\n]*directUrl[^\n]*\n/g, '\n');
  c = c.replace(/\n\s*directUrl\s*=.*\n/g, '\n');
  // SQLite has no native Decimal — strip @db.Decimal(...) attributes
  c = c.replace(/\s+@db\.Decimal\([^)]*\)/g, '');
  fs.writeFileSync(dest, c, 'utf8');
  console.log('created', dest);
}

const root = path.join(__dirname, '..');
makeSqlite(path.join(root, 'ats/prisma/schema.prisma'), path.join(root, 'ats/prisma/schema.sqlite.prisma'));
makeSqlite(path.join(root, 'hrms/prisma/schema.prisma'), path.join(root, 'hrms/prisma/schema.sqlite.prisma'));

const landing = path.join(root, 'prisma/schema.prisma');
let lc = fs.readFileSync(landing, 'utf8');
lc = lc.replace(/provider\s*=\s*"postgresql"/, 'provider = "sqlite"');
lc = lc.replace(/\s+@db\.Decimal\([^)]*\)/g, '');
fs.writeFileSync(path.join(root, 'prisma/schema.sqlite.prisma'), lc, 'utf8');
const lm = lc.replace(/provider\s*=\s*"sqlite"/, 'provider = "mysql"');
fs.writeFileSync(path.join(root, 'prisma/schema.mysql.prisma'), lm, 'utf8');
console.log('created landing prisma/schema.sqlite.prisma and schema.mysql.prisma');
