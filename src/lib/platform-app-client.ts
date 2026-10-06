/**
 * Control-plane → product-app service client.
 *
 * The landing Platform Command Center orchestrates cross-app operations by
 * calling the service-secret-protected internal APIs in ATS and HRMS.
 */
import { getAtsInternalUrl, getHrmsInternalUrl } from './platform-urls';

const SERVICE_SECRET = () => process.env.PLATFORM_SERVICE_SECRET || '';

export type TargetApp = 'ATS' | 'HRMS';

function baseUrlFor(app: TargetApp): string {
  return app === 'ATS' ? getAtsInternalUrl() : getHrmsInternalUrl();
}

export interface AppCallResult<T = any> {
  ok: boolean;
  status: number;
  data: T | null;
  error?: string;
}

export async function callAppInternal<T = any>(
  app: TargetApp,
  path: string,
  init: { method?: string; body?: unknown } = {},
): Promise<AppCallResult<T>> {
  const secret = SERVICE_SECRET();
  if (!secret) {
    return { ok: false, status: 500, data: null, error: 'PLATFORM_SERVICE_SECRET not configured' };
  }
  const base = baseUrlFor(app);
  if (!base) {
    return { ok: false, status: 500, data: null, error: `${app} URL not configured` };
  }

  try {
    const res = await fetch(`${base}${path}`, {
      method: init.method ?? 'GET',
      headers: {
        'Content-Type': 'application/json',
        'x-platform-service-secret': secret,
      },
      body: init.body ? JSON.stringify(init.body) : undefined,
      signal: AbortSignal.timeout(12000),
    });
    const data = await res.json().catch(() => null);
    return {
      ok: res.ok,
      status: res.status,
      data,
      error: res.ok ? undefined : data?.error || `${app} responded ${res.status}`,
    };
  } catch (err) {
    return {
      ok: false,
      status: 502,
      data: null,
      error: err instanceof Error ? err.message : `${app} request failed`,
    };
  }
}
