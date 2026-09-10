import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession } from '@/lib/auth';
import { encryptSecret } from '@/lib/org-credentials';
import { OAUTH_PROVIDERS, getOAuthCredentials } from '@/lib/integrations/oauth-providers';
import { getPlanContext } from '@/lib/with-plan';
import { hasFeature } from '@/lib/plan-limits';

const PROVIDERS = [
  'slack',
  'teams',
  'google_calendar',
  'outlook',
  'whatsapp',
  'twilio',
  'smtp',
  'sendgrid',
  'quickbooks',
  'xero',
  'zoho_books',
  'checkr',
  'docusign',
  'linkedin',
  'indeed',
  'naukri',
  'scim',
  'tally',
  'judge0',
  'recall',
] as const;

/** Metadata keys that must never be returned to the client */
const SECRET_META_KEYS = new Set([
  'keySecret',
  'clientSecret',
  'webhookSecret',
  'password',
  'secret',
]);

function redactMetadata(meta: unknown): Record<string, unknown> | null {
  if (!meta || typeof meta !== 'object') return null;
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(meta as Record<string, unknown>)) {
    if (SECRET_META_KEYS.has(k) || /secret|password|token/i.test(k)) {
      out[k] = v ? '[configured]' : null;
    } else {
      out[k] = v;
    }
  }
  return out;
}

async function requireAdmin() {
  const session = await getSession();
  if (!session) {
    return { error: NextResponse.json({ error: 'Unauthorized' }, { status: 401 }) };
  }
  if (!session.organizationId) {
    return { error: NextResponse.json({ error: 'No organization on session' }, { status: 403 }) };
  }
  // Allow admins and anyone who can manage integrations (recruiters often configure BYOK)
  const allowed = ['ADMIN', 'SUPER_ADMIN', 'OWNER', 'RECRUITER', 'HIRING_MANAGER'];
  if (!allowed.includes(session.role)) {
    return { error: NextResponse.json({ error: 'Forbidden' }, { status: 403 }) };
  }
  return { session };
}

/** List connected integrations (secrets redacted). */
export async function GET() {
  const auth = await requireAdmin();
  if ('error' in auth && auth.error) return auth.error;
  const session = auth.session!;

  try {
    const rows = await prisma.integrationConfig.findMany({
      where: { organizationId: session.organizationId! },
    });

    return NextResponse.json({
      providers: PROVIDERS,
      oauthProviders: Object.values(OAUTH_PROVIDERS).map((def) => {
        const row = rows.find((item) => item.provider === def.id);
        const metadata =
          row?.metadata && typeof row.metadata === 'object'
            ? (row.metadata as Record<string, unknown>)
            : {};
        return {
          provider: def.id,
          configured:
            !!getOAuthCredentials(def) ||
            (typeof metadata.clientId === 'string' &&
              !!metadata.clientId &&
              typeof metadata.clientSecret === 'string' &&
              !!metadata.clientSecret),
          source: getOAuthCredentials(def)
            ? 'platform'
            : metadata.clientId && metadata.clientSecret
              ? 'organization'
              : null,
          clientId:
            typeof metadata.clientId === 'string' ? metadata.clientId : null,
          callbackPath: `/api/integrations/oauth/${def.id}/callback`,
        };
      }),
      integrations: rows.map((r) => ({
        provider: r.provider,
        enabled: r.enabled,
        hasToken: !!r.accessToken,
        webhookUrl: r.webhookUrl ? '[configured]' : null,
        externalId: r.externalId,
        metadata: redactMetadata(r.metadata),
        updatedAt: r.updatedAt,
      })),
    });
  } catch (e) {
    console.error('[settings/integrations GET]', e);
    // Table may be missing on older DBs — return empty so the UI still works
    return NextResponse.json({
      providers: PROVIDERS,
      oauthProviders: Object.values(OAUTH_PROVIDERS).map((def) => ({
        provider: def.id,
        configured: !!getOAuthCredentials(def),
        source: 'platform',
        clientId: null,
        callbackPath: `/api/integrations/oauth/${def.id}/callback`,
      })),
      integrations: [],
      warning: 'Integrations storage is not ready yet. You can still connect OAuth apps.',
    });
  }
}

