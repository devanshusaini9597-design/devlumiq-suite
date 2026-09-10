import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession } from '@/lib/auth';
import { getPlanContext } from '@/lib/with-plan';
import { hasFeature } from '@/lib/plan-limits';

async function requireAdmin() {
  const session = await getSession();
  if (!session?.organizationId) return { error: NextResponse.json({ error: 'Unauthorized' }, { status: 401 }) };
  if (!['ADMIN', 'SUPER_ADMIN', 'OWNER'].includes(session.role)) {
    return { error: NextResponse.json({ error: 'Forbidden' }, { status: 403 }) };
  }
  return { session };
}

/** List / configure per-tenant OIDC/SAML IdP settings */
export async function GET() {
  const auth = await requireAdmin();
  if ('error' in auth && auth.error) return auth.error;
  const session = auth.session!;

  const providers = await prisma.ssoProvider.findMany({
    where: { organizationId: session.organizationId! },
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
      // never return clientSecret / certificate full value
    },
  });

  return NextResponse.json({ providers });
}

export async function PUT(request: NextRequest) {
  const auth = await requireAdmin();
  if ('error' in auth && auth.error) return auth.error;
  const session = auth.session!;

  // Plan gate: single sign-on is an ENTERPRISE feature.
  const { plan } = await getPlanContext(session.organizationId!);
  if (!hasFeature(plan, 'sso')) {
    return NextResponse.json(
      { error: 'Single sign-on (SSO) requires the ENTERPRISE plan.', code: 'PLAN_UPGRADE_REQUIRED' },
      { status: 403 },
    );
  }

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
    defaultRole: body.defaultRole || 'RECRUITER',
    attributeEmail: body.attributeEmail || 'email',
  };

  // Don't wipe secrets if omitted
  const updateData: Record<string, unknown> = { ...data };
  if (body.clientSecret === undefined) delete updateData.clientSecret;
  if (body.certificate === undefined) delete updateData.certificate;

  const saved = await prisma.ssoProvider.upsert({
    where: {
      organizationId_provider: {
        organizationId: session.organizationId!,
        provider,
      },
    },
    create: {
      organizationId: session.organizationId!,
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
      ? `/api/auth/sso/saml/start?org=${session.organizationId}`
      : `/api/auth/sso/oidc/start?org=${session.organizationId}&provider=${provider}`,
    metadataUrl: isSaml
      ? `/api/auth/sso/saml/metadata?org=${session.organizationId}`
      : undefined,
  });
}
