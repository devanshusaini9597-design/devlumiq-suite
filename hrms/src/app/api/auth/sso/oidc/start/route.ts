import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { randomBytes, createHash } from 'crypto';
import { cookies } from 'next/headers';
import { enforcePlanFeature } from '@/lib/plan-gate';

/**
 * GET /api/auth/sso/oidc/start?org=<slug|id>&provider=oidc|okta|azure|google
 * Starts OIDC Authorization Code + PKCE for the tenant's IdP.
 */
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const orgKey = searchParams.get('org');
  const providerName = (searchParams.get('provider') || 'oidc').toLowerCase();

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

  const blocked = await enforcePlanFeature(company.id, 'sso');
  if (blocked) return blocked;

  const provider = await prisma.ssoProvider.findFirst({
    where: {
      companyId: company.id,
      enabled: true,
      provider: { in: [providerName, 'oidc', 'okta', 'azure', 'google'] },
    },
  });

  if (!provider?.clientId || !provider.authorizationEndpoint || !provider.issuer) {
    return NextResponse.json(
      { error: 'OIDC SSO is not configured for this organization' },
      { status: 404 },
    );
  }

  const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3002';
  const redirectUri = `${appUrl.replace(/\/$/, '')}/api/auth/sso/oidc/callback`;
  const state = randomBytes(24).toString('hex');
  const verifier = randomBytes(32).toString('base64url');
  const challenge = createHash('sha256').update(verifier).digest('base64url');

  const cookieStore = await cookies();
  cookieStore.set(
    'oidc_pkce',
    JSON.stringify({
      state,
      verifier,
      companyId: company.id,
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

  const authUrl = new URL(provider.authorizationEndpoint);
  authUrl.searchParams.set('client_id', provider.clientId);
  authUrl.searchParams.set('response_type', 'code');
  authUrl.searchParams.set('redirect_uri', redirectUri);
  authUrl.searchParams.set('scope', provider.scopes || 'openid email profile');
  authUrl.searchParams.set('state', state);
  authUrl.searchParams.set('code_challenge', challenge);
  authUrl.searchParams.set('code_challenge_method', 'S256');

  return NextResponse.redirect(authUrl.toString());
}
