/**
 * Shared Checkr API client — org BYOK aware.
 * Auth: HTTP Basic with API key as username (Checkr standard).
 */
import { resolveCheckrApiKey } from '@/lib/org-credentials';

const CHECKR_API_URL = process.env.CHECKR_API_URL || 'https://api.checkr.com/v1';

export async function checkrFetch(
  organizationId: string | null | undefined,
  endpoint: string,
  options: RequestInit = {},
): Promise<Response> {
  const apiKey = await resolveCheckrApiKey(organizationId);
  if (!apiKey) {
    throw new Error('Checkr is not configured. Add your Checkr API key in Settings → Integrations (or Org API Keys).');
  }
  const basicAuth = Buffer.from(`${apiKey}:`).toString('base64');
  return fetch(`${CHECKR_API_URL}${endpoint.startsWith('/') ? endpoint : `/${endpoint}`}`, {
    ...options,
    headers: {
      Authorization: `Basic ${basicAuth}`,
      'Content-Type': 'application/json',
      ...options.headers,
    },
  });
}

export async function checkrApiJson<T = unknown>(
  organizationId: string | null | undefined,
  endpoint: string,
  options: RequestInit = {},
): Promise<T> {
  const response = await checkrFetch(organizationId, endpoint, options);
  if (!response.ok) {
    const error = (await response.json().catch(() => ({}))) as { message?: string };
    throw new Error(error.message || `Checkr API error: ${response.status}`);
  }
  return response.json() as Promise<T>;
}

export async function testCheckrConnection(
  organizationId: string | null | undefined,
): Promise<{ ok: boolean; error?: string; accountName?: string }> {
  try {
    const data = await checkrApiJson<{ name?: string; uri?: string }>(organizationId, '/account');
    return { ok: true, accountName: data.name || data.uri || 'connected' };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : 'Checkr connection failed' };
  }
}
