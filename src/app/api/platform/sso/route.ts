/**
 * Enterprise SSO API — durable PlatformSsoConfig (not in-memory).
 * Configure stores IdP metadata fields; test performs a live metadata/discovery fetch.
 */
import { NextRequest } from 'next/server';
import { getPlatformSession } from '@/lib/platform-auth';
import { prisma } from '@/lib/blog-db';
import { jsonWithRequestId } from '@/lib/request-id';
import { assertSafeOutboundUrl } from '@/lib/safe-outbound-url';

const ALLOWED_PROVIDERS = new Set(['saml', 'oidc', 'google', 'microsoft', 'okta']);

const PUBLIC_METADATA_KEYS = ['metadataUrl', 'entityId', 'clientId', 'discoveryUrl'] as const;

type PublicSsoMetadata = {
  metadataUrl?: string;
  entityId?: string;
  clientId?: string;
  discoveryUrl?: string;
};

type HandshakeCheck = { name: string; ok: boolean; detail?: string };

async function assertTenantAccess(tenantId: string, request?: NextRequest) {
  const user = await getPlatformSession();
  if (!user) {
    return {
      error: jsonWithRequestId(request, { error: 'Unauthorized' }, { status: 401 }),
    };
  }
  if (user.role === 'SUPER_ADMIN') return { user, tenantId };
  if (user.platformTenantId !== tenantId) {
    return {
      error: jsonWithRequestId(request, { error: 'Forbidden' }, { status: 403 }),
    };
  }
  return { user, tenantId };
}

function parseMetadataJson(raw: string | null | undefined): PublicSsoMetadata {
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    const out: PublicSsoMetadata = {};
    for (const key of PUBLIC_METADATA_KEYS) {
      const v = parsed[key];
      if (typeof v === 'string' && v.trim()) out[key] = v.trim();
    }
    return out;
  } catch {
    return {};
  }
}

function pickPublicMetadata(body: Record<string, unknown>, existing?: PublicSsoMetadata): PublicSsoMetadata {
  const fromNested =
    body.metadata && typeof body.metadata === 'object' && !Array.isArray(body.metadata)
      ? (body.metadata as Record<string, unknown>)
      : {};
  const merged: PublicSsoMetadata = { ...(existing || {}) };
  for (const key of PUBLIC_METADATA_KEYS) {
    const top = body[key];
    const nested = fromNested[key];
    if (typeof top === 'string') {
      const t = top.trim();
      if (t) merged[key] = t;
      else delete merged[key];
    } else if (typeof nested === 'string') {
      const t = nested.trim();
      if (t) merged[key] = t;
      else delete merged[key];
    }
  }
  return merged;
}

