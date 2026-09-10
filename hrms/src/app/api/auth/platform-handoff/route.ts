import { createHmac, timingSafeEqual } from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import { cleanHttpUrl, PRODUCTION_URLS } from '@/lib/platform-urls';

export const dynamic = 'force-dynamic';

const HANDOFF_PURPOSE = 'platform_app_handoff';

type HandoffPayload = {
  purpose?: string;
  app?: string;
  email?: string;
  name?: string;
  role?: string;
  hrmsAuthUserId?: string;
  exp?: number;
};

function getSecret(): string | null {
  return process.env.PLATFORM_SESSION_SECRET || process.env.JWT_SECRET || null;
}

function b64UrlToBuf(input: string): Buffer {
  const pad = '='.repeat((4 - (input.length % 4)) % 4);
  const b64 = (input + pad).replace(/-/g, '+').replace(/_/g, '/');
  return Buffer.from(b64, 'base64');
}

/** Verify HS256 JWT without jsonwebtoken (HRMS does not depend on that package). */
function verifyHs256Jwt(token: string, secret: string): HandoffPayload | null {
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [headerB64, payloadB64, sigB64] = parts;
  const expected = createHmac('sha256', secret)
    .update(`${headerB64}.${payloadB64}`)
    .digest();
  const actual = b64UrlToBuf(sigB64);
  if (expected.length !== actual.length || !timingSafeEqual(expected, actual)) return null;
  try {
    const payload = JSON.parse(b64UrlToBuf(payloadB64).toString('utf8')) as HandoffPayload;
    if (typeof payload.exp === 'number' && payload.exp < Date.now() / 1000) return null;
    return payload;
  } catch {
    return null;
  }
}

function safeNext(raw: string | null): string {
  const fallback = '/hrms/dashboard';
  if (!raw) return fallback;
  const path = raw.trim();
  if (!path.startsWith('/') || path.startsWith('//') || path.includes('\\') || path.includes('://')) {
    return fallback;
  }
  if (path === '/hrms/dashboard' || path.startsWith('/hrms/')) return path;
  return fallback;
}

function signHrmsCookie(userId: string, role: string): string {
  const sessionSecret = process.env.SESSION_SECRET;
  if (!sessionSecret) throw new Error('SESSION_SECRET must be set');
  const sessionData = `${userId}|${role}`;
  const signature = createHmac('sha256', sessionSecret).update(sessionData).digest('hex').slice(0, 16);
  return encodeURIComponent(`${sessionData}|${signature}`);
}

/**
 * GET /api/auth/platform-handoff?token=…&next=/hrms/dashboard
 * Consumes a short-lived portal launch token and sets hrms_session on this host.
 */
export async function GET(request: NextRequest) {
  const token = request.nextUrl.searchParams.get('token');
  const nextPath = safeNext(request.nextUrl.searchParams.get('next'));
  const appUrl =
    cleanHttpUrl(process.env.NEXT_PUBLIC_APP_URL, PRODUCTION_URLS.hrms) || PRODUCTION_URLS.hrms;
  const loginFail = (reason: string) =>
    NextResponse.redirect(
      `${appUrl}/login?error=${encodeURIComponent(reason)}&redirect=${encodeURIComponent(nextPath)}`,
    );

  if (!token) return loginFail('Missing workspace handoff token');

  const secret = getSecret();
  if (!secret) return loginFail('Handoff is not configured');

  const payload = verifyHs256Jwt(token, secret);
  if (!payload) {
    return loginFail('Handoff expired — open HRMS again from the portal');
  }

  if (payload.purpose !== HANDOFF_PURPOSE || payload.app !== 'hrms' || !payload.hrmsAuthUserId) {
    return loginFail('Invalid workspace handoff');
  }

  if (!process.env.SESSION_SECRET) {
    return loginFail('HRMS session signing is not configured');
  }

  const role = payload.role || 'HR_ADMIN';
  const sessionValue = signHrmsCookie(payload.hrmsAuthUserId, role);
  const cookieOpts = {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax' as const,
    maxAge: 60 * 60 * 24 * 7,
    path: '/',
  };

  const response = NextResponse.redirect(new URL(nextPath, `${appUrl}/`).toString());
  response.cookies.set('hrms_session', sessionValue, cookieOpts);
  response.cookies.set('hrms_is_demo', '0', cookieOpts);
  response.cookies.set('mfa_enroll_required', '', { ...cookieOpts, maxAge: 0 });
  return response;
}
