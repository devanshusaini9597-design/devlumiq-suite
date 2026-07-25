import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAuth } from '@/lib/server-auth';
import { encryptSecret } from '@/lib/company-credentials';

const PROVIDERS = [
  'slack',
  'teams',
  'whatsapp',
  'quickbooks',
  'xero',
  'zoho_books',
  'tally',
  'razorpayx',
  'cashfree',
  'nacha',
  'sepa',
  'scim',
] as const;

const SECRET_META_KEYS = new Set(['keySecret', 'clientSecret', 'webhookSecret', 'password', 'secret']);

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

async function requireAdmin(request: NextRequest) {
  const auth = await requireAuth(request);
  if (!auth) return { error: NextResponse.json({ error: 'Unauthorized' }, { status: 401 }) };
  if (!['HR_ADMIN', 'SUPER_ADMIN', 'OWNER', 'ADMIN', 'PAYROLL_ADMIN'].includes(auth.role)) {
    return { error: NextResponse.json({ error: 'Forbidden' }, { status: 403 }) };
  }
  return { auth };
}

export async function GET(request: NextRequest) {
  const result = await requireAdmin(request);
  if ('error' in result && result.error) return result.error;
  const { auth } = result;

  const rows = await prisma.integrationConfig.findMany({
    where: { companyId: auth!.companyId },
  });

  return NextResponse.json({
    providers: PROVIDERS,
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
}

export async function PUT(request: NextRequest) {
  const result = await requireAdmin(request);
  if ('error' in result && result.error) return result.error;
  const { auth } = result;

  const body = await request.json();
  const provider = String(body.provider || '').toLowerCase();
  if (!PROVIDERS.includes(provider as (typeof PROVIDERS)[number])) {
    return NextResponse.json(
      { error: `Unsupported provider. Use one of: ${PROVIDERS.join(', ')}` },
      { status: 400 },
    );
  }

  const existing = await prisma.integrationConfig.findUnique({
    where: {
      companyId_provider: {
        companyId: auth!.companyId,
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
    webhookUrl: body.webhookUrl ?? undefined,
    externalId: body.externalId ?? undefined,
  };
  if (nextMeta) data.metadata = nextMeta as import('@prisma/client').Prisma.InputJsonValue;
  if (body.accessToken !== undefined && body.accessToken !== null && body.accessToken !== '') {
    data.accessToken = encryptSecret(String(body.accessToken));
  }
  if (body.refreshToken !== undefined && body.refreshToken !== null && body.refreshToken !== '') {
    data.refreshToken = encryptSecret(String(body.refreshToken));
  }

  const saved = await prisma.integrationConfig.upsert({
    where: {
      companyId_provider: {
        companyId: auth!.companyId,
        provider,
      },
    },
    create: {
      companyId: auth!.companyId,
      provider,
      enabled: body.enabled !== false,
      accessToken: body.accessToken ? encryptSecret(String(body.accessToken)) : null,
      refreshToken: body.refreshToken ? encryptSecret(String(body.refreshToken)) : null,
      webhookUrl: body.webhookUrl || null,
      externalId: body.externalId || null,
      metadata: (nextMeta as import('@prisma/client').Prisma.InputJsonValue) || undefined,
    },
    update: data as import('@prisma/client').Prisma.IntegrationConfigUpdateInput,
  });

  return NextResponse.json({
    provider: saved.provider,
    enabled: saved.enabled,
    hasToken: !!saved.accessToken,
  });
}
