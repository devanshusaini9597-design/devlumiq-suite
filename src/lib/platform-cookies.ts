/**
 * Cross-app session cookies — issued from the landing auth hub.
 */
import jwt from 'jsonwebtoken';
import { createHmac } from 'crypto';
import { NextResponse } from 'next/server';
import { platformCookieDomain, platformCookieOptions, PLATFORM_SESSION_COOKIE, signPlatformSession } from './platform-auth';
import type { PlatformUserRecord } from './platform-auth';

function cookieOpts(maxAge?: number) {
  const base = platformCookieOptions(maxAge);
  return base;
}

function signAtsSession(opts: {
  userId: string;
  email: string;
  name: string;
  role: string;
  organizationId: string | null;
  tokenVersion?: number;
}): string | null {
  const secret = process.env.JWT_SECRET;
  if (!secret) return null;
  return jwt.sign(
    {
      userId: opts.userId,
      email: opts.email,
      name: opts.name,
      role: opts.role,
      organizationId: opts.organizationId,
      tokenVersion: opts.tokenVersion ?? 0,
    },
    secret,
    { expiresIn: '7d' },
  );
}

function signHrmsSession(userId: string, role: string): string | null {
  const secret = process.env.SESSION_SECRET;
  if (!secret) return null;
  const sessionData = `${userId}|${role}`;
  const signature = createHmac('sha256', secret).update(sessionData).digest('hex').slice(0, 16);
  return encodeURIComponent(`${sessionData}|${signature}`);
}

export function attachUnifiedSessionCookies(
  response: NextResponse,
  user: PlatformUserRecord,
  options?: { workspaceApps?: boolean; sessionId?: string | null },
): NextResponse {
  const opts = cookieOpts();
  const forWorkspace = options?.workspaceApps === true;

  response.cookies.set(
    PLATFORM_SESSION_COOKIE,
    signPlatformSession({
      platformUserId: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      platformTenantId: user.platformTenantId,
      atsUserId: user.atsUserId,
      hrmsAuthUserId: user.hrmsAuthUserId,
      atsOrgId: user.platformTenant?.atsOrgId ?? null,
      hrmsCompanyId: user.platformTenant?.hrmsCompanyId ?? null,
      tokenVersion: user.tokenVersion,
      sessionId: options?.sessionId ?? user.currentSessionId ?? null,
    }),
    opts,
  );

  if (user.atsUserId) {
    // Workspace portal sessions should use tenant roles in apps (not suite admin).
    const atsRole = forWorkspace
      ? user.role === 'OWNER' || user.role === 'SUPER_ADMIN'
        ? 'OWNER'
        : 'ADMIN'
      : user.role === 'SUPER_ADMIN'
        ? 'SUPER_ADMIN'
        : user.role === 'OWNER'
          ? 'OWNER'
          : 'ADMIN';
    const atsToken = signAtsSession({
      userId: user.atsUserId,
      email: user.email,
      name: user.name,
      role: atsRole,
      organizationId: user.platformTenant?.atsOrgId ?? null,
      tokenVersion: user.tokenVersion,
    });
    if (atsToken) {
      response.cookies.set('ats_session', atsToken, opts);
    }
  } else {
    // Drop leftover demo/other ATS sessions when this platform user is not linked.
    response.cookies.set('ats_session', '', { ...opts, maxAge: 0 });
  }

  if (user.hrmsAuthUserId) {
    const hrmsRole = forWorkspace
      ? user.role === 'OWNER' || user.role === 'SUPER_ADMIN'
        ? 'OWNER'
        : 'HR_ADMIN'
      : user.role === 'SUPER_ADMIN'
        ? 'SUPER_ADMIN'
        : user.role === 'OWNER'
          ? 'OWNER'
          : 'HR_ADMIN';
    const hrmsValue = signHrmsSession(user.hrmsAuthUserId, hrmsRole);
    if (hrmsValue) {
      response.cookies.set('hrms_session', hrmsValue, opts);
    }
  } else {
    response.cookies.set('hrms_session', '', { ...opts, maxAge: 0 });
  }

  // Never leave a leftover demo flag from /demo browsing while using a real workspace.
  response.cookies.set('ats_is_demo', '0', opts);
  response.cookies.set('hrms_is_demo', '0', opts);

  return response;
}

export function clearUnifiedSessionCookies(response: NextResponse): NextResponse {
  const domain = platformCookieDomain();
  const clearOpts = {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax' as const,
    maxAge: 0,
    path: '/',
    ...(domain ? { domain } : {}),
  };

  for (const name of [
    PLATFORM_SESSION_COOKIE,
    'ats_session',
    'hrms_session',
    'hrms_is_demo',
    'ats_is_demo',
  ]) {
    response.cookies.set(name, '', clearOpts);
  }
  return response;
}
