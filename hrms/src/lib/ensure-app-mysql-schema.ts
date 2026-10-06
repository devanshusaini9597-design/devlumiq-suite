import { prisma } from '@/lib/prisma';
import { applyMysqlSchema, parsePrismaMysqlColumns, readMysqlSchemaText } from '@/lib/mysql-from-prisma';

let ran = false;
let running: Promise<void> | null = null;

function isMysql(url: string | undefined): boolean {
  return (url || '').toLowerCase().startsWith('mysql');
}

/** Adds missing MySQL tables/columns on the live DB. No process restart. */
export async function ensureAppMysqlSchema(opts?: { force?: boolean }): Promise<void> {
  if (opts?.force) ran = false;
  if (ran) return;
  if (running && !opts?.force) return running;
  running = (async () => {
    if (!isMysql(process.env.DATABASE_URL)) {
      ran = true;
      return;
    }
    const text = readMysqlSchemaText();
    if (!text) {
      console.warn('[ensure-app-mysql-schema] schema.mysql.prisma not found (cwd or server.js folder); will retry on next request');
      return;
    }
    const result = await applyMysqlSchema(prisma, parsePrismaMysqlColumns(text));
    if (result.errors === 0) {
      ran = true;
      if (result.added > 0) {
        console.info(`[ensure-app-mysql-schema] added ${result.added} missing column(s) without restart`);
      }
    } else {
      console.warn(`[ensure-app-mysql-schema] ${result.errors} step(s) failed; will retry on next request`);
    }
  })();
  try {
    await running;
  } finally {
    running = null;
  }
}
