import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession } from '@/lib/auth';
import { getPlanContext } from '@/lib/with-plan';
import { hasFeature } from '@/lib/plan-limits';
import { hasPermission, type Role } from '@/lib/roles';

async function requireSsoAdmin() {
  const session = await getSession();
  if (!session?.organizationId) {
    return { error: NextResponse.json({ error: 'Unauthorized' }, { status: 401 }) };
  }
  if (!hasPermission(session.role as Role, 'MANAGE_SETTINGS') && !['ADMIN', 'SUPER_ADMIN', 'OWNER'].includes(session.role)) {
    return { error: NextResponse.json({ error: 'Forbidden' }, { status: 403 }) };
  }
  return { session };
}

function spUrls(orgId: string, origin: string) {
  return {
    entityId: `${origin}/api/auth/sso/saml/metadata?org=${orgId}`,
    acsUrl: `${origin}/api/auth/sso/saml/acs?org=${orgId}`,
    metadataUrl: `${origin}/api/auth/sso/saml/metadata?org=${orgId}`,
  };
}

/** List / configure per-tenant OIDC/SAML IdP settings — returns UI-compatible shape */
export async function GET(request: NextRequest) {
  const auth = await requireSsoAdmin();
  if ('error' in auth && auth.error) return auth.error;
  const session = auth.session!;
  const orgId = session.organizationId!;

  const { plan } = await getPlanContext(orgId);
  const entitled = hasFeature(plan, 'sso');

  const providers = await prisma.ssoProvider.findMany({
    where: { organizationId: orgId },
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
      attributeEmail: true,
      certificate: true,
    },
  });

  const origin = request.nextUrl.origin;
  const saml = providers.find((p) => p.provider === 'saml') || providers.find((p) => !!p.ssoUrl);

  return NextResponse.json({
    entitled,
    plan,
    sp: spUrls(orgId, origin),
    providers: providers.map((p) => ({
      id: p.id,
      provider: p.provider,
      enabled: p.enabled,
      issuer: p.issuer,
      clientId: p.clientId,
      authorizationEndpoint: p.authorizationEndpoint,
      tokenEndpoint: p.tokenEndpoint,
      userinfoEndpoint: p.userinfoEndpoint,
      scopes: p.scopes,
      entityId: p.entityId,
      ssoUrl: p.ssoUrl,
      autoProvision: p.autoProvision,
      defaultRole: p.defaultRole,
      hasCert: !!p.certificate,
    })),
    // Legacy/UI-compatible SAML config used by SsoSettings.tsx
    config: saml
      ? {
          enabled: saml.enabled,
          entryPoint: saml.ssoUrl || '',
          issuer: saml.issuer || '',
          emailAttribute: saml.attributeEmail || 'email',
          wantAssertionsSigned: true,
          hasCert: !!saml.certificate,
        }
      : {
          enabled: false,
          entryPoint: '',
          issuer: '',
          emailAttribute: 'email',
          wantAssertionsSigned: true,
          hasCert: false,
        },
  });
}

export async function PUT(request: NextRequest) {
  const auth = await requireSsoAdmin();
  if ('error' in auth && auth.error) return auth.error;
  const session = auth.session!;

  const { plan } = await getPlanContext(session.organizationId!);
  if (!hasFeature(plan, 'sso')) {
    return NextResponse.json(
      { error: 'Single sign-on (SSO) requires the ENTERPRISE plan.', code: 'PLAN_UPGRADE_REQUIRED' },
      { status: 403 },
    );
  }

  const body = await request.json();

  // Accept both legacy SAML UI fields and modern provider payload
  const isLegacySaml =
    body.entryPoint !== undefined ||
    body.cert !== undefined ||
    (body.provider === undefined && (body.issuer !== undefined || body.enabled !== undefined));

  const provider = String(body.provider || (isLegacySaml ? 'saml' : 'oidc')).toLowerCase();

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
    ssoUrl: body.ssoUrl || body.entryPoint || null,
    certificate: body.certificate || body.cert || undefined,
    autoProvision: body.autoProvision !== false,
    defaultRole: body.defaultRole || 'RECRUITER',
    attributeEmail: body.attributeEmail || body.emailAttribute || 'email',
  };

  const updateData: Record<string, unknown> = { ...data };
  if (body.clientSecret === undefined && body.cert === undefined && body.certificate === undefined) {
    delete updateData.clientSecret;
    delete updateData.certificate;
  }
  if (body.clientSecret === undefined) delete updateData.clientSecret;
  if (body.certificate === undefined && body.cert === undefined) delete updateData.certificate;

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
      certificate: body.certificate || body.cert || null,
    },
    update: updateData,
  });

  const isSaml =
    provider === 'saml' ||
    (Boolean((body.entityId || body.issuer) && (body.ssoUrl || body.entryPoint)) && !body.authorizationEndpoint);

  const origin = request.nextUrl.origin;

  return NextResponse.json({
    id: saved.id,
    provider: saved.provider,
    enabled: saved.enabled,
    entitled: true,
    sp: spUrls(session.organizationId!, origin),
    config: {
      enabled: saved.enabled,
      entryPoint: saved.ssoUrl || '',
      issuer: saved.issuer || '',
      emailAttribute: saved.attributeEmail || 'email',
      wantAssertionsSigned: true,
      hasCert: !!saved.certificate,
    },
    loginUrl: isSaml
      ? `/api/auth/sso/saml/start?org=${session.organizationId}`
      : `/api/auth/sso/oidc/start?org=${session.organizationId}&provider=${provider}`,
    metadataUrl: isSaml
      ? `/api/auth/sso/saml/metadata?org=${session.organizationId}`
      : undefined,
  });
}
