import { prisma } from '@/lib/blog-db';
import { dbProviderFromUrl, mysqlPlatformEnsureStatements } from '@/lib/platform-schema-sql';

let ran = false;
let running: Promise<void> | null = null;

export async function ensurePlatformSchema(): Promise<void> {
  if (ran) return;
  if (running) return running;
  running = (async () => {
    const provider = dbProviderFromUrl(process.env.DATABASE_URL);
    if (provider !== 'mysql') {
      ran = true;
      return;
    }
    for (const sql of mysqlPlatformEnsureStatements()) {
      try {
        await prisma.$executeRawUnsafe(sql);
      } catch (err) {
        console.warn('[ensure-platform-schema] skipped', sql.slice(0, 80), err);
      }
    }
    ran = true;
  })();
  try {
    await running;
  } finally {
    running = null;
  }
}
