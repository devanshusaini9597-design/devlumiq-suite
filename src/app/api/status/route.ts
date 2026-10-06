import { NextResponse } from 'next/server';
import { ensurePlatformSchema } from '@/lib/ensure-platform-schema';
import { PRODUCTION_URLS, isLocalhostUrl } from '@/lib/platform-urls';

/**
 * Aggregated live status for the public /status page.
 * Probes ATS + HRMS /api/health endpoints.
 */
export async function GET() {
  await ensurePlatformSchema().catch((err) =>
    console.warn('[status] platform schema ensure failed', err),
  );
  const atsRaw = process.env.NEXT_PUBLIC_ATS_URL || '';
  const hrmsRaw = process.env.NEXT_PUBLIC_HRMS_URL || '';
  const atsBase = (atsRaw && !isLocalhostUrl(atsRaw) ? atsRaw : PRODUCTION_URLS.ats).replace(/\/$/, '');
  const hrmsBase = (hrmsRaw && !isLocalhostUrl(hrmsRaw) ? hrmsRaw : PRODUCTION_URLS.hrms).replace(/\/$/, '');

  async function probe(name: string, baseUrl: string) {
    const healthUrl = `${baseUrl}/api/health`;
    const started = Date.now();
    try {
      const res = await fetch(healthUrl, {
        cache: 'no-store',
        signal: AbortSignal.timeout(8000),
      });
      const ms = Date.now() - started;
      let status: 'operational' | 'degraded' | 'down' = 'operational';
      if (!res.ok) status = res.status >= 500 ? 'down' : 'degraded';
      return {
        name,
        url: baseUrl,
        status,
        httpStatus: res.status,
        responseMs: ms,
        checkedAt: new Date().toISOString(),
      };
    } catch {
      return {
        name,
        url: baseUrl,
        status: 'down' as const,
        httpStatus: 0,
        responseMs: Date.now() - started,
        checkedAt: new Date().toISOString(),
      };
    }
  }

  const services = await Promise.all([
    probe('ATS', atsBase),
    probe('HRMS', hrmsBase),
  ]);

  const overall = services.every((s) => s.status === 'operational')
    ? 'operational'
    : services.some((s) => s.status === 'down')
      ? 'down'
      : 'degraded';

  return NextResponse.json({
    overall,
    checkedAt: new Date().toISOString(),
    services,
  });
}
