import { NextRequest, NextResponse } from 'next/server';
import { buildContentSecurityPolicy, createCspNonce } from '@/lib/csp';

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
      const login = new URL('/login', request.url);
      login.searchParams.set('redirect', pathname);
      return applyCsp(NextResponse.redirect(login), nonce);
    }
  }

  if (pathname === '/login' && hasPlatformSession(request)) {
    const redirect = request.nextUrl.searchParams.get('redirect') || '/portal';
    return applyCsp(NextResponse.redirect(new URL(redirect, request.url)), nonce);
  }

  return nextWithCsp(request, nonce);
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|txt|xml|woff2?)$).*)',
  ],
};