/** Upsert integration credentials — tokens encrypted at rest when ENCRYPTION_KEY is set. */
export async function PUT(request: NextRequest) {
  try {
    return await handlePut(request);
  } catch (e) {
    const message = e instanceof Error ? e.message : 'Failed to save integration';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

async function handlePut(request: NextRequest) {
  const auth = await requireAdmin();
  if ('error' in auth && auth.error) return auth.error;
  const session = auth.session!;

  const body = await request.json();
  const provider = String(body.provider || '').toLowerCase();
  if (!PROVIDERS.includes(provider as (typeof PROVIDERS)[number])) {
    return NextResponse.json({ error: `Unsupported provider. Use one of: ${PROVIDERS.join(', ')}` }, { status: 400 });
  }

  // Writing API secrets is a BYOK capability — must match api-keys POST gate.
  const writesSecret =
    (body.accessToken !== undefined && body.accessToken !== null && body.accessToken !== '') ||
    (body.refreshToken !== undefined && body.refreshToken !== null && body.refreshToken !== '') ||
    (body.metadata &&
      typeof body.metadata === 'object' &&
      Object.entries(body.metadata as Record<string, unknown>).some(
        ([k, v]) =>
          v !== undefined &&
          v !== null &&
          v !== '' &&
          v !== '[configured]' &&
          (SECRET_META_KEYS.has(k) || /secret|password|token/i.test(k)),
      ));
  if (writesSecret) {
    const { plan } = await getPlanContext(session.organizationId!);
    if (!hasFeature(plan, 'byok')) {
      return NextResponse.json(
        { error: 'Bring-your-own-key credentials require a STARTER or higher plan.', code: 'PLAN_UPGRADE_REQUIRED' },
        { status: 403 },
      );
    }
  }

  const existing = await prisma.integrationConfig.findUnique({
    where: {
      organizationId_provider: {
        organizationId: session.organizationId!,
        provider,
      },
    },
  });

  const prevMeta =
    existing?.metadata && typeof existing.metadata === 'object'
      ? ({ ...(existing.metadata as Record<string, unknown>) } as Record<string, unknown>)
      : {};
  let nextMeta: Record<string, unknown> | undefined;
  if (body.metadata && typeof body.metadata === 'object') {
    nextMeta = { ...prevMeta };
    for (const [k, v] of Object.entries(body.metadata as Record<string, unknown>)) {
      if (v === undefined || v === null || v === '' || v === '[configured]') continue;
      if (SECRET_META_KEYS.has(k) || /secret|password|token/i.test(k)) {
        nextMeta[k] = encryptSecret(String(v));
      } else {
        nextMeta[k] = v;
      }
    }
  }

  const data: Record<string, unknown> = {
    enabled: body.enabled !== false,
    externalId: body.externalId ?? undefined,
  };
  if (body.webhookUrl !== undefined && body.webhookUrl !== null && body.webhookUrl !== '') {
    const { assertSafeOutboundUrl } = await import('@/lib/safe-outbound-url');
    const safe = await assertSafeOutboundUrl(String(body.webhookUrl));
    if (!safe.ok) {
      return NextResponse.json({ error: `Unsafe webhook URL: ${safe.error}` }, { status: 400 });
    }
    data.webhookUrl = safe.url.toString();
  } else if (body.webhookUrl === null || body.webhookUrl === '') {
    data.webhookUrl = null;
  }
  if (nextMeta) data.metadata = nextMeta;
  if (body.accessToken !== undefined && body.accessToken !== null && body.accessToken !== '') {
    data.accessToken = encryptSecret(String(body.accessToken));
  }
  if (body.refreshToken !== undefined && body.refreshToken !== null && body.refreshToken !== '') {
    data.refreshToken = encryptSecret(String(body.refreshToken));
  }

  const saved = await prisma.integrationConfig.upsert({
    where: {
      organizationId_provider: {
        organizationId: session.organizationId!,
        provider,
      },
    },
    create: {
      organizationId: session.organizationId!,
      provider,
      enabled: body.enabled !== false,
      accessToken: body.accessToken ? encryptSecret(String(body.accessToken)) : null,
      refreshToken: body.refreshToken ? encryptSecret(String(body.refreshToken)) : null,
      webhookUrl: (typeof data.webhookUrl === 'string' ? data.webhookUrl : null),
      externalId: body.externalId || null,
      metadata: (nextMeta as import('@prisma/client').Prisma.InputJsonValue) || undefined,
    },
    update: data,
  });

  // Also mirror provider secrets into the encrypted vault for dual-path BYOK
  if (
    (
      [
        'checkr',
        'whatsapp',
        'linkedin',
        'indeed',
        'naukri',
        'docusign',
        'twilio',
        'smtp',
        'sendgrid',
        'judge0',
        'recall',
      ] as string[]
    ).includes(provider) &&
    body.accessToken &&
    process.env.ENCRYPTION_KEY?.length === 64
  ) {
    try {
      const { encrypt } = await import('@/lib/encryption');
      await prisma.orgApiKeyConfig.upsert({
        where: {
          organizationId_provider: {
            organizationId: session.organizationId!,
            provider,
          },
        },
        create: {
          organizationId: session.organizationId!,
          provider,
          encryptedKey: encrypt(String(body.accessToken)),
          isActive: true,
        },
        update: {
          encryptedKey: encrypt(String(body.accessToken)),
          isActive: true,
        },
      });
    } catch (e) {
      console.warn('[integrations] vault mirror skipped:', e);
    }
  }

  try {
    const { notifyPlatformIntegrationSync } = await import('@/lib/platform-integration-sync');
    notifyPlatformIntegrationSync({
      app: 'ATS',
      orgId: session.organizationId!,
      provider: saved.provider,
      enabled: saved.enabled,
      hasToken: !!saved.accessToken,
      externalId: saved.externalId,
    });
  } catch {
    /* non-blocking */
  }

  return NextResponse.json({
    provider: saved.provider,
    enabled: saved.enabled,
    hasToken: !!saved.accessToken,
  });
}