function inferOidcDiscoveryUrl(
  provider: string,
  domain: string | null | undefined,
  discoveryUrl?: string,
): string | null {
  if (discoveryUrl) return discoveryUrl;
  const p = provider.toLowerCase();
  if (p === 'google') {
    return 'https://accounts.google.com/.well-known/openid-configuration';
  }
  if (p === 'microsoft') {
    return 'https://login.microsoftonline.com/common/v2.0/.well-known/openid-configuration';
  }
  if (p === 'okta') {
    const d = (domain || '').trim().replace(/^https?:\/\//i, '').replace(/\/$/, '');
    if (!d) return null;
    const host = d.includes('okta.com') ? d.split('/')[0] : `${d}.okta.com`;
    return `https://${host}/.well-known/openid-configuration`;
  }
  if (p === 'oidc') {
    // Prefer explicit discoveryUrl; optionally derive from domain if it looks like an issuer
    const d = (domain || '').trim();
    if (/^https:\/\//i.test(d)) {
      return `${d.replace(/\/$/, '')}/.well-known/openid-configuration`;
    }
  }
  return null;
}

function isSamlProvider(provider: string): boolean {
  return provider.toLowerCase() === 'saml';
}

function isOidcFamily(provider: string): boolean {
  const p = provider.toLowerCase();
  return p === 'oidc' || p === 'google' || p === 'microsoft' || p === 'okta';
}

function samlMarkersOk(body: string): boolean {
  return (
    /EntityDescriptor/i.test(body) ||
    /EntityID/i.test(body) ||
    /SPSSODescriptor/i.test(body) ||
    /IDPSSODescriptor/i.test(body)
  );
}

async function liveIdpHandshake(opts: {
  provider: string;
  domain: string | null;
  meta: PublicSsoMetadata;
}): Promise<{
  handshake: 'passed' | 'failed' | 'skipped';
  message: string;
  details: { httpStatus: number | null; contentType: string | null; checks: HandshakeCheck[] };
}> {
  const checks: HandshakeCheck[] = [];
  const provider = opts.provider.toLowerCase();

  let fetchUrl: string | null = null;
  let mode: 'saml' | 'oidc' | null = null;

  if (isSamlProvider(provider)) {
    fetchUrl = opts.meta.metadataUrl || null;
    mode = 'saml';
    if (!fetchUrl) {
      checks.push({
        name: 'metadataUrl',
        ok: false,
        detail: 'No SAML metadataUrl configured',
      });
      return {
        handshake: 'skipped',
        message:
          'SSO configuration looks valid. Add a SAML metadataUrl to run a live IdP handshake.',
        details: { httpStatus: null, contentType: null, checks },
      };
    }
  } else if (isOidcFamily(provider)) {
    fetchUrl = inferOidcDiscoveryUrl(provider, opts.domain, opts.meta.discoveryUrl);
    mode = 'oidc';
    if (!fetchUrl) {
      checks.push({
        name: 'discoveryUrl',
        ok: false,
        detail: 'No OIDC discovery URL configured or inferable',
      });
      return {
        handshake: 'skipped',
        message:
          'SSO configuration looks valid. Add a discoveryUrl (or Okta domain) to run a live IdP handshake.',
        details: { httpStatus: null, contentType: null, checks },
      };
    }
  } else {
    return {
      handshake: 'skipped',
      message: 'SSO configuration looks valid. Live IdP handshake is not available for this provider.',
      details: { httpStatus: null, contentType: null, checks },
    };
  }

  const safe = await assertSafeOutboundUrl(fetchUrl);
  if (!safe.ok) {
    checks.push({ name: 'url_safety', ok: false, detail: safe.error });
    return {
      handshake: 'failed',
      message: `IdP URL rejected: ${safe.error}`,
      details: { httpStatus: null, contentType: null, checks },
    };
  }

  checks.push({ name: 'url_safety', ok: true, detail: safe.url.toString() });

  let httpStatus: number | null = null;
  let contentType: string | null = null;
  let text = '';

  try {
    const res = await fetch(safe.url.toString(), {
      method: 'GET',
      redirect: 'follow',
      headers: { Accept: mode === 'oidc' ? 'application/json' : 'application/samlmetadata+xml, application/xml, text/xml, */*' },
      signal: AbortSignal.timeout(8000),
    });
    httpStatus = res.status;
    contentType = res.headers.get('content-type');
    text = await res.text();
    checks.push({
      name: 'http_fetch',
      ok: res.ok,
      detail: `HTTP ${res.status}`,
    });
    if (!res.ok) {
      return {
        handshake: 'failed',
        message: `IdP metadata fetch returned HTTP ${res.status}`,
        details: { httpStatus, contentType, checks },
      };
    }
  } catch (e) {
    checks.push({
      name: 'http_fetch',
      ok: false,
      detail: e instanceof Error ? e.message : 'fetch failed',
    });
    return {
      handshake: 'failed',
      message: `Could not reach IdP metadata: ${e instanceof Error ? e.message : 'network error'}`,
      details: { httpStatus, contentType, checks },
    };
  }

  if (mode === 'saml') {
    const markers = samlMarkersOk(text);
    checks.push({
      name: 'saml_markers',
      ok: markers,
      detail: markers
        ? 'Found EntityDescriptor / EntityID / SSO descriptor markers'
        : 'Response missing SAML EntityDescriptor / EntityID / SPSSODescriptor / IDPSSODescriptor',
    });
    return {
      handshake: markers ? 'passed' : 'failed',
      message: markers
        ? 'Live SAML metadata handshake passed.'
        : 'Fetched metadata URL but response does not look like SAML metadata.',
      details: { httpStatus, contentType, checks },
    };
  }

  let json: Record<string, unknown> | null = null;
  try {
    json = JSON.parse(text) as Record<string, unknown>;
  } catch {
    checks.push({ name: 'oidc_json', ok: false, detail: 'Response is not JSON' });
    return {
      handshake: 'failed',
      message: 'OIDC discovery document is not valid JSON.',
      details: { httpStatus, contentType, checks },
    };
  }

  const hasAuth = typeof json.authorization_endpoint === 'string' && !!json.authorization_endpoint;
  const hasToken = typeof json.token_endpoint === 'string' && !!json.token_endpoint;
  checks.push({
    name: 'authorization_endpoint',
    ok: hasAuth,
    detail: hasAuth ? String(json.authorization_endpoint) : 'missing',
  });
  checks.push({
    name: 'token_endpoint',
    ok: hasToken,
    detail: hasToken ? String(json.token_endpoint) : 'missing',
  });

  const ok = hasAuth && hasToken;
  return {
    handshake: ok ? 'passed' : 'failed',
    message: ok
      ? 'Live OIDC discovery handshake passed.'
      : 'OIDC discovery document missing authorization_endpoint or token_endpoint.',
    details: { httpStatus, contentType, checks },
  };
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const tenantId = searchParams.get('tenantId');
  if (!tenantId) {
    return jsonWithRequestId(request, { error: 'tenantId required' }, { status: 400 });
  }

  const access = await assertTenantAccess(tenantId, request);
  if ('error' in access && access.error) return access.error;

  const config = await prisma.platformSsoConfig.findUnique({
    where: { platformTenantId: tenantId },
  });

  if (!config) {
    return jsonWithRequestId(request, { configured: false, enabled: false });
  }

  const meta = parseMetadataJson(config.metadataJson);

  return jsonWithRequestId(request, {
    configured: true,
    provider: config.provider,
    enabled: config.enabled,
    autoProvision: config.autoProvision,
    domain: config.domain,
    enforceSso: config.enforceSso,
    updatedAt: config.updatedAt.toISOString(),
    metadataUrl: meta.metadataUrl || null,
    entityId: meta.entityId || null,
    clientId: meta.clientId || null,
    discoveryUrl: meta.discoveryUrl || null,
  });
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as Record<string, unknown>;
    const action = (body.action as string) || 'configure';
    const tenantId = body.tenantId as string | undefined;
    if (!tenantId) {
      return jsonWithRequestId(request, { error: 'tenantId required' }, { status: 400 });
    }

    const access = await assertTenantAccess(tenantId, request);
    if ('error' in access && access.error) return access.error;

    const tenant = await prisma.platformTenant.findUnique({ where: { id: tenantId } });
    if (!tenant) {
      return jsonWithRequestId(request, { error: 'Tenant not found' }, { status: 404 });
    }

    if (action === 'test') {
      const existing = await prisma.platformSsoConfig.findUnique({
        where: { platformTenantId: tenantId },
      });
      if (!existing) {
        return jsonWithRequestId(
          request,
          {
            error: 'SSO is not configured for this workspace. Save provider settings first.',
            ok: false,
            success: false,
            handshake: 'failed',
          },
          { status: 400 },
        );
      }

      const providerOk = ALLOWED_PROVIDERS.has(String(existing.provider || '').toLowerCase());
      const domainOk = !existing.domain || /^[a-z0-9.-]+\.[a-z]{2,}$/i.test(existing.domain);
      if (!providerOk || !domainOk) {
        return jsonWithRequestId(
          request,
          {
            error: !providerOk
              ? 'SSO provider is invalid. Re-save a supported provider.'
              : 'Organization domain looks invalid. Use a hostname like company.com.',
            ok: false,
            success: false,
            handshake: 'failed',
            configured: true,
            provider: existing.provider,
            enabled: existing.enabled,
            domain: existing.domain,
            details: {
              httpStatus: null,
              contentType: null,
              checks: [
                {
                  name: 'local_validation',
                  ok: false,
                  detail: !providerOk ? 'invalid provider' : 'invalid domain',
                },
              ],
            },
          },
          { status: 400 },
        );
      }

      const meta = parseMetadataJson(existing.metadataJson);
      const live = await liveIdpHandshake({
        provider: existing.provider,
        domain: existing.domain,
        meta,
      });

      const ok = live.handshake === 'passed' || live.handshake === 'skipped';
      return jsonWithRequestId(request, {
        ok,
        success: ok,
        handshake: live.handshake,
        message: live.message,
        details: live.details,
        configured: true,
        provider: existing.provider,
        enabled: existing.enabled,
        domain: existing.domain,
        autoProvision: existing.autoProvision,
        enforceSso: existing.enforceSso,
      });
    }

    if (action === 'configure') {
      const provider = String(body.provider || 'saml').toLowerCase();
      if (!ALLOWED_PROVIDERS.has(provider)) {
        return jsonWithRequestId(request, { error: 'Invalid SSO provider' }, { status: 400 });
      }

      const enabled = body.enabled === true || body.enabled === 'true';
      const autoProvision = body.autoProvision !== false;
      const enforceSso = body.enforceSso === true;
      const domain = typeof body.domain === 'string' ? body.domain.trim() || null : null;

      const existing = await prisma.platformSsoConfig.findUnique({
        where: { platformTenantId: tenantId },
      });
      const existingMeta = parseMetadataJson(existing?.metadataJson);
      const meta = pickPublicMetadata(body, existingMeta);
      const metadataJson = Object.keys(meta).length ? JSON.stringify(meta) : null;

      const config = await prisma.platformSsoConfig.upsert({
        where: { platformTenantId: tenantId },
        create: {
          platformTenantId: tenantId,
          provider,
          enabled,
          autoProvision,
          enforceSso,
          domain,
          metadataJson,
        },
        update: {
          provider,
          enabled,
          autoProvision,
          enforceSso,
          domain,
          metadataJson,
        },
      });

      const savedMeta = parseMetadataJson(config.metadataJson);

      return jsonWithRequestId(request, {
        success: true,
        configured: true,
        provider: config.provider,
        enabled: config.enabled,
        autoProvision: config.autoProvision,
        domain: config.domain,
        enforceSso: config.enforceSso,
        metadataUrl: savedMeta.metadataUrl || null,
        entityId: savedMeta.entityId || null,
        clientId: savedMeta.clientId || null,
        discoveryUrl: savedMeta.discoveryUrl || null,
      });
    }

    if (action === 'enable' || action === 'disable') {
      const existing = await prisma.platformSsoConfig.findUnique({
        where: { platformTenantId: tenantId },
      });
      if (!existing) {
        return jsonWithRequestId(request, { error: 'SSO not configured' }, { status: 400 });
      }
      const updated = await prisma.platformSsoConfig.update({
        where: { platformTenantId: tenantId },
        data: { enabled: action === 'enable' },
      });
      return jsonWithRequestId(request, { success: true, enabled: updated.enabled });
    }

    return jsonWithRequestId(request, { error: 'Invalid action' }, { status: 400 });
  } catch (error) {
    console.error('SSO error:', error);
    return jsonWithRequestId(
      request,
      { error: error instanceof Error ? error.message : 'SSO operation failed' },
      { status: 500 },
    );
  }
}
