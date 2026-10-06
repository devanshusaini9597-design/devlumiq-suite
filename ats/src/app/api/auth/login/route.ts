import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import {
  signSession,
  sessionCookieOptions,
  SESSION_COOKIE,
  DEMO_COOKIE,
  createUserSession,
  requireJwtSecret,
} from '@/lib/auth';
import { rateLimit, getClientIp } from '@/lib/rate-limit';
import { ensureDemoUsers, isDemoCredential } from '@/lib/ensure-demo-users';
import { ensureAppMysqlSchema } from '@/lib/ensure-app-mysql-schema';
import { isMysqlSchemaGapError } from '@/lib/mysql-from-prisma';

const MFA_PENDING_COOKIE = 'ats_mfa_pending';

/** Timing-safe dummy hash so missing users still run bcrypt.compare. */
const DUMMY_PASSWORD_HASH =
  '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy';

const GENERIC_AUTH = { error: 'Invalid email or password' };

const USER_SELECT = {
  id: true, name: true, email: true, password: true, role: true, isActive: true, organizationId: true,
  isEmailVerified: true, inviteToken: true, tokenVersion: true,
  mfaEnabled: true,
  organization: { select: { isDemo: true, mfaRequired: true } },
} as const;

async function runPasswordCheck(password: string, hash: string | null | undefined) {
  try {
    return await bcrypt.compare(password, hash || DUMMY_PASSWORD_HASH);
  } catch {
    return false;
  }
}

