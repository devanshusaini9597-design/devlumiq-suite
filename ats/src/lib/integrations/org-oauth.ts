/**
 * Org-scoped OAuth: start → callback → IntegrationConfig upsert.
 */
import { createHash, randomBytes } from 'crypto';
import { prisma } from '@/lib/prisma';
import {
  OAUTH_PROVIDERS,
  resolveOAuthCredentials,
  oauthCallbackUrl,
  type OrgOAuthProvider,
} from './oauth-providers';

export interface OAuthStatePayload {
  organizationId: string;
  userId: string;
  provider: OrgOAuthProvider;
  returnUrl: string;
  nonce: string;
}

export function encodeOAuthState(payload: OAuthStatePayload): string {
  return Buffer.from(JSON.stringify(payload)).toString('base64url');
}

export function decodeOAuthState(raw: string): OAuthStatePayload | null {
  try {
    return JSON.parse(Buffer.from(raw, 'base64url').toString('utf8')) as OAuthStatePayload;
  } catch {
    return null;
  }
}

export async function buildAuthorizeUrl(opts: {
  provider: OrgOAuthProvider;
  organizationId: string;
  userId: string;
  returnUrl?: string;
}): Promise<{ url: string } | { error: string; status: number }> {
  const def = OAUTH_PROVIDERS[opts.provider];
  if (!def) return { error: 'Unknown provider', status: 400 };

  const creds = await resolveOAuthCredentials(def, opts.organizationId);
  if (!creds) {
    return {
      error: `${def.name} needs OAuth app credentials. Add them in Settings → Integrations.`,
      status: 503,
    };
  }

  const state = encodeOAuthState({
    organizationId: opts.organizationId,
    userId: opts.userId,
    provider: opts.provider,
    returnUrl: opts.returnUrl || '/dashboard/settings/integrations',
    nonce: randomBytes(16).toString('hex'),
  });

  // Persist state for CSRF (reuse IntegrationAuth table)
  await prisma.integrationAuth.create({
    data: {
      userId: opts.userId,
      provider: opts.provider.toUpperCase(),
      state,
      expiresAt: new Date(Date.now() + 10 * 60 * 1000),
    },
  });

  const redirectUri = oauthCallbackUrl(opts.provider);
  const authUrl = new URL(def.authUrl);
  authUrl.searchParams.set('client_id', creds.clientId);
  authUrl.searchParams.set('redirect_uri', redirectUri);
  authUrl.searchParams.set('response_type', 'code');
  authUrl.searchParams.set('state', state);

  if (opts.provider === 'slack') {
    // Slack v2 uses user_scope / scope differently
    authUrl.searchParams.set('scope', def.scopes.join(','));
  } else {
    authUrl.searchParams.set('scope', def.scopes.join(' '));
  }

  for (const [k, v] of Object.entries(def.extraAuthParams || {})) {
    authUrl.searchParams.set(k, v);
  }

  return { url: authUrl.toString() };
}

export async function completeOAuth(opts: {
  provider: OrgOAuthProvider;
  code: string;
  state: string;
}): Promise<
  | { ok: true; returnUrl: string; organizationId: string }
  | { ok: false; error: string; returnUrl: string }
