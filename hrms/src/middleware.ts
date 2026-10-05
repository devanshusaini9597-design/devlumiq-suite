import { NextRequest, NextResponse } from "next/server";
import { publicRedirectOrigin, PRODUCTION_URLS } from "@/lib/platform-urls";
import { buildContentSecurityPolicy, createCspNonce } from "@/lib/csp";

function landingOrigin(request: NextRequest) {
  return publicRedirectOrigin(request.url, (n) => request.headers.get(n), PRODUCTION_URLS.landing);
}

function appOrigin(request: NextRequest) {
  return publicRedirectOrigin(request.url, (n) => request.headers.get(n), PRODUCTION_URLS.hrms);
}

// HRMS route protection + legacy redirects
// - Marketing site continues to live at `/` (untouched)
// - `/login` and `/signup` are the canonical HRMS auth pages
// - Legacy `/hrms/login` and `/hrms/signup` redirect to the canonical pages
// - All `/dashboard/*` (legacy) redirect into the HRMS workspace

const HRMS_PROTECTED_PREFIXES = [
  "/hrms/dashboard",
  "/hrms/analytics",
  "/hrms/team-dashboard",
  "/hrms/employees",
  "/hrms/departments",
  "/hrms/designations",
  "/hrms/org-chart",
  "/hrms/directory",
  "/hrms/attendance",
  "/hrms/timesheets",
  "/hrms/leave",
  "/hrms/payroll",
  "/hrms/payslips",
  "/hrms/performance",
  "/hrms/recruitment",
  "/hrms/onboarding",
  "/hrms/training",
  "/hrms/assets",
  "/hrms/documents",
  "/hrms/reports",
  "/hrms/settings",
  "/hrms/audit-logs",
  "/hrms/tax",
  // Phase 10 enterprise modules (were missing — unauthenticated access possible)
  "/hrms/expenses",
  "/hrms/benefits",
  "/hrms/offboarding",
  "/hrms/calendar",
  "/hrms/helpdesk",
  "/hrms/jobs",
  "/hrms/surveys",
  "/hrms/compensation",
  "/hrms/announcements",
  "/hrms/doc-templates",
  "/hrms/shifts",
  "/hrms/holidays",
  "/hrms/profile",
  "/hrms/setup",
];

function applyCsp(response: NextResponse, nonce: string): NextResponse {
  response.headers.set("Content-Security-Policy", buildContentSecurityPolicy(nonce));
  return response;
}

function nextWithCsp(request: NextRequest, nonce: string): NextResponse {
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-nonce", nonce);
  return applyCsp(
    NextResponse.next({ request: { headers: requestHeaders } }),
    nonce,
  );
}

/**
 * Parse the role from the HRMS session cookie value.
 * Cookie format: "userId|ROLE" (written by writeHrmsSession / self-heal).
 * Falls back gracefully for legacy cookies that contain only a userId.
 */
function getRoleFromCookie(cookieValue: string): string | null {
  try {
    const decoded = decodeURIComponent(cookieValue);
    const parts = decoded.split("|");
    if (parts.length >= 2 && parts[1]) return parts[1];
  } catch {}
  return null;
}

/**
 * Returns the canonical landing page for each HRMS role.
 * Must stay in sync with getRoleDefaultRoute() in hrms-permissions.ts.
 */
function getDefaultRouteForRole(role: string, request: NextRequest): string {
  if (role === 'SUPER_ADMIN') {
    const isDemo = request.cookies.get('demo_mode')?.value === 'true';
    if (isDemo) return '/hrms/dashboard';
    return `${landingOrigin(request)}/super-admin`;
  }
  return "/hrms/dashboard";
}

const DEMO_READONLY_METHODS = new Set(['POST', 'PATCH', 'PUT', 'DELETE']);

/** Routes that demo users ARE allowed to write to (logout, profile-read etc.) */
const DEMO_WRITE_ALLOWLIST = [
  '/api/auth/logout',
  '/api/auth/login',
  '/api/billing/webhook',   // Stripe webhook — no session
  '/api/hrms/sync/employee', // ATS sync — authenticated via x-sync-secret
];

export function middleware(request: NextRequest) {
  try {
    return runMiddleware(request);
  } catch (err) {
    console.error('[hrms middleware]', err);
    // Never surface MIDDLEWARE_INVOCATION_FAILED for recoverable failures.
    return NextResponse.next();
  }
}

function runMiddleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const nonce = createCspNonce();

  // Unified platform: redirect legacy super-admin to landing command center
  if (pathname.startsWith('/super-admin') || pathname.startsWith('/api/super-admin')) {
    const landing = landingOrigin(request);
    if (pathname.startsWith('/api/')) {
      return applyCsp(
        NextResponse.json(
          { error: 'Super Admin moved to unified platform. Use the main landing site /super-admin' },
          { status: 410 },
        ),
        nonce,
      );
    }
    return applyCsp(NextResponse.redirect(`${landing}/super-admin`), nonce);
  }

  // ── Phase 9.1: Demo read-only guard ─────────────────────────────────────
  // Block all mutating requests to /api/hrms/* for demo company sessions.
  if (
    pathname.startsWith('/api/hrms/') &&
    DEMO_READONLY_METHODS.has(request.method) &&
    !DEMO_WRITE_ALLOWLIST.some((p) => pathname.startsWith(p))
  ) {
    const isDemo = request.cookies.get('hrms_is_demo')?.value;
    if (isDemo === '1') {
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
  // ────────────────────────────────────────────────────────────────────────

  // Legacy dashboard → HRMS dashboard (covers /dashboard and any subpath)
  if (pathname === "/dashboard" || pathname.startsWith("/dashboard/")) {
    return applyCsp(NextResponse.redirect(new URL("/hrms/dashboard", `${appOrigin(request)}/`)), nonce);
  }

  // Bare /hrms path → redirect to dashboard (no page.tsx exists for bare /hrms)
  if (pathname === "/hrms") {
    return applyCsp(NextResponse.redirect(new URL("/hrms/dashboard", `${appOrigin(request)}/`)), nonce);
  }

  // Unified platform: operator bootstrap lives on the landing app (single
  // platform identity). The legacy per-app /setup bootstrap API is retired.
  if (pathname === "/setup") {
    const landing = landingOrigin(request);
    return applyCsp(NextResponse.redirect(`${landing}/setup`), nonce);
  }

  // Canonicalise old `/hrms/login` and `/hrms/signup` to `/login` and landing `/register`
  if (pathname === "/hrms/login") {
    return applyCsp(NextResponse.redirect(new URL("/login", `${appOrigin(request)}/`)), nonce);
  }
  if (pathname === "/hrms/signup" || pathname === "/signup") {
    const landing = landingOrigin(request);
    return applyCsp(NextResponse.redirect(`${landing}/register`), nonce);
  }
  if (pathname === "/hrms/forgot-password") {
    return applyCsp(NextResponse.redirect(new URL("/forgot-password", `${appOrigin(request)}/`)), nonce);
  }

  // ── Super Admin guard (legacy — unreachable; /super-admin redirects above) ─

  // HRMS session guard for protected HRMS workspace routes
  const isProtectedHrms = HRMS_PROTECTED_PREFIXES.some(
    (p) => pathname === p || pathname.startsWith(p + "/"),
  );
  if (isProtectedHrms) {
    const sessionValue = request.cookies.get("hrms_session")?.value;

    // platform_session alone is not accepted here — Edge middleware must not
    // decode JWTs without verification. Unified login sets hrms_session after
    // a verified exchange; missing hrms_session → login redirect below.

    if (!sessionValue || sessionValue.trim() === "") {
      const loginUrl = new URL("/login", `${appOrigin(request)}/`);
      loginUrl.searchParams.set("redirect", pathname);
      return applyCsp(NextResponse.redirect(loginUrl), nonce);
    }

    // Org MFA policy: until enrolled, only allow settings (MFA setup) — pages AND APIs
    if (request.cookies.get("mfa_enroll_required")?.value === "1") {
      const allowedPage =
        pathname.startsWith("/hrms/settings") ||
        pathname.startsWith("/hrms/profile");
      const allowedApi =
        pathname.startsWith("/api/auth/mfa") ||
        pathname.startsWith("/api/auth/logout") ||
        pathname.startsWith("/api/auth/session") ||
        pathname.startsWith("/api/hrms/settings");
      if (pathname.startsWith("/api/")) {
        if (!allowedApi) {
          return applyCsp(
            NextResponse.json(
              { error: "MFA enrollment required", code: "MFA_ENROLL_REQUIRED" },
              { status: 403 },
            ),
            nonce,
          );
        }
      } else if (!allowedPage) {
        return applyCsp(
          NextResponse.redirect(new URL("/hrms/settings?mfa=1", `${appOrigin(request)}/`)),
          nonce,
        );
      }
    }
  }

  // If the user already has a session and visits /login, redirect to dashboard.
  if (pathname === "/login") {
    const hrmsSession = request.cookies.get("hrms_session");
    const sessionValue = hrmsSession?.value;

    if (sessionValue && sessionValue.trim() !== "") {
      const role = getRoleFromCookie(sessionValue);
      const defaultRoute = getDefaultRouteForRole(role ?? "", request);
      try {
        const target =
          defaultRoute.startsWith('http://') || defaultRoute.startsWith('https://')
            ? defaultRoute
            : new URL(defaultRoute, `${appOrigin(request)}/`);
        return applyCsp(NextResponse.redirect(target), nonce);
      } catch {
        return applyCsp(NextResponse.redirect(new URL('/hrms/dashboard', `${appOrigin(request)}/`)), nonce);
      }
    }
  }

  return nextWithCsp(request, nonce);
}

export const config = {
  // Include marketing/HTML pages so nonce CSP applies everywhere (not only auth routes).
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|txt|xml|woff2?)$).*)",
  ],
};
