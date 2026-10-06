import { prisma } from '@/lib/blog-db';
import { applyMysqlSchema, parsePrismaMysqlColumns, readMysqlSchemaText } from '@/lib/mysql-from-prisma';
import { dbProviderFromUrl, MYSQL_LANDING_COLUMNS } from '@/lib/platform-schema-sql';

let ran = false;
let running: Promise<void> | null = null;

function loadLandingColumns() {
  const text = readMysqlSchemaText();
  if (text) return parsePrismaMysqlColumns(text);
  return MYSQL_LANDING_COLUMNS;
}

/** Adds missing MySQL tables/columns on the live DB. No process restart. */
export async function ensurePlatformSchema(opts?: { force?: boolean }): Promise<void> {
  if (opts?.force) ran = false;
  if (ran) return;
  if (running && !opts?.force) return running;
  running = (async () => {
    const provider = dbProviderFromUrl(process.env.DATABASE_URL);
    if (provider !== 'mysql') {
      ran = true;
      return;
    }
    const result = await applyMysqlSchema(prisma, loadLandingColumns());
    if (result.errors === 0) {
      ran = true;
      if (result.added > 0) {
        console.info(`[ensure-platform-schema] added ${result.added} missing column(s) without restart`);
      }
    } else {
      console.warn(`[ensure-platform-schema] ${result.errors} step(s) failed; will retry on next request`);
    }
  })();
  try {
    await running;
  } finally {
    running = null;
  }
}
