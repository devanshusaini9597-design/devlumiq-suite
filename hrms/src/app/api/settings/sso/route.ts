import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAuth } from '@/lib/server-auth';
import { enforcePlanFeature } from '@/lib/plan-gate';

async function requireAdmin(request: NextRequest) {
  const auth = await requireAuth(request);
  if (!auth) return { error: NextResponse.json({ error: 'Unauthorized' }, { status: 401 }) };
  if (!['HR_ADMIN', 'SUPER_ADMIN', 'OWNER', 'ADMIN'].includes(auth.role)) {
    return { error: NextResponse.json({ error: 'Forbidden' }, { status: 403 }) };
  }
  const blocked = await enforcePlanFeature(auth.companyId, 'sso');
  if (blocked) return { error: blocked };
  return { auth };
}

/** List / configure per-tenant OIDC/SAML IdP settings (HRMS). */
export async function GET(request: NextRequest) {
  const result = await requireAdmin(request);
  if ('error' in result && result.error) return result.error;
  const { auth } = result;

  const providers = await prisma.ssoProvider.findMany({
    where: { companyId: auth!.companyId },
    select: {
      id: true,
      provider: true,
      enabled: true,
      issuer: true,
      clientId: true,
      authorizationEndpoint: true,
      tokenEndpoint: true,
      userinfoEndpoint: true,
      scopes: true,
      entityId: true,
      ssoUrl: true,
      autoProvision: true,
      defaultRole: true,
    },
  });

  return NextResponse.json({ providers });
}

export async function PUT(request: NextRequest) {
  const result = await requireAdmin(request);
  if ('error' in result && result.error) return result.error;
  const { auth } = result;

  const body = await request.json();
  const provider = String(body.provider || 'oidc').toLowerCase();

  const data = {
    enabled: Boolean(body.enabled),
    issuer: body.issuer || null,
    clientId: body.clientId || null,
    clientSecret: body.clientSecret || undefined,
    authorizationEndpoint: body.authorizationEndpoint || null,
    tokenEndpoint: body.tokenEndpoint || null,
    userinfoEndpoint: body.userinfoEndpoint || null,
    jwksUri: body.jwksUri || null,
    scopes: body.scopes || 'openid email profile',
    entityId: body.entityId || null,
    ssoUrl: body.ssoUrl || null,
    certificate: body.certificate || undefined,
    autoProvision: body.autoProvision !== false,
    defaultRole: body.defaultRole || 'HR_ADMIN',
    attributeEmail: body.attributeEmail || 'email',
  };

  const updateData: Record<string, unknown> = { ...data };
  if (body.clientSecret === undefined) delete updateData.clientSecret;
  if (body.certificate === undefined) delete updateData.certificate;

  const saved = await prisma.ssoProvider.upsert({
    where: {
      companyId_provider: {
        companyId: auth!.companyId,
        provider,
      },
    },
    create: {
      companyId: auth!.companyId,
      provider,
      ...data,
      clientSecret: body.clientSecret || null,
      certificate: body.certificate || null,
    },
    update: updateData,
  });

  const isSaml =
    provider === 'saml' ||
    (Boolean(body.entityId && body.ssoUrl) && !body.authorizationEndpoint);

  return NextResponse.json({
    id: saved.id,
    provider: saved.provider,
    enabled: saved.enabled,
    loginUrl: isSaml
      ? `/api/auth/sso/saml/start?org=${auth!.companyId}`
      : `/api/auth/sso/oidc/start?org=${auth!.companyId}&provider=${provider}`,
    metadataUrl: isSaml
      ? `/api/auth/sso/saml/metadata?org=${auth!.companyId}`
      : undefined,
  });
}
