import { NextRequest, NextResponse } from 'next/server';

const PLATFORM_SESSION = 'platform_session';

function hasPlatformSession(request: NextRequest): boolean {
  const token = request.cookies.get(PLATFORM_SESSION)?.value;
  return !!token && token.length > 20;
}

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const landingUrl = process.env.NEXT_PUBLIC_LANDING_URL || '';

  // Redirect legacy per-app super-admin to unified platform console
  if (pathname.startsWith('/super-admin')) {
    const target = landingUrl ? `${landingUrl}/super-admin` : '/super-admin';
    if (landingUrl && !landingUrl.includes(request.nextUrl.host)) {
      return NextResponse.redirect(target);
    }
  }

  if (pathname.startsWith('/portal') || pathname.startsWith('/super-admin')) {
    if (!hasPlatformSession(request)) {
      const login = new URL('/login', request.url);
      login.searchParams.set('redirect', pathname);
      return NextResponse.redirect(login);
    }
  }

  if (pathname === '/login' && hasPlatformSession(request)) {
    const redirect = request.nextUrl.searchParams.get('redirect') || '/portal';
    return NextResponse.redirect(new URL(redirect, request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/portal/:path*', '/super-admin/:path*', '/login'],
};
