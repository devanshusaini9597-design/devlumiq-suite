import { NextRequest, NextResponse } from 'next/server';
import { createHmac, randomBytes } from 'crypto';
import bcrypt from 'bcryptjs';
import { prisma } from '@/lib/prisma';
import { cookies } from 'next/headers';
import { buildSaml, extractSamlEmail } from '@/lib/saml';
import { logger } from '@/lib/logger';

function signSessionCookie(userId: string, role: string): string {
  const sessionSecret = process.env.SESSION_SECRET;
  if (!sessionSecret) throw new Error('SESSION_SECRET environment variable must be set');
  const sessionData = `${userId}|${role}`;
  const signature = createHmac('sha256', sessionSecret).update(sessionData).digest('hex').slice(0, 16);
  return encodeURIComponent(`${sessionData}|${signature}`);
}

/**
 * POST /api/auth/sso/saml/acs — Assertion Consumer Service for HRMS.
 */
export async function POST(request: NextRequest) {
  const form = await request.formData();
  const samlResponse = form.get('SAMLResponse');
  const relayState = form.get('RelayState');

  if (typeof samlResponse !== 'string' || !samlResponse) {
    return NextResponse.redirect('/login?error=sso_missing_assertion');
  }

  const cookieStore = await cookies();
  const raw = cookieStore.get('saml_sso')?.value;
  let ctx: { companyId: string; providerId: string } | null = null;
  if (raw) {
    try {
      ctx = JSON.parse(raw);
    } catch {
      ctx = null;
    }
  }

  const orgFromRelay = typeof relayState === 'string' ? relayState : null;

  let provider = ctx?.providerId
    ? await prisma.ssoProvider.findUnique({ where: { id: ctx.providerId } })
    : null;

  if (!provider && orgFromRelay) {
    provider = await prisma.ssoProvider.findFirst({
      where: {
        companyId: orgFromRelay,
        enabled: true,
        provider: { in: ['saml', 'okta', 'azure', 'google'] },
        certificate: { not: null },
      },
    });
  }

  if (!provider?.entityId || !provider.ssoUrl || !provider.certificate) {
    return NextResponse.redirect('/login?error=sso_misconfigured');
  }

  const companyId = ctx?.companyId || provider.companyId;
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3002';
  const callbackUrl = `${appUrl.replace(/\/$/, '')}/api/auth/sso/saml/acs`;

  const cookieOpts = {
    httpOnly: true,
    path: '/',
    maxAge: 60 * 60 * 24 * 7,
    sameSite: 'lax' as const,
    secure: process.env.NODE_ENV === 'production',
  };

  try {
    const saml = buildSaml(provider, callbackUrl);
    const { profile } = await saml.validatePostResponseAsync({
      SAMLResponse: samlResponse,
    });

    if (!profile) {
      return NextResponse.redirect('/login?error=sso_invalid_assertion');
    }

    const { email, name } = extractSamlEmail(
      profile as unknown as Record<string, unknown>,
      provider.attributeEmail || 'email',
    );

    if (!email) {
      return NextResponse.redirect('/login?error=sso_no_email');
    }

    let user = await prisma.authUser.findFirst({
      where: { email, companyId },
    });

    if (!user && provider.autoProvision) {
      const randomPassword = randomBytes(32).toString('hex');
      const passwordHash = await bcrypt.hash(randomPassword, 10);
      user = await prisma.authUser.create({
        data: {
          email,
          name: name || email,
          role: provider.defaultRole || 'HR_ADMIN',
          companyId,
          isActive: true,
          passwordHash,
        },
      });
    }

    if (!user || !user.isActive) {
      return NextResponse.redirect('/login?error=sso_user_not_found');
    }

    const company = await prisma.company.findUnique({
      where: { id: companyId },
      select: { isDemo: true, mfaRequired: true },
    });

    logger.info('saml.login.success', {
      companyId,
      userId: user.id,
      provider: provider.provider,
    });

    if (company?.mfaRequired && !user.mfaEnabled) {
      const response = NextResponse.redirect(`${appUrl.replace(/\/$/, '')}/hrms/settings?mfa=1`);
      response.cookies.set('hrms_session', signSessionCookie(user.id, user.role), cookieOpts);
      response.cookies.set('hrms_is_demo', company?.isDemo ? '1' : '0', cookieOpts);
      response.cookies.set('mfa_enroll_required', '1', { ...cookieOpts, httpOnly: false });
      response.cookies.set('saml_sso', '', { ...cookieOpts, maxAge: 0 });
      return response;
    }

    const response = NextResponse.redirect(`${appUrl.replace(/\/$/, '')}/hrms/dashboard`);
    response.cookies.set('hrms_session', signSessionCookie(user.id, user.role), cookieOpts);
    response.cookies.set('hrms_is_demo', company?.isDemo ? '1' : '0', cookieOpts);
    response.cookies.set('saml_sso', '', { ...cookieOpts, maxAge: 0 });
    response.cookies.set('mfa_enroll_required', '', { ...cookieOpts, maxAge: 0 });
    return response;
  } catch (e) {
    logger.error('saml.acs.failed', {
      companyId,
      error: e instanceof Error ? e.message : String(e),
    });
    return NextResponse.redirect('/login?error=sso_saml_invalid');
  }
}
