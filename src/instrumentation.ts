export async function register() {
  if (process.env.NEXT_RUNTIME === 'edge') return;
  try {
    const { ensurePlatformSchema } = await import('@/lib/ensure-platform-schema');
    await ensurePlatformSchema();
  } catch (err) {
    console.warn('[instrumentation] platform schema ensure failed', err);
  }
}
