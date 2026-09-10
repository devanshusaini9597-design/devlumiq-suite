/**
 * Ensure IntegrationConfig access tokens are fresh before API calls.
 */
import { prisma } from '@/lib/prisma';
import { encryptSecret, revealSecret } from '@/lib/company-credentials';
import { OAUTH_PROVIDERS, getOAuthCredentials, type OrgOAuthProvider } from './oauth-providers';

type ConfigRow = {
  id: string;
  accessToken: string | null;
  refreshToken: string | null;
  metadata: unknown;
  enabled: boolean;
};

function expiresAtFromMeta(metadata: unknown): Date | null {
  if (!metadata || typeof metadata !== 'object') return null;
  const exp = (metadata as { expiresAt?: string }).expiresAt;
  if (!exp) return null;
  const d = new Date(exp);
  return Number.isNaN(d.getTime()) ? null : d;
}

/** Returns a valid access token, refreshing if within 2 minutes of expiry. */
export async function ensureFreshAccessToken(
  companyId: string,
  provider: OrgOAuthProvider | string,
): Promise<{ token: string; config: ConfigRow } | { error: string }> {
  const config = await prisma.integrationConfig.findUnique({
    where: {
      companyId_provider: { companyId, provider },
    },
  });

  const plainAccess = revealSecret(config?.accessToken);
  const plainRefresh = revealSecret(config?.refreshToken);

  if (!config?.enabled || !plainAccess) {
    return { error: `${provider} not connected` };
  }

  const exp = expiresAtFromMeta(config.metadata);
  const needsRefresh = exp ? exp.getTime() - Date.now() < 2 * 60 * 1000 : false;

  if (!needsRefresh || !plainRefresh) {
    return { token: plainAccess, config };
  }

  const def = OAUTH_PROVIDERS[provider as OrgOAuthProvider];
  if (!def) {
    return { token: plainAccess, config };
  }

  const creds = getOAuthCredentials(def);
  if (!creds) {
    return { token: plainAccess, config };
  }

  const body = new URLSearchParams({
    grant_type: 'refresh_token',
    refresh_token: plainRefresh,
  });
  if (def.tokenAuth !== 'basic') {
    body.set('client_id', creds.clientId);
    body.set('client_secret', creds.clientSecret);
  }
  for (const [key, value] of Object.entries(def.extraTokenParams || {})) {
    body.set(key, value);
  }

  const headers: Record<string, string> = {
    'Content-Type': 'application/x-www-form-urlencoded',
    Accept: 'application/json',
  };
  if (def.tokenAuth === 'basic') {
    headers.Authorization = `Basic ${Buffer.from(`${creds.clientId}:${creds.clientSecret}`).toString('base64')}`;
  }

  const res = await fetch(def.tokenUrl, { method: 'POST', headers, body });
  if (!res.ok) {
    await prisma.integrationConfig.update({
      where: { id: config.id },
      data: { enabled: false },
    });
    return { error: `${provider} token expired — reconnect in Settings → Integrations` };
  }

  const data = (await res.json()) as {
    access_token?: string;
    refresh_token?: string;
    expires_in?: number;
  };

  const meta = (
    config.metadata && typeof config.metadata === 'object'
      ? { ...(config.metadata as object) }
      : {}
  ) as Record<string, unknown>;
  const expiresIn = data.expires_in || 3600;
  meta.expiresAt = new Date(Date.now() + expiresIn * 1000).toISOString();

  const nextAccess = data.access_token || plainAccess;
  const nextRefresh = data.refresh_token || plainRefresh;

  const updated = await prisma.integrationConfig.update({
    where: { id: config.id },
    data: {
      accessToken: encryptSecret(nextAccess),
      refreshToken: nextRefresh ? encryptSecret(nextRefresh) : config.refreshToken,
      metadata: meta as object,
      enabled: true,
    },
  });

  return { token: nextAccess, config: updated };
}
