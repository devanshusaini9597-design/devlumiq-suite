import { NextRequest, NextResponse } from 'next/server';
import jwt from 'jsonwebtoken';
import { SESSION_COOKIE, sessionCookieOptions, signSession } from '@/lib/auth';
import { cleanHttpUrl, PRODUCTION_URLS } from '@/lib/platform-urls';

export const dynamic = 'force-dynamic';

const HANDOFF_PURPOSE = 'platform_app_handoff';

type HandoffPayload = {
  purpose?: string;
  app?: string;
  email?: string;
  name?: string;
  role?: string;
  tokenVersion?: number;
  atsUserId?: string;
  organizationId?: string | null;
};

function getSecret(): string | null {
  return process.env.PLATFORM_SESSION_SECRET || process.env.JWT_SECRET || null;
}

function safeNext(raw: string | null): string {
  const fallback = '/dashboard';
  if (!raw) return fallback;
  const path = raw.trim();
  if (!path.startsWith('/') || path.startsWith('//') || path.includes('\\') || path.includes('://')) {
    return fallback;
  }
  if (path === '/dashboard' || path.startsWith('/dashboard/')) return path;
  return fallback;
}

/**
 * GET /api/auth/platform-handoff?token=…&next=/dashboard
 * Consumes a short-lived portal launch token and sets ats_session on this host.
 */
export async function GET(request: NextRequest) {
  const token = request.nextUrl.searchParams.get('token');
  const nextPath = safeNext(request.nextUrl.searchParams.get('next'));
  const appUrl =
    cleanHttpUrl(process.env.NEXT_PUBLIC_APP_URL, PRODUCTION_URLS.ats) || PRODUCTION_URLS.ats;
  const loginFail = (reason: string) =>
    NextResponse.redirect(
      `${appUrl}/login?error=${encodeURIComponent(reason)}&redirect=${encodeURIComponent(nextPath)}`,
    );

  if (!token) return loginFail('Missing workspace handoff token');

  const secret = getSecret();
  if (!secret) return loginFail('Handoff is not configured');

  let payload: HandoffPayload;
  try {
    payload = jwt.verify(token, secret) as HandoffPayload;
  } catch {
    return loginFail('Handoff expired — open ATS again from the portal');
  }

  if (payload.purpose !== HANDOFF_PURPOSE || payload.app !== 'ats' || !payload.atsUserId) {
    return loginFail('Invalid workspace handoff');
  }

  const sessionToken = signSession({
    userId: payload.atsUserId,
    email: payload.email || '',
    name: payload.name || '',
    role: payload.role || 'ADMIN',
    organizationId: payload.organizationId ?? null,
    tokenVersion: payload.tokenVersion ?? 0,
  });

  const response = NextResponse.redirect(new URL(nextPath, `${appUrl}/`).toString());
  response.cookies.set(SESSION_COOKIE, sessionToken, sessionCookieOptions());
  response.cookies.set('ats_is_demo', '0', sessionCookieOptions());
  return response;
}
