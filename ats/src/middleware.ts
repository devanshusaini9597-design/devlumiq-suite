import { NextRequest, NextResponse } from 'next/server';

const PUBLIC_API_PATHS = [
  '/api/auth/login',
  '/api/auth/register',
  '/api/auth/logout',
  '/api/auth/demo',
  '/api/auth/google',
  '/api/auth/google/callback',
  '/api/auth/docusign',
  '/api/auth/docusign/callback',
  '/api/auth/forgot-password',
  '/api/auth/reset-password',
  '/api/auth/verify-email',
  '/api/auth/setup-account',
  '/api/auth/resend-verification',
  '/api/webhooks',
  '/api/billing/webhook',
  '/api/zapier/webhook',
  '/api/careers',
  '/api/jobs/public',
  '/api/health',
  '/api/blog',
  '/api/platform/internal',
];

/** Edge-compatible session check — no Node.js crypto needed.
 *  JWT signature verification happens inside getSession() (server-side).
 *  Middleware only needs to confirm a token EXISTS and isn't expired,
 *  which is safe to do by base64-decoding the payload without verifying the sig. */
function extractSession(cookieValue: string): { userId: string; role: string; organizationId?: string | null; exp?: number } | null {
  // JWT format only — three dot-separated base64url segments
  const JWT_RE = /^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/;
  if (!JWT_RE.test(cookieValue)) return null;
  try {
    const payloadB64 = cookieValue.split('.')[1];
    const json = atob(payloadB64.replace(/-/g, '+').replace(/_/g, '/'));
    const payload = JSON.parse(json) as { userId?: string; role?: string; organizationId?: string | null; exp?: number };
    if (!payload.userId) return null;
    if (payload.exp && payload.exp < Date.now() / 1000) return null;
    return { userId: payload.userId, role: payload.role ?? 'VIEWER', organizationId: payload.organizationId ?? null, exp: payload.exp };
  } catch { return null; }
}

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Unified platform: redirect legacy super-admin to landing command center
  if (pathname.startsWith('/super-admin')) {
    const landing = process.env.NEXT_PUBLIC_LANDING_URL || process.env.LANDING_URL || '';
    if (landing) {
      return NextResponse.redirect(`${landing.replace(/\/$/, '')}/super-admin`);
    }
  }

  const isDashboard = pathname.startsWith('/dashboard');
  const isProtectedApi =
    pathname.startsWith('/api') &&
    !PUBLIC_API_PATHS.some((p) => pathname.startsWith(p));

  if (!isDashboard && !isProtectedApi) return NextResponse.next();

  let cookieValue = request.cookies.get('ats_session')?.value;
  let session = cookieValue ? extractSession(cookieValue) : null;

  // Fallback: unified platform_session (cross-subdomain SSO)
  if (!session) {
    const platformToken = request.cookies.get('platform_session')?.value;
    if (platformToken) {
      const platformPayload = extractSession(platformToken);
      if (platformPayload?.userId) {
        session = {
          userId: platformPayload.userId,
          role: platformPayload.role ?? 'ADMIN',
          organizationId: platformPayload.organizationId ?? null,
        };
      } else if (platformToken.includes('.')) {
        try {
          const json = atob(platformToken.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'));
          const p = JSON.parse(json) as { atsUserId?: string; role?: string; atsOrgId?: string };
          if (p.atsUserId) {
            session = {
              userId: p.atsUserId,
              role: p.role === 'SUPER_ADMIN' ? 'SUPER_ADMIN' : 'ADMIN',
              organizationId: p.atsOrgId ?? null,
            };
          }
        } catch { /* ignore */ }
      }
    }
  }

  if (!session) {
    if (isDashboard) {
      const landing = process.env.NEXT_PUBLIC_LANDING_URL || process.env.LANDING_URL || '';
      if (landing) {
        return NextResponse.redirect(`${landing.replace(/\/$/, '')}/login?redirect=${encodeURIComponent(request.url)}`);
      }
      const loginUrl = new URL('/login', request.url);
      loginUrl.searchParams.set('from', pathname);
      return NextResponse.redirect(loginUrl);
    }
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  // Role-based route guards
  const role = session.role;

  // Guard /api/super-admin — redirect to unified platform (legacy API)
  if (pathname.startsWith('/api/super-admin')) {
    return NextResponse.json(
      { error: 'Super Admin moved to unified platform. Use workflow.mk/super-admin' },
      { status: 410 },
    );
  }

  // Suspended tenants: block all non-auth API calls and dashboard access
  // (isSuspended is not in the session cookie — skip check here for performance;
  //  withOrg / withOrgPermission guards hit the DB and can enforce this.
  //  Add a dedicated check only if you want to catch it at middleware level too.)

  // ADMIN-only paths
  const adminOnlyPaths = ['/dashboard/settings/users', '/dashboard/settings/audit-log'];
  const isAdminOnly = adminOnlyPaths.some((p) => pathname.startsWith(p));
  if (isAdminOnly && !['ADMIN', 'SUPER_ADMIN'].includes(role)) {
    return NextResponse.redirect(new URL('/dashboard', request.url));
  }

  // Settings section — ADMIN, RECRUITER, HIRING_MANAGER only (not INTERVIEWER or VIEWER)
  const managersOnlyPaths = ['/dashboard/settings'];
  const isManagersOnly = managersOnlyPaths.some((p) => pathname.startsWith(p));
  const managerRoles = ['ADMIN', 'RECRUITER', 'HIRING_MANAGER'];
  if (isManagersOnly && !managerRoles.includes(role)) {
    return NextResponse.redirect(new URL('/dashboard', request.url));
  }

  // Analytics / Reports — requires VIEW_ANALYTICS permission (INTERVIEWER is excluded)
  const analyticsOnlyPaths = ['/dashboard/analytics', '/dashboard/reports'];
  const isAnalyticsOnly = analyticsOnlyPaths.some((p) => pathname.startsWith(p));
  const analyticsRoles = ['ADMIN', 'RECRUITER', 'HIRING_MANAGER', 'VIEWER'];
  if (isAnalyticsOnly && !analyticsRoles.includes(role)) {
    return NextResponse.redirect(new URL('/dashboard', request.url));
  }

  // Forward session fields in read-only headers so server components can read without a DB call
  const res = NextResponse.next();
  res.headers.set('x-user-id', session.userId);
  res.headers.set('x-user-role', session.role);
  if (session.organizationId) res.headers.set('x-org-id', session.organizationId);
  return res;
}

export const config = {
  matcher: ['/dashboard/:path*', '/super-admin/:path*', '/api/:path*'],
};