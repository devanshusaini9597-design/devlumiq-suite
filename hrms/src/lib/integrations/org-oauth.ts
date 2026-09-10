/**
 * Company-scoped OAuth for HRMS → IntegrationConfig.
 * OAuth CSRF state is stored in an httpOnly cookie (no IntegrationAuth table).
 */
import { createHmac, randomBytes } from 'crypto';
import { cookies } from 'next/headers';
import { prisma } from '@/lib/prisma';
import {
  OAUTH_PROVIDERS,
  getOAuthCredentials,
  oauthCallbackUrl,
  type OrgOAuthProvider,
} from './oauth-providers';

const STATE_COOKIE = 'hrms_oauth_state';

export interface OAuthStatePayload {
  companyId: string;
  userId: string;
  provider: OrgOAuthProvider;
  returnUrl: string;
  nonce: string;
}

function getOAuthStateSecret(): string {
  const secret = process.env.SESSION_SECRET || process.env.JWT_SECRET;
  if (!secret) {
    throw new Error('SESSION_SECRET (or JWT_SECRET) must be set to sign OAuth state (refusing hardcoded fallback)');
  }
  return secret;
}

function signState(raw: string): string {
  return createHmac('sha256', getOAuthStateSecret()).update(raw).digest('hex').slice(0, 24);
}

export function encodeOAuthState(payload: OAuthStatePayload): string {
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url');
  return `${body}.${signState(body)}`;
}

export function decodeOAuthState(raw: string): OAuthStatePayload | null {
  try {
    const [body, sig] = raw.split('.');
    if (!body || !sig || signState(body) !== sig) return null;
    return JSON.parse(Buffer.from(body, 'base64url').toString('utf8')) as OAuthStatePayload;
  } catch {
    return null;
  }
}

