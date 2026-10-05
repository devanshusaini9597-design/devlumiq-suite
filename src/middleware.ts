import { NextRequest, NextResponse } from 'next/server';
import { buildContentSecurityPolicy, createCspNonce } from '@/lib/csp';
import { safeInternalPath } from '@/lib/safe-redirect';
import { publicRedirectOrigin } from '@/lib/platform-urls';

const PLATFORM_SESSION = 'platform_session';

function applyCsp(response: NextResponse, _nonce?: string): NextResponse {
  response.headers.set('Content-Security-Policy', buildContentSecurityPolicy());
  return response;
}

function nextWithCsp(request: NextRequest, nonce: string): NextResponse {
  const requestHeaders = new Headers(request.headers);
  // Kept for compatibility if any dynamic routes later consume x-nonce.
  requestHeaders.set('x-nonce', nonce);
  return applyCsp(
    NextResponse.next({ request: { headers: requestHeaders } }),
    nonce,
  );
}

function hasPlatformSession(request: NextRequest): boolean {
  const token = request.cookies.get(PLATFORM_SESSION)?.value;
  return !!token && token.length > 20;
}

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const nonce = createCspNonce();

  // /super-admin is served on the landing app — no external redirect needed
  if (pathname.startsWith('/portal') || pathname.startsWith('/super-admin')) {
    if (!hasPlatformSession(request)) {
      const origin = publicRedirectOrigin(request.url, (name) => request.headers.get(name));
      const login = new URL('/login', `${origin}/`);
      login.searchParams.set('redirect', safeInternalPath(pathname, '/portal'));
      return applyCsp(NextResponse.redirect(login, 307), nonce);
    }
  }

  // Already signed in: only auto-skip the login form for matching destinations.
  // Never bounce Workspace login → /portal → /super-admin for Platform Operators.
  if (pathname === '/login' && hasPlatformSession(request)) {
    const roleParam = request.nextUrl.searchParams.get('role');
    const redirect = safeInternalPath(
      request.nextUrl.searchParams.get('redirect'),
      '/portal',
    );
    const wantsOperator =
      roleParam === 'operator' || redirect.includes('super-admin');
    const wantsWorkspace =
      !wantsOperator && (redirect.startsWith('/portal') || redirect === '/');

    if (wantsWorkspace) {
      // Let the login page decide (operator session must not open Command Center here).
      return nextWithCsp(request, nonce);
    }

    const origin = publicRedirectOrigin(request.url, (name) => request.headers.get(name));
    return applyCsp(NextResponse.redirect(new URL(redirect, `${origin}/`), 307), nonce);
  }

  return nextWithCsp(request, nonce);
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|txt|xml|woff2?)$).*)',
  ],
};
