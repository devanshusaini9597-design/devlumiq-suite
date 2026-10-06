import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { prisma } from '@/lib/prisma';
import { checkRateLimit, getRateLimitKey } from '@/lib/rate-limit';
import { ensureDemoUsers, isDemoCredential } from '@/lib/ensure-demo-users';
import { MFA_PENDING_COOKIE, signMfaPending } from '@/lib/mfa-pending';
import { COMPANY_AUTH_SELECT, ensureAtsOrgIdColumn } from '@/lib/ensure-ats-org-id';
import { ensureAppMysqlSchema } from '@/lib/ensure-app-mysql-schema';
import { isMysqlSchemaGapError } from '@/lib/mysql-from-prisma';

export async function POST(request: Request) {
  try {
    // Phase B5: Rate limit login attempts per IP
    const rateLimit = await checkRateLimit(getRateLimitKey(request, 'login'));
    if (!rateLimit.allowed) {
      return NextResponse.json(
        { error: 'Too many login attempts. Please try again later.', retryAfter: rateLimit.retryAfter },
        { status: 429, headers: { 'Retry-After': String(rateLimit.retryAfter) } }
      );
    }

    const { email, password, companySlug, rememberMe } = await request.json();

    if (!email?.trim() || !password?.trim()) {
      return NextResponse.json({ error: 'Email and password are required' }, { status: 400 });
    }

    const normalizedEmail = email.toLowerCase().trim();
    let user;

    await ensureAppMysqlSchema();
    await ensureAtsOrgIdColumn();

    if (isDemoCredential(normalizedEmail, password) && !companySlug) {
      await ensureDemoUsers().catch((e) => console.error('ensureDemoUsers', e));
    }

    const lookupUser = async () => {
      if (companySlug) {
        const company = await prisma.company.findUnique({
          where: { slug: companySlug },
          select: { id: true, isDemo: true },
        });
        if (!company) return { missingCompany: true as const, user: null };
        const found = await prisma.authUser.findFirst({
          where: { email: normalizedEmail, companyId: company.id },
          include: { company: { select: COMPANY_AUTH_SELECT } },
        });
        return { missingCompany: false as const, user: found };
      }
      const users = await prisma.authUser.findMany({
        where: { email: normalizedEmail },
        include: { company: { select: COMPANY_AUTH_SELECT } },
      });
      return { missingCompany: false as const, users };
    };

    let lookup;
    try {
      lookup = await lookupUser();
    } catch (err) {
      if (!isMysqlSchemaGapError(err)) throw err;
      await ensureAppMysqlSchema({ force: true });
      await ensureAtsOrgIdColumn();
      lookup = await lookupUser();
    }

    if ('missingCompany' in lookup && lookup.missingCompany) {
      return NextResponse.json({ error: 'Invalid email, password, or company' }, { status: 401 });
    }

    if ('users' in lookup) {
      const users = lookup.users || [];
      if (users.length === 0) {
        try {
          await bcrypt.compare(password, '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy');
        } catch {
          /* ignore */
        }
        return NextResponse.json({ error: 'Invalid email or password' }, { status: 401 });
      }
      if (users.length > 1) {
        return NextResponse.json({
          error: 'Multiple accounts found. Please specify your company.',
          requireCompanySlug: true,
        }, { status: 401 });
      }
      user = users[0];
    } else {
      user = lookup.user;
    }

    if (!user || !user.isActive) {
      // Same generic response — do not reveal whether the email exists or is inactive.
      try {
        await bcrypt.compare(password, '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy');
      } catch {
        /* ignore */
      }
      return NextResponse.json({ error: 'Invalid email or password' }, { status: 401 });
    }

    let valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid && isDemoCredential(normalizedEmail, password)) {
      await ensureDemoUsers().catch((e) => console.error('ensureDemoUsers', e));
      const refreshed = await prisma.authUser.findFirst({
        where: { email: normalizedEmail, id: user.id },
        include: { company: { select: COMPANY_AUTH_SELECT } },
      });
      if (refreshed) {
        user = refreshed;
        valid = await bcrypt.compare(password, refreshed.passwordHash);
      }
    }
    if (!valid) {
      return NextResponse.json({ error: 'Invalid email or password' }, { status: 401 });
    }

    const orgRequiresMfa = user.company?.mfaRequired ?? false;
    const cookieOptsBase = {
      httpOnly: true,
      path: '/',
      sameSite: 'lax' as const,
      secure: process.env.NODE_ENV === 'production',
    };

    // MFA enabled on user → challenge before issuing session
    if (user.mfaEnabled) {
      const pending = signMfaPending(user.id, user.tokenVersion ?? 0, 'mfa', 5 * 60);
      const response = NextResponse.json({
        mfaRequired: true,
        code: 'MFA_REQUIRED',
        message: 'Enter the code from your authenticator app',
      });
      response.cookies.set(MFA_PENDING_COOKIE, pending, {
        ...cookieOptsBase,
        maxAge: 5 * 60,
      });
      return response;
    }

    // Org requires MFA but user has not enrolled — issue session + enrollment hint
    if (orgRequiresMfa && !user.mfaEnabled) {
      if (!process.env.SESSION_SECRET) {
        throw new Error('SESSION_SECRET environment variable must be set');
      }
      const crypto = await import('crypto');
      const sessionData = `${user.id}|${user.role}`;
      const signature = crypto.createHmac('sha256', process.env.SESSION_SECRET).update(sessionData).digest('hex').slice(0, 16);
      const sessionValue = encodeURIComponent(`${sessionData}|${signature}`);
      const cookieMaxAge = rememberMe ? 60 * 60 * 24 * 30 : 60 * 60 * 24 * 7;
      const cookieOpts = { ...cookieOptsBase, maxAge: cookieMaxAge };
      const pending = signMfaPending(user.id, user.tokenVersion ?? 0, 'mfa_enroll', 15 * 60);
      const response = NextResponse.json({
        mfaEnrollmentRequired: true,
        code: 'MFA_ENROLLMENT_REQUIRED',
        message: 'Your organization requires MFA. Complete setup to continue.',
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        companyId: user.companyId,
        companyName: user.company.name,
        companySlug: user.company.slug,
        isDemo: user.company.isDemo,
      });
      response.cookies.set('hrms_session', sessionValue, cookieOpts);
      response.cookies.set('hrms_is_demo', user.company.isDemo ? '1' : '0', cookieOpts);
      response.cookies.set(MFA_PENDING_COOKIE, pending, { ...cookieOpts, maxAge: 15 * 60 });
      response.cookies.set('mfa_enroll_required', '1', {
        ...cookieOptsBase,
        httpOnly: true,
        maxAge: 60 * 60 * 24,
      });
      return response;
    }

    // Phase B1: Sign session cookie with SESSION_SECRET
    if (!process.env.SESSION_SECRET) {
      throw new Error('SESSION_SECRET environment variable must be set');
    }
    const sessionSecret = process.env.SESSION_SECRET;
    const crypto = await import('crypto');
    const sessionData = `${user.id}|${user.role}`;
    const signature = crypto.createHmac('sha256', sessionSecret).update(sessionData).digest('hex').slice(0, 16);
    const sessionValue = encodeURIComponent(`${sessionData}|${signature}`);

    const cookieMaxAge = rememberMe ? 60 * 60 * 24 * 30 : 60 * 60 * 24 * 7;
    const response = NextResponse.json({
      id: user.id, email: user.email, name: user.name, role: user.role,
      companyId: user.companyId, companyName: user.company.name,
      companySlug: user.company.slug,
      isDemo: user.company.isDemo,
    });
    const cookieOpts = {
      ...cookieOptsBase,
      maxAge: cookieMaxAge,
    };
    response.cookies.set('hrms_session', sessionValue, cookieOpts);
    response.cookies.set('hrms_is_demo', user.company.isDemo ? '1' : '0', cookieOpts);
    response.cookies.set('mfa_enroll_required', '', { ...cookieOpts, maxAge: 0 });
    return response;
  } catch (err) {
    console.error('[auth/login]', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
