import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import {
  signSession,
  sessionCookieOptions,
  SESSION_COOKIE,
  DEMO_COOKIE,
  createUserSession,
} from '@/lib/auth';
import { cookies } from 'next/headers';

/**
 * OIDC callback — exchanges code for tokens, provisions/links user, sets session.
 */
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const code = searchParams.get('code');
  const state = searchParams.get('state');
  const err = searchParams.get('error');

  if (err) {
    return NextResponse.redirect(`/login?error=sso_${err}`);
  }
  if (!code || !state) {
    return NextResponse.redirect('/login?error=sso_missing_code');
  }

  const cookieStore = await cookies();
  const raw = cookieStore.get('oidc_pkce')?.value;
  if (!raw) return NextResponse.redirect('/login?error=sso_expired');

  let pkce: { state: string; verifier: string; organizationId: string; providerId: string };
  try {
    pkce = JSON.parse(raw);
  } catch {
    return NextResponse.redirect('/login?error=sso_invalid_state');
  }
  if (pkce.state !== state) {
    return NextResponse.redirect('/login?error=sso_state_mismatch');
  }

  const provider = await prisma.ssoProvider.findUnique({ where: { id: pkce.providerId } });
  if (!provider?.tokenEndpoint || !provider.clientId) {
    return NextResponse.redirect('/login?error=sso_misconfigured');
  }

  const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3001';
  const redirectUri = `${appUrl.replace(/\/$/, '')}/api/auth/sso/oidc/callback`;

  const tokenRes = await fetch(provider.tokenEndpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'authorization_code',
      code,
      redirect_uri: redirectUri,
      client_id: provider.clientId,
      client_secret: provider.clientSecret || '',
      code_verifier: pkce.verifier,
    }),
  });

  if (!tokenRes.ok) {
    return NextResponse.redirect('/login?error=sso_token_exchange');
  }

  const tokens = await tokenRes.json();
  let email = '';
  let name = '';

  if (provider.userinfoEndpoint && tokens.access_token) {
    const ui = await fetch(provider.userinfoEndpoint, {
      headers: { Authorization: `Bearer ${tokens.access_token}` },
    });
    if (ui.ok) {
      const profile = await ui.json();
      email = (profile[provider.attributeEmail] || profile.email || '').toLowerCase();
      name = profile.name || [profile.given_name, profile.family_name].filter(Boolean).join(' ') || email;
    }
  }

  if (!email && tokens.id_token) {
    try {
      const payload = JSON.parse(
        Buffer.from(String(tokens.id_token).split('.')[1], 'base64url').toString('utf8'),
      );
      email = (payload.email || payload.preferred_username || '').toLowerCase();
      name = payload.name || email;
    } catch {
      /* ignore */
    }
  }

  if (!email) {
    return NextResponse.redirect('/login?error=sso_no_email');
  }

  let user = await prisma.user.findFirst({
    where: { email, organizationId: pkce.organizationId },
  });

  if (!user && provider.autoProvision) {
    user = await prisma.user.create({
      data: {
        email,
        name: name || email,
        role: (provider.defaultRole as any) || 'RECRUITER',
        organizationId: pkce.organizationId,
        isEmailVerified: true,
        isActive: true,
        password: null,
      },
    });
  }

  if (!user || !user.isActive) {
    return NextResponse.redirect('/login?error=sso_user_not_found');
  }

  const company = await prisma.company.findUnique({
    where: { id: pkce.organizationId },
    select: { isDemo: true },
  });

  const tv = user.tokenVersion ?? 0;
  const sessionToken = signSession({
    userId: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    organizationId: user.organizationId,
    tokenVersion: tv,
  });
  await createUserSession(user.id, tv, request.headers.get('x-forwarded-for'), request.headers.get('user-agent'));

  const response = NextResponse.redirect('/dashboard');
  const cookieOpts = sessionCookieOptions();
  response.cookies.set(SESSION_COOKIE, sessionToken, cookieOpts);
  response.cookies.set(DEMO_COOKIE, company?.isDemo ? '1' : '0', cookieOpts);
  response.cookies.set('oidc_pkce', '', { ...cookieOpts, maxAge: 0 });
  return response;
}