> {
  const def = OAUTH_PROVIDERS[opts.provider];
  const fallbackReturn = '/dashboard/settings/integrations';
  const payload = decodeOAuthState(opts.state);
  if (!payload || payload.provider !== opts.provider) {
    return { ok: false, error: 'Invalid OAuth state', returnUrl: fallbackReturn };
  }

  const authState = await prisma.integrationAuth.findFirst({
    where: {
      provider: opts.provider.toUpperCase(),
      state: opts.state,
      expiresAt: { gt: new Date() },
    },
  });
  if (!authState) {
    return { ok: false, error: 'Expired OAuth state', returnUrl: payload.returnUrl || fallbackReturn };
  }

  const creds = await resolveOAuthCredentials(def, payload.organizationId);
  if (!creds) {
    return { ok: false, error: 'OAuth credentials missing', returnUrl: payload.returnUrl };
  }

  const redirectUri = oauthCallbackUrl(opts.provider);
  const tokenBody = new URLSearchParams({
    grant_type: 'authorization_code',
    code: opts.code,
    redirect_uri: redirectUri,
    client_id: creds.clientId,
    client_secret: creds.clientSecret,
    ...(def.extraTokenParams || {}),
  });

  const tokenRes = await fetch(def.tokenUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
      Accept: 'application/json',
      ...(opts.provider === 'quickbooks'
        ? {
            Authorization: `Basic ${Buffer.from(`${creds.clientId}:${creds.clientSecret}`).toString('base64')}`,
          }
        : {}),
    },
    body: tokenBody,
  });

  if (!tokenRes.ok) {
    const errText = await tokenRes.text().catch(() => '');
    await prisma.integrationAuth.delete({ where: { id: authState.id } }).catch(() => {});
    return {
      ok: false,
      error: `Token exchange failed: ${errText.slice(0, 200)}`,
      returnUrl: payload.returnUrl,
    };
  }

  const tokenData = (await tokenRes.json()) as Record<string, unknown>;

  let accessToken = String(tokenData.access_token || '');
  let refreshToken = tokenData.refresh_token ? String(tokenData.refresh_token) : null;
  let expiresIn = typeof tokenData.expires_in === 'number' ? tokenData.expires_in : 3600;
  let metadata: Record<string, unknown> = {
    connectedAt: new Date().toISOString(),
    connectedBy: payload.userId,
  };
  let externalId: string | null = null;
  let webhookUrl: string | null = null;

  // Slack oauth.v2.access shape
  if (opts.provider === 'slack') {
    const authed = tokenData as {
      ok?: boolean;
      access_token?: string;
      bot_user_id?: string;
      team?: { id?: string; name?: string };
      incoming_webhook?: { url?: string; channel?: string; channel_id?: string };
      error?: string;
    };
    if (!authed.ok && !authed.access_token) {
      await prisma.integrationAuth.delete({ where: { id: authState.id } }).catch(() => {});
      return {
        ok: false,
        error: authed.error || 'Slack OAuth failed',
        returnUrl: payload.returnUrl,
      };
    }
    accessToken = authed.access_token || '';
    externalId = authed.incoming_webhook?.channel_id || authed.team?.id || null;
    webhookUrl = authed.incoming_webhook?.url || null;
    metadata = {
      ...metadata,
      team: authed.team,
      channel: authed.incoming_webhook?.channel,
      botUserId: authed.bot_user_id,
    };
  }

  // QuickBooks returns realmId on the redirect query — stored in state return flow via metadata later
  if (opts.provider === 'xero' && tokenData.access_token) {
    // Fetch connections for tenant id
    try {
      const connRes = await fetch('https://api.xero.com/connections', {
        headers: { Authorization: `Bearer ${accessToken}`, Accept: 'application/json' },
      });
      if (connRes.ok) {
        const conns = (await connRes.json()) as Array<{ tenantId?: string; tenantName?: string }>;
        if (conns[0]?.tenantId) {
          metadata.tenantId = conns[0].tenantId;
          metadata.tenantName = conns[0].tenantName;
          externalId = conns[0].tenantId;
        }
      }
    } catch {
      /* optional */
    }
  }

  const expiresAt = new Date(Date.now() + expiresIn * 1000);
  metadata.expiresAt = expiresAt.toISOString();

  const { encryptSecret } = await import('@/lib/org-credentials');
  const storedAccess = encryptSecret(accessToken);
  const storedRefresh = refreshToken ? encryptSecret(refreshToken) : null;

  const existing = await prisma.integrationConfig.findUnique({
    where: {
      organizationId_provider: {
        organizationId: payload.organizationId,
        provider: opts.provider,
      },
    },
    select: { metadata: true },
  });
  const existingMetadata =
    existing?.metadata && typeof existing.metadata === 'object'
      ? (existing.metadata as Record<string, unknown>)
      : {};
  metadata = { ...existingMetadata, ...metadata };

  await prisma.integrationConfig.upsert({
    where: {
      organizationId_provider: {
        organizationId: payload.organizationId,
        provider: opts.provider,
      },
    },
    create: {
      organizationId: payload.organizationId,
      provider: opts.provider,
      enabled: true,
      accessToken: storedAccess,
      refreshToken: storedRefresh,
      externalId,
      webhookUrl,
      metadata: metadata as object,
    },
    update: {
      enabled: true,
      accessToken: storedAccess,
      ...(storedRefresh ? { refreshToken: storedRefresh } : {}),
      ...(externalId ? { externalId } : {}),
      ...(webhookUrl ? { webhookUrl } : {}),
      metadata: metadata as object,
    },
  });

  await prisma.integrationAuth.delete({ where: { id: authState.id } }).catch(() => {});

  return {
    ok: true,
    returnUrl: payload.returnUrl || fallbackReturn,
    organizationId: payload.organizationId,
  };
}

/** Attach QuickBooks realmId from callback query after token exchange. */
export async function attachQuickBooksRealm(
  organizationId: string,
  realmId: string,
): Promise<void> {
  const row = await prisma.integrationConfig.findUnique({
    where: {
      organizationId_provider: { organizationId, provider: 'quickbooks' },
    },
  });
  if (!row) return;
  const meta = (row.metadata && typeof row.metadata === 'object'
    ? { ...(row.metadata as object) }
    : {}) as Record<string, unknown>;
  meta.realmId = realmId;
  await prisma.integrationConfig.update({
    where: { id: row.id },
    data: { metadata: meta as object, externalId: realmId },
  });
}

export function pkceChallenge(verifier: string): string {
  return createHash('sha256').update(verifier).digest('base64url');
}
