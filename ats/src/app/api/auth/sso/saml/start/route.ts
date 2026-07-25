import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { cookies } from 'next/headers';
import { buildSaml } from '@/lib/saml';

/**
 * GET /api/auth/sso/saml/start?org=<slug|id>
 * Starts SAML 2.0 AuthnRequest Redirect binding for the tenant's IdP.
 */
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const orgKey = searchParams.get('org');

  if (!orgKey) {
    return NextResponse.json({ error: 'org query param required' }, { status: 400 });
  }

  const company = await prisma.company.findFirst({
    where: { OR: [{ id: orgKey }, { slug: orgKey }] },
    select: { id: true, slug: true },
  });
  if (!company) {
    return NextResponse.json({ error: 'Organization not found' }, { status: 404 });
  }

  const provider = await prisma.ssoProvider.findFirst({
    where: {
      organizationId: company.id,
      enabled: true,
      provider: { in: ['saml', 'okta', 'azure', 'google'] },
      entityId: { not: null },
      ssoUrl: { not: null },
      certificate: { not: null },
    },
  });

  if (!provider?.entityId || !provider.ssoUrl || !provider.certificate) {
    return NextResponse.json(
      { error: 'SAML SSO is not configured for this organization' },
      { status: 404 },
    );
  }

  const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3001';
  const callbackUrl = `${appUrl.replace(/\/$/, '')}/api/auth/sso/saml/acs`;

  try {
    const saml = buildSaml(provider, callbackUrl);
    const authorizeUrl = await saml.getAuthorizeUrlAsync(company.id, undefined, {});

    const cookieStore = await cookies();
    cookieStore.set(
      'saml_sso',
      JSON.stringify({
        organizationId: company.id,
        providerId: provider.id,
      }),
      {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        maxAge: 600,
        path: '/',
      },
    );

    return NextResponse.redirect(authorizeUrl);
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : 'Failed to start SAML SSO' },
      { status: 500 },
    );
  }
}
