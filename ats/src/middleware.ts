import { NextRequest, NextResponse } from 'next/server';
import { publicRedirectOrigin, PRODUCTION_URLS } from '@/lib/platform-urls';
import { buildContentSecurityPolicy, createCspNonce } from '@/lib/csp';

function landingOrigin(request: NextRequest) {
  return publicRedirectOrigin(request.url, (n) => request.headers.get(n), PRODUCTION_URLS.landing);
}

function appOrigin(request: NextRequest) {
  return publicRedirectOrigin(request.url, (n) => request.headers.get(n), PRODUCTION_URLS.ats);
}

function applyCsp(
  response: NextResponse,
  nonce: string,
  opts?: { frameAncestors?: string },
): NextResponse {
  response.headers.set('Content-Security-Policy', buildContentSecurityPolicy(nonce, opts));
  return response;
}

function nextWithCsp(request: NextRequest, nonce: string): NextResponse {
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set('x-nonce', nonce);
  const embeddable = request.nextUrl.pathname.startsWith('/embed/');
  return applyCsp(
    NextResponse.next({ request: { headers: requestHeaders } }),
    nonce,
    embeddable ? { frameAncestors: '*' } : undefined,
  );
}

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
  '/api/auth/sso',
  '/api/auth/sso/oidc',
  '/api/auth/sso/saml',
  '/api/auth/mfa',
  '/api/auth/platform-handoff',
  '/api/scim',
  '/api/integrations/oauth',
  '/api/webhooks',
  '/api/billing/webhook',
  '/api/zapier/webhook',
  '/api/careers',
  '/api/dei/self-id',
  '/api/jobs/public',
  '/api/health',
  '/api/blog',
  '/api/admin/seed-demo',
  '/api/platform/internal',
  '/api/internal/jobs',
  '/api/assessments/take',
  '/api/cron',
];

/** Token-gated public assessment APIs: /api/assessments/<48-hex>/(answer|submit|run|proctoring-event)? */
function isPublicAssessmentApi(pathname: string): boolean {
  return /^\/api\/assessments\/[a-f0-9]{32,64}(\/(answer|submit|run|proctoring-event))?\/?$/.test(
    pathname,
  );
}

const DEMO_READONLY_METHODS = new Set(['POST', 'PATCH', 'PUT', 'DELETE']);
const DEMO_WRITE_ALLOWLIST = [
  '/api/auth/logout',
  '/api/auth/login',
  '/api/auth/demo',
  '/api/billing/webhook',
  '/api/webhooks',
  '/api/admin/seed-demo',
  '/api/sso/generate', // allow demo users to launch HRMS when SSO is configured
];

type EdgeSession = {
  userId: string;
  role: string;
  organizationId?: string | null;
};

