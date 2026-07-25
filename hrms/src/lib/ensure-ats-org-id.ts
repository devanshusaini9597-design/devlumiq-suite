import { prisma } from '@/lib/prisma';

let ensured = false;
let ensurePromise: Promise<void> | null = null;

function dbProvider(): 'postgresql' | 'mysql' | 'sqlite' {
  const u = (process.env.DATABASE_URL || '').toLowerCase();
  if (u.startsWith('mysql')) return 'mysql';
  if (u.startsWith('file:') || u.startsWith('sqlite')) return 'sqlite';
  return 'postgresql';
}

/**
 * Production DBs may predate Company.atsOrgId. Prisma includes that column on
 * every Company read — add it once so demo login and SSO keep working.
 */
export async function ensureAtsOrgIdColumn(): Promise<void> {
  if (ensured) return;
  if (ensurePromise) return ensurePromise;

  ensurePromise = (async () => {
    const provider = dbProvider();
    try {
      if (provider === 'postgresql') {
        await prisma.$executeRawUnsafe(
          `ALTER TABLE "Company" ADD COLUMN IF NOT EXISTS "atsOrgId" TEXT`,
        );
        await prisma.$executeRawUnsafe(
          `CREATE UNIQUE INDEX IF NOT EXISTS "Company_atsOrgId_key" ON "Company"("atsOrgId")`,
        );
      } else if (provider === 'mysql') {
        const rows = await prisma.$queryRawUnsafe<Array<{ Field: string }>>(
          `SHOW COLUMNS FROM \`Company\` LIKE 'atsOrgId'`,
        );
        if (!rows?.length) {
          await prisma.$executeRawUnsafe(
            `ALTER TABLE \`Company\` ADD COLUMN \`atsOrgId\` VARCHAR(191) NULL`,
          );
          try {
            await prisma.$executeRawUnsafe(
              `CREATE UNIQUE INDEX \`Company_atsOrgId_key\` ON \`Company\`(\`atsOrgId\`)`,
            );
          } catch {
            /* index may already exist */
          }
        }
      } else {
        // SQLite
        try {
          await prisma.$executeRawUnsafe(`ALTER TABLE "Company" ADD COLUMN "atsOrgId" TEXT`);
        } catch {
          /* already exists */
        }
      }
      ensured = true;
    } catch (e) {
      console.warn('[ensureAtsOrgIdColumn]', e);
      // Do not mark ensured — allow a later retry
    } finally {
      ensurePromise = null;
    }
  })();

  return ensurePromise;
}

/** Company fields needed for auth/session — avoids selecting missing columns when possible. */
export const COMPANY_AUTH_SELECT = {
  id: true,
  name: true,
  slug: true,
  isDemo: true,
  mfaRequired: true,
} as const;
