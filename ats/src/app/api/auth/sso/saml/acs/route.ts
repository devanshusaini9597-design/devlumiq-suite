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
import { buildSaml, extractSamlEmail } from '@/lib/saml';
import { logger } from '@/lib/logger';

/**
 * POST /api/auth/sso/saml/acs — Assertion Consumer Service.
 * IdP posts SAMLResponse here after authentication.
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
  let ctx: { organizationId: string; providerId: string } | null = null;
  if (raw) {
    try {
      ctx = JSON.parse(raw);
    } catch {
      ctx = null;
    }
  }

  // RelayState from start carries org id as fallback
  const orgFromRelay = typeof relayState === 'string' ? relayState : null;

  let provider = ctx?.providerId
    ? await prisma.ssoProvider.findUnique({ where: { id: ctx.providerId } })
    : null;

  if (!provider && orgFromRelay) {
    provider = await prisma.ssoProvider.findFirst({
      where: {
        organizationId: orgFromRelay,
        enabled: true,
        provider: { in: ['saml', 'okta', 'azure', 'google'] },
        certificate: { not: null },
      },
    });
  }

  if (!provider?.entityId || !provider.ssoUrl || !provider.certificate) {
    return NextResponse.redirect('/login?error=sso_misconfigured');
  }

  const organizationId = ctx?.organizationId || provider.organizationId;
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3001';
  const callbackUrl = `${appUrl.replace(/\/$/, '')}/api/auth/sso/saml/acs`;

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

    let user = await prisma.user.findFirst({
      where: { email, organizationId },
    });

    if (!user && provider.autoProvision) {
      user = await prisma.user.create({
        data: {
          email,
          name: name || email,
          role: (provider.defaultRole as 'RECRUITER') || 'RECRUITER',
          organizationId,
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
      where: { id: organizationId },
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
    await createUserSession(
      user.id,
      tv,
      request.headers.get('x-forwarded-for'),
      request.headers.get('user-agent'),
    );

    logger.info('saml.login.success', {
      organizationId,
      userId: user.id,
      provider: provider.provider,
    });

    const response = NextResponse.redirect(`${appUrl.replace(/\/$/, '')}/dashboard`);
    const cookieOpts = sessionCookieOptions();
    response.cookies.set(SESSION_COOKIE, sessionToken, cookieOpts);
    response.cookies.set(DEMO_COOKIE, company?.isDemo ? '1' : '0', cookieOpts);
    response.cookies.set('saml_sso', '', { ...cookieOpts, maxAge: 0 });
    return response;
  } catch (e) {
    logger.error('saml.acs.failed', {
      organizationId,
      error: e instanceof Error ? e.message : String(e),
    });
    return NextResponse.redirect('/login?error=sso_saml_invalid');
  }
}