export async function POST(request: NextRequest) {
  try {
    const ip = getClientIp(request);
    const rl = rateLimit(`login:${ip}`, 10, 15 * 60 * 1000);
    if (!rl.success) {
      return NextResponse.json(
        { error: 'Too many login attempts. Please try again later.' },
        { status: 429, headers: { 'Retry-After': String(rl.retryAfterSeconds) } },
      );
    }

    const body = await request.json();
    const email = (body?.email ?? '').toString().trim().toLowerCase();
    const password = (body?.password ?? '').toString();

    if (!email) return NextResponse.json({ error: 'Email is required' }, { status: 400 });
    if (!password) return NextResponse.json({ error: 'Password is required' }, { status: 400 });

    await ensureAppMysqlSchema();

    const findUser = () =>
      prisma.user.findUnique({ where: { email }, select: USER_SELECT });

    let user;
    try {
      user = await findUser();
    } catch (err) {
      if (!isMysqlSchemaGapError(err)) throw err;
      await ensureAppMysqlSchema({ force: true });
      user = await findUser();
    }

    // Auto-provision demo accounts on first login (production-safe upsert)
    if ((!user || !user.password) && isDemoCredential(email, password)) {
      await ensureDemoUsers().catch((e) => console.error('ensureDemoUsers', e));
      user = await findUser();
    }

    // Authenticate first — never disclose invite / verification status before password proof.
    if (!user || !user.isActive) {
      await runPasswordCheck(password, null);
      return NextResponse.json(GENERIC_AUTH, { status: 401 });
    }

    // Invited users with no password yet must use the email invitation link.
    // Do not reveal that an invitation exists (enumeration risk).
    if (!user.password) {
      await runPasswordCheck(password, null);
      return NextResponse.json(GENERIC_AUTH, { status: 401 });
    }

    let valid = await runPasswordCheck(password, user.password);
    if (!valid && isDemoCredential(email, password)) {
      await ensureDemoUsers().catch((e) => console.error('ensureDemoUsers', e));
      const refreshed = await findUser();
      if (refreshed?.password) {
        user = refreshed;
        valid = await runPasswordCheck(password, refreshed.password);
      }
    }
    if (!valid) {
      return NextResponse.json(GENERIC_AUTH, { status: 401 });
    }

    // Credentials verified — activation / verification gates (safe to disclose now)
    if (!user.isEmailVerified) {
      if (user.inviteToken) {
        return NextResponse.json(
          {
            error:
              'Your account activation is still pending. Open the secure invitation link sent to your email to finish setup, then sign in here.',
            code: 'ACCOUNT_SETUP_REQUIRED',
          },
          { status: 403 },
        );
      }
      return NextResponse.json(
        {
          error:
            'Your email address still needs verification before you can sign in. Check your inbox for the verification link.',
          code: 'EMAIL_UNVERIFIED',
        },
        { status: 403 },
      );
    }

    const orgRequiresMfa = user.organization?.mfaRequired ?? false;
    const needsMfa = user.mfaEnabled || orgRequiresMfa;

    if (needsMfa && user.mfaEnabled) {
      const pending = jwt.sign(
        { userId: user.id, tokenVersion: user.tokenVersion ?? 0, purpose: 'mfa' },
        requireJwtSecret(),
        { expiresIn: '5m' },
      );
      const response = NextResponse.json({
        mfaRequired: true,
        code: 'MFA_REQUIRED',
        message: 'Enter the code from your authenticator app',
      });
      response.cookies.set(MFA_PENDING_COOKIE, pending, {
        ...sessionCookieOptions(),
        maxAge: 5 * 60,
      });
      return response;
    }

    if (orgRequiresMfa && !user.mfaEnabled) {
      // Password OK but org policy requires MFA enrollment before full access
      const pending = jwt.sign(
        { userId: user.id, tokenVersion: user.tokenVersion ?? 0, purpose: 'mfa_enroll' },
        requireJwtSecret(),
        { expiresIn: '15m' },
      );
      const tv = user.tokenVersion ?? 0;
      const token = signSession({
        userId: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        organizationId: user.organizationId ?? null,
        tokenVersion: tv,
      });
      await createUserSession(user.id, tv, ip, request.headers.get('user-agent'));
      const response = NextResponse.json({
        mfaEnrollmentRequired: true,
        code: 'MFA_ENROLLMENT_REQUIRED',
        message: 'Your organization requires MFA. Complete setup to continue.',
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
          initials: user.name.slice(0, 2).toUpperCase(),
          isDemo: user.organization?.isDemo ?? false,
        },
      });
      const cookieOpts = sessionCookieOptions();
      response.cookies.set(SESSION_COOKIE, token, cookieOpts);
      response.cookies.set(DEMO_COOKIE, user.organization?.isDemo ? '1' : '0', cookieOpts);
      response.cookies.set(MFA_PENDING_COOKIE, pending, { ...cookieOpts, maxAge: 15 * 60 });
      response.cookies.set('mfa_enroll_required', '1', {
        ...cookieOpts,
        httpOnly: true,
        maxAge: 60 * 60 * 24,
      });
      return response;
    }

    // Update last login timestamp
    await prisma.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } }).catch(() => {});

    // Log activity
    await prisma.userActivityLog.create({
      data: { userId: user.id, action: 'login', metadata: { method: 'password' } },
    }).catch(() => {});

    const tv = user.tokenVersion ?? 0;
    const token = signSession({ userId: user.id, email: user.email, name: user.name, role: user.role, organizationId: user.organizationId ?? null, tokenVersion: tv });
    await createUserSession(user.id, tv, ip, request.headers.get('user-agent'));

    const response = NextResponse.json({
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        initials: user.name.slice(0, 2).toUpperCase(),
        isDemo: user.organization?.isDemo ?? false,
      },
    });
    const cookieOpts = sessionCookieOptions();
    response.cookies.set(SESSION_COOKIE, token, cookieOpts);
    response.cookies.set(DEMO_COOKIE, user.organization?.isDemo ? '1' : '0', cookieOpts);
    response.cookies.set('mfa_enroll_required', '', { ...cookieOpts, maxAge: 0 });
    return response;
  } catch (e) {
    console.error('POST /api/auth/login', e);
    return NextResponse.json({ error: 'Login failed' }, { status: 500 });
  }
}
