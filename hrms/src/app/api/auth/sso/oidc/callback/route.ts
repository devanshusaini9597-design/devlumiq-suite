import { NextRequest, NextResponse } from 'next/server';
import { createHmac, randomBytes } from 'crypto';
import bcrypt from 'bcryptjs';
import { prisma } from '@/lib/prisma';
import { cookies } from 'next/headers';

function signSessionCookie(userId: string, role: string): string {
  const sessionSecret = process.env.SESSION_SECRET;
  if (!sessionSecret) throw new Error('SESSION_SECRET environment variable must be set');
  const sessionData = `${userId}|${role}`;
  const signature = createHmac('sha256', sessionSecret).update(sessionData).digest('hex').slice(0, 16);
  return encodeURIComponent(`${sessionData}|${signature}`);
}

/**
 * OIDC callback — exchanges code for tokens, provisions/links AuthUser, sets hrms_session.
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

  let pkce: { state: string; verifier: string; companyId: string; providerId: string };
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

  const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3002';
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
      name =
        profile.name ||
        [profile.given_name, profile.family_name].filter(Boolean).join(' ') ||
        email;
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

  let user = await prisma.authUser.findFirst({
    where: { email, companyId: pkce.companyId },
  });

  if (!user && provider.autoProvision) {
    const randomPassword = randomBytes(32).toString('hex');
    const passwordHash = await bcrypt.hash(randomPassword, 10);
    user = await prisma.authUser.create({
      data: {
        email,
        name: name || email,
        role: provider.defaultRole || 'HR_ADMIN',
        companyId: pkce.companyId,
        isActive: true,
        passwordHash,
      },
    });
  }

  if (!user || !user.isActive) {
    return NextResponse.redirect('/login?error=sso_user_not_found');
  }

  const company = await prisma.company.findUnique({
    where: { id: pkce.companyId },
    select: { isDemo: true, mfaRequired: true },
  });

  const cookieOpts = {
    httpOnly: true,
    path: '/',
    maxAge: 60 * 60 * 24 * 7,
    sameSite: 'lax' as const,
    secure: process.env.NODE_ENV === 'production',
  };

  // If org requires MFA and user has not enrolled, force enrollment after SSO
  if (company?.mfaRequired && !user.mfaEnabled) {
    const response = NextResponse.redirect('/hrms/settings?mfa=1');
    response.cookies.set('hrms_session', signSessionCookie(user.id, user.role), cookieOpts);
    response.cookies.set('hrms_is_demo', company?.isDemo ? '1' : '0', cookieOpts);
    response.cookies.set('mfa_enroll_required', '1', { ...cookieOpts, httpOnly: false });
    response.cookies.set('oidc_pkce', '', { ...cookieOpts, maxAge: 0 });
    return response;
  }

  const response = NextResponse.redirect('/hrms/dashboard');
  response.cookies.set('hrms_session', signSessionCookie(user.id, user.role), cookieOpts);
  response.cookies.set('hrms_is_demo', company?.isDemo ? '1' : '0', cookieOpts);
  response.cookies.set('oidc_pkce', '', { ...cookieOpts, maxAge: 0 });
  response.cookies.set('mfa_enroll_required', '', { ...cookieOpts, maxAge: 0 });
  return response;
}
