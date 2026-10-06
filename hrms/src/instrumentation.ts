/**
 * Next.js Instrumentation — loaded once at server startup.
 * MySQL schema repair also runs on login/health so missing columns do not
 * require another process restart after the new code is loaded.
 */
export async function register() {
  if (process.env.NEXT_RUNTIME === 'edge') return;
  try {
    const { ensureAppMysqlSchema } = await import('@/lib/ensure-app-mysql-schema');
    await ensureAppMysqlSchema();
  } catch (err) {
    console.warn('[instrumentation] mysql schema ensure failed', err);
  }
}