function base64UrlToBytes(input: string): Uint8Array {
  const pad = '='.repeat((4 - (input.length % 4)) % 4);
  const b64 = (input + pad).replace(/-/g, '+').replace(/_/g, '/');
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

/**
 * Verify HS256 JWT with Web Crypto (Edge-safe). Rejects forged cookies.
 * Secrets: JWT_SECRET for ats_session; PLATFORM_SESSION_SECRET || JWT_SECRET for platform_session.
 */
async function verifyHs256Jwt(
  token: string,
  secret: string,
): Promise<Record<string, unknown> | null> {
  const JWT_RE = /^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/;
  if (!JWT_RE.test(token) || !secret) return null;
  try {
    const [headerB64, payloadB64, sigB64] = token.split('.');
    const key = await crypto.subtle.importKey(
      'raw',
      new TextEncoder().encode(secret),
      { name: 'HMAC', hash: 'SHA-256' },
      false,
      ['verify'],
    );
    const valid = await crypto.subtle.verify(
      'HMAC',
      key,
      base64UrlToBytes(sigB64) as BufferSource,
      new TextEncoder().encode(`${headerB64}.${payloadB64}`),
    );
    if (!valid) return null;

    const json = new TextDecoder().decode(base64UrlToBytes(payloadB64));
    const payload = JSON.parse(json) as Record<string, unknown>;
    if (typeof payload.exp === 'number' && payload.exp < Date.now() / 1000) return null;
    return payload;
  } catch {
    return null;
  }
}

async function extractAtsSession(cookieValue: string): Promise<EdgeSession | null> {
  const secret = process.env.JWT_SECRET;
  if (!secret) return null;
  const payload = await verifyHs256Jwt(cookieValue, secret);
  if (!payload) return null;
  const userId = typeof payload.userId === 'string' ? payload.userId : null;
  if (!userId) return null;
  return {
    userId,
    role: typeof payload.role === 'string' ? payload.role : 'VIEWER',
    organizationId:
      typeof payload.organizationId === 'string' ? payload.organizationId : null,
  };
}

async function extractPlatformSession(cookieValue: string): Promise<EdgeSession | null> {
  const secret = process.env.PLATFORM_SESSION_SECRET || process.env.JWT_SECRET;
  if (!secret) return null;
  const payload = await verifyHs256Jwt(cookieValue, secret);
  if (!payload) return null;

  // Native platform JWT shape (platformUserId from landing, or userId)
  const platformUserId =
    typeof payload.platformUserId === 'string'
      ? payload.platformUserId
      : typeof payload.userId === 'string'
        ? payload.userId
        : null;
  if (platformUserId && payload.role === 'SUPER_ADMIN') {
    return {
      userId: platformUserId,
      role: 'SUPER_ADMIN',
      organizationId:
        typeof payload.atsOrgId === 'string'
          ? payload.atsOrgId
          : typeof payload.organizationId === 'string'
            ? payload.organizationId
            : null,
    };
  }

  if (typeof payload.userId === 'string') {
    return {
      userId: payload.userId,
      role: typeof payload.role === 'string' ? payload.role : 'ADMIN',
      organizationId:
        typeof payload.organizationId === 'string' ? payload.organizationId : null,
    };
  }

  // Cross-app SSO shape
  if (typeof payload.atsUserId === 'string') {
    return {
      userId: payload.atsUserId,
      role: payload.role === 'SUPER_ADMIN' ? 'SUPER_ADMIN' : 'ADMIN',
      organizationId: typeof payload.atsOrgId === 'string' ? payload.atsOrgId : null,
    };
  }

  return null;
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const nonce = createCspNonce();

  // Defense-in-depth for CVE-2025-29927 (also fixed by Next.js >= 15.2.3)
  if (request.headers.has('x-middleware-subrequest')) {
    return applyCsp(new NextResponse('Forbidden', { status: 403 }), nonce);
  }

  // Unified suite: standalone ATS signup disabled — use landing /register
  if (pathname === '/signup') {
    return applyCsp(
      NextResponse.redirect(`${landingOrigin(request)}/register`),
      nonce,
    );
  }

  // Demo read-only guard — block mutating API calls for demo org sessions
  if (
    pathname.startsWith('/api/') &&
    DEMO_READONLY_METHODS.has(request.method) &&
    !DEMO_WRITE_ALLOWLIST.some((p) => pathname.startsWith(p)) &&
    !PUBLIC_API_PATHS.some((p) => pathname.startsWith(p))
  ) {
    if (request.cookies.get('ats_is_demo')?.value === '1') {
      return applyCsp(
        NextResponse.json(
          {
            error: 'This is a read-only demo. Sign up to create your own company.',
            code: 'DEMO_READONLY',
          },
          { status: 403 },
        ),
        nonce,
      );
    }
  }

  // Unified platform: redirect legacy super-admin to landing command center
  if (pathname.startsWith('/super-admin')) {
    const landing = landingOrigin(request);
    return applyCsp(NextResponse.redirect(`${landing}/super-admin`), nonce);
  }

  // Unified platform: operator bootstrap lives on the landing app (single
  // platform identity). The legacy per-app /setup bootstrap API is retired.
  if (pathname === '/setup') {
    const landing = landingOrigin(request);
    return applyCsp(NextResponse.redirect(`${landing}/setup`), nonce);
  }

  const isDashboard = pathname.startsWith('/dashboard');
  const isProtectedApi =
    pathname.startsWith('/api') &&
    !PUBLIC_API_PATHS.some((p) => pathname.startsWith(p)) &&
    !isPublicAssessmentApi(pathname);

  if (!isDashboard && !isProtectedApi) return nextWithCsp(request, nonce);

  let session: EdgeSession | null = null;
  const atsCookie = request.cookies.get('ats_session')?.value;
  if (atsCookie) {
    session = await extractAtsSession(atsCookie);
  }

  if (!session) {
    const platformToken = request.cookies.get('platform_session')?.value;
    if (platformToken) {
      session = await extractPlatformSession(platformToken);
    }
  }

  if (!session) {
    if (isDashboard) {
      const loginUrl = new URL('/login', `${appOrigin(request)}/`);
      loginUrl.searchParams.set('redirect', pathname);
      return applyCsp(NextResponse.redirect(loginUrl), nonce);
    }
    return applyCsp(NextResponse.json({ error: 'Unauthorized' }, { status: 401 }), nonce);
  }

  const role = session.role;

  if (pathname.startsWith('/api/super-admin')) {
    return applyCsp(
      NextResponse.json(
        { error: 'Super Admin moved to unified platform. Use the main landing site /super-admin' },
        { status: 410 },
      ),
      nonce,
    );
  }

  const adminOnlyPaths = ['/dashboard/settings/users', '/dashboard/settings/audit-log'];
  const isAdminOnly = adminOnlyPaths.some((p) => pathname.startsWith(p));
  if (isAdminOnly && !['ADMIN', 'SUPER_ADMIN'].includes(role)) {
    return applyCsp(NextResponse.redirect(new URL('/dashboard', `${appOrigin(request)}/`)), nonce);
  }

  const managersOnlyPaths = ['/dashboard/settings'];
  const isManagersOnly = managersOnlyPaths.some((p) => pathname.startsWith(p));
  const managerRoles = ['ADMIN', 'RECRUITER', 'HIRING_MANAGER'];
  if (isManagersOnly && !managerRoles.includes(role)) {
    return applyCsp(NextResponse.redirect(new URL('/dashboard', `${appOrigin(request)}/`)), nonce);
  }

  const analyticsOnlyPaths = ['/dashboard/analytics', '/dashboard/reports'];
  const isAnalyticsOnly = analyticsOnlyPaths.some((p) => pathname.startsWith(p));
  const analyticsRoles = ['ADMIN', 'RECRUITER', 'HIRING_MANAGER', 'VIEWER'];
  if (isAnalyticsOnly && !analyticsRoles.includes(role)) {
    return applyCsp(NextResponse.redirect(new URL('/dashboard', `${appOrigin(request)}/`)), nonce);
  }

  // Org MFA policy: until enrolled, only allow settings + MFA APIs + logout
  if (request.cookies.get('mfa_enroll_required')?.value === '1') {
    const allowed =
      pathname.startsWith('/dashboard/settings') ||
      pathname.startsWith('/api/auth/mfa') ||
      pathname.startsWith('/api/auth/logout') ||
      pathname.startsWith('/api/auth/session') ||
      pathname === '/api/settings/sso';
    if (!allowed) {
      if (isDashboard) {
        return applyCsp(
          NextResponse.redirect(new URL('/dashboard/settings?mfa=1', `${appOrigin(request)}/`)),
          nonce,
        );
      }
      return applyCsp(
        NextResponse.json(
          { error: 'MFA enrollment required', code: 'MFA_ENROLLMENT_REQUIRED' },
          { status: 403 },
        ),
        nonce,
      );
    }
  }

  // Do NOT forward x-user-id / x-org-id — APIs must use getSession() (verified + DB-backed).
  // Forwarding unverified/forgable request headers created a fragile trust boundary.
  return nextWithCsp(request, nonce);
}

export const config = {
  // Include marketing/HTML pages so nonce CSP applies everywhere (not only auth routes).
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|txt|xml|woff2?)$).*)',
  ],
};