export async function buildAuthorizeUrl(opts: {
  provider: OrgOAuthProvider;
  companyId: string;
  userId: string;
  returnUrl?: string;
}): Promise<{ url: string } | { error: string; status: number }> {
  const def = OAUTH_PROVIDERS[opts.provider];
  if (!def) return { error: 'Unknown provider', status: 400 };

  const creds = getOAuthCredentials(def);
  if (!creds) {
    return {
      error: `${def.name} is not configured on this server. Set ${def.clientIdEnv} and ${def.clientSecretEnv}.`,
      status: 503,
    };
  }

  const state = encodeOAuthState({
    companyId: opts.companyId,
    userId: opts.userId,
    provider: opts.provider,
    returnUrl: opts.returnUrl || '/hrms/settings/integrations',
    nonce: randomBytes(16).toString('hex'),
  });

  const cookieStore = await cookies();
  cookieStore.set(STATE_COOKIE, state, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 600,
    path: '/',
  });

  const redirectUri = oauthCallbackUrl(opts.provider);
  const authUrl = new URL(def.authUrl);
  authUrl.searchParams.set('client_id', creds.clientId);
  authUrl.searchParams.set('redirect_uri', redirectUri);
  authUrl.searchParams.set('response_type', 'code');
  authUrl.searchParams.set('state', state);

  if (opts.provider === 'slack') {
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
  | { ok: true; returnUrl: string; companyId: string }
  | { ok: false; error: string; returnUrl: string }
> {
  const def = OAUTH_PROVIDERS[opts.provider];
  const fallbackReturn = '/hrms/settings/integrations';
  const payload = decodeOAuthState(opts.state);
  if (!payload || payload.provider !== opts.provider) {
    return { ok: false, error: 'Invalid OAuth state', returnUrl: fallbackReturn };
  }

  const cookieStore = await cookies();
  const cookieState = cookieStore.get(STATE_COOKIE)?.value;
  if (!cookieState || cookieState !== opts.state) {
    return { ok: false, error: 'OAuth state mismatch', returnUrl: payload.returnUrl || fallbackReturn };
  }

  const creds = getOAuthCredentials(def);
  if (!creds) {
    return { ok: false, error: 'OAuth credentials missing', returnUrl: payload.returnUrl };
  }

  const redirectUri = oauthCallbackUrl(opts.provider);
  const tokenBody = new URLSearchParams({
    grant_type: 'authorization_code',
    code: opts.code,
    redirect_uri: redirectUri,
  });
  if (def.tokenAuth !== 'basic') {
    tokenBody.set('client_id', creds.clientId);
    tokenBody.set('client_secret', creds.clientSecret);
  }
  for (const [key, value] of Object.entries(def.extraTokenParams || {})) {
    tokenBody.set(key, value);
  }

  const tokenRes = await fetch(def.tokenUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
      Accept: 'application/json',
      ...(def.tokenAuth === 'basic'
        ? {
            Authorization: `Basic ${Buffer.from(`${creds.clientId}:${creds.clientSecret}`).toString('base64')}`,
          }
        : {}),
    },
    body: tokenBody,
  });

  if (!tokenRes.ok) {
    const errText = await tokenRes.text().catch(() => '');
    cookieStore.set(STATE_COOKIE, '', { maxAge: 0, path: '/' });
    return {
      ok: false,
      error: `Token exchange failed: ${errText.slice(0, 200)}`,
      returnUrl: payload.returnUrl,
    };
  }

  const tokenData = (await tokenRes.json()) as Record<string, unknown>;
  let accessToken = String(tokenData.access_token || '');
  let refreshToken = tokenData.refresh_token ? String(tokenData.refresh_token) : null;
  const expiresIn = typeof tokenData.expires_in === 'number' ? tokenData.expires_in : 3600;
  let metadata: Record<string, unknown> = {
    connectedAt: new Date().toISOString(),
    connectedBy: payload.userId,
  };
  let externalId: string | null = null;
  let webhookUrl: string | null = null;

  if (opts.provider === 'slack') {
    const authed = tokenData as {
      ok?: boolean;
      access_token?: string;
      team?: { id?: string };
      incoming_webhook?: { url?: string; channel_id?: string; channel?: string };
      error?: string;
    };
    if (!authed.access_token) {
      cookieStore.set(STATE_COOKIE, '', { maxAge: 0, path: '/' });
      return { ok: false, error: authed.error || 'Slack OAuth failed', returnUrl: payload.returnUrl };
    }
    accessToken = authed.access_token;
    // Prefer a real Slack channel/webhook. Never treat team id as a channel.
    externalId = authed.incoming_webhook?.channel_id || null;
    webhookUrl = authed.incoming_webhook?.url || null;
    metadata.channel = authed.incoming_webhook?.channel;
    if (authed.team?.id) metadata.teamId = authed.team.id;
  }

  if (opts.provider === 'xero' && accessToken) {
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

  // Slack bot tokens usually do not expire; only persist expiry when the provider returns it.
  if (typeof tokenData.expires_in === 'number') {
    metadata.expiresAt = new Date(Date.now() + expiresIn * 1000).toISOString();
  }

  const { encryptSecret } = await import('@/lib/company-credentials');
  const storedAccess = encryptSecret(accessToken);
  const storedRefresh = refreshToken ? encryptSecret(refreshToken) : null;

  await prisma.integrationConfig.upsert({
    where: {
      companyId_provider: {
        companyId: payload.companyId,
        provider: opts.provider,
      },
    },
    create: {
      companyId: payload.companyId,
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

  cookieStore.set(STATE_COOKIE, '', { maxAge: 0, path: '/' });

  return {
    ok: true,
    returnUrl: payload.returnUrl || fallbackReturn,
    companyId: payload.companyId,
  };
}

export async function attachQuickBooksRealm(companyId: string, realmId: string): Promise<void> {
  const row = await prisma.integrationConfig.findUnique({
    where: { companyId_provider: { companyId, provider: 'quickbooks' } },
  });
  if (!row) return;
  const meta = (
    row.metadata && typeof row.metadata === 'object' ? { ...(row.metadata as object) } : {}
  ) as Record<string, unknown>;
  meta.realmId = realmId;
  await prisma.integrationConfig.update({
    where: { id: row.id },
    data: { metadata: meta as object, externalId: realmId },
  });
}
