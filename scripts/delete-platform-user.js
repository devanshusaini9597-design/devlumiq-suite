/**
 * One-shot: delete PlatformUser by email so /setup can be used again.
 * Usage: node scripts/delete-platform-user.js
 * Loads DATABASE_URL from .vercel/.env.production.local (never prints it).
 */
const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');

function loadEnv(filePath) {
  const t = fs.readFileSync(filePath, 'utf8');
  for (const line of t.split(/\r?\n/)) {
    if (!line || line.startsWith('#')) continue;
    const i = line.indexOf('=');
    if (i < 0) continue;
    const k = line.slice(0, i);
    let v = line.slice(i + 1);
    if (
      (v.startsWith('"') && v.endsWith('"')) ||
      (v.startsWith("'") && v.endsWith("'"))
    ) {
      v = v.slice(1, -1);
    }
    if (!process.env[k]) process.env[k] = v;
  }
}

const envFile = path.join(__dirname, '..', '.vercel', '.env.production.local');
if (!fs.existsSync(envFile)) {
  console.error('Missing .vercel/.env.production.local — run a vercel pull/deploy first.');
  process.exit(1);
}
loadEnv(envFile);

const url = process.env.DATABASE_URL || '';
if (!url) {
  console.error('DATABASE_URL is empty');
  process.exit(1);
}

const email = (process.argv[2] || 'devanshusaini72@gmail.com').toLowerCase().trim();
const mode = (process.argv[3] || 'delete').toLowerCase(); // delete | reset
const newPassword = process.argv[4] || 'DevLumiq@Reset2026!';

async function main() {
  // Use generated landing client
  const { PrismaClient } = require('../src/generated/prisma');
  const prisma = new PrismaClient();
  try {
    const user = await prisma.platformUser.findUnique({
      where: { email },
      select: { id: true, email: true, name: true, role: true, platformTenantId: true },
    });
    if (!user) {
      console.log('No PlatformUser found for', email);
      const admins = await prisma.platformUser.findMany({
        where: { role: 'SUPER_ADMIN' },
        select: { email: true, name: true },
      });
      console.log('Existing SUPER_ADMIN emails:', admins.map((a) => a.email));
      return;
    }
    console.log('Found:', user.email, user.role, user.name);

    if (mode === 'reset') {
      const passwordHash = await bcrypt.hash(newPassword, 12);
      await prisma.platformUser.update({
        where: { id: user.id },
        data: { passwordHash },
      });
      console.log('Password reset OK for', email);
      console.log('New password:', newPassword);
      return;
    }

    // delete mode — remove operator so /setup works again
    await prisma.platformUser.delete({ where: { id: user.id } });
    console.log('Deleted PlatformUser', email);

    const remaining = await prisma.platformUser.count({ where: { role: 'SUPER_ADMIN' } });
    console.log('Remaining SUPER_ADMIN count:', remaining);
    if (remaining === 0) {
      console.log('You can now open /setup and create a fresh platform operator.');
    }
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((e) => {
  console.error('FAILED:', e.message);
  process.exit(1);
});
