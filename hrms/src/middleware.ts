import { NextRequest, NextResponse } from "next/server";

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
function getDefaultRouteForRole(role: string): string {
  if (role === 'SUPER_ADMIN') return '/super-admin';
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
  const { pathname } = request.nextUrl;

  // Unified platform: redirect legacy super-admin to landing command center
  if (pathname.startsWith('/super-admin') || pathname.startsWith('/api/super-admin')) {
    const landing = process.env.NEXT_PUBLIC_LANDING_URL || process.env.LANDING_URL || '';
    if (landing) {
      if (pathname.startsWith('/api/')) {
        return NextResponse.json(
          { error: 'Super Admin moved to unified platform. Use workflow.mk/super-admin' },
          { status: 410 },
        );
      }
      return NextResponse.redirect(`${landing.replace(/\/$/, '')}/super-admin`);
    }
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
      return NextResponse.json(
        {
          error: 'This is a read-only demo. Sign up to create your own company.',
          code: 'DEMO_READONLY',
        },
        { status: 403 },
      );
    }
  }
  // ────────────────────────────────────────────────────────────────────────

  // Legacy dashboard → HRMS dashboard (covers /dashboard and any subpath)
  if (pathname === "/dashboard" || pathname.startsWith("/dashboard/")) {
    return NextResponse.redirect(new URL("/hrms/dashboard", request.url));
  }

  // Bare /hrms path → redirect to dashboard (no page.tsx exists for bare /hrms)
  if (pathname === "/hrms") {
    return NextResponse.redirect(new URL("/hrms/dashboard", request.url));
  }

  // Canonicalise old `/hrms/login` and `/hrms/signup` to `/login` and `/signup`
  if (pathname === "/hrms/login") {
    return NextResponse.redirect(new URL("/login", request.url));
  }
  if (pathname === "/hrms/signup") {
    return NextResponse.redirect(new URL("/signup", request.url));
  }
  if (pathname === "/hrms/forgot-password") {
    return NextResponse.redirect(new URL("/forgot-password", request.url));
  }

  // ── Super Admin guard (legacy — only if landing URL not configured) ─────
  if (pathname.startsWith("/super-admin") || pathname.startsWith("/api/super-admin")) {
    const hrmsSession = request.cookies.get("hrms_session");
    const sessionValue = hrmsSession?.value;
    const role = sessionValue ? getRoleFromCookie(sessionValue) : null;

    if (!sessionValue || sessionValue.trim() === "" || !role) {
      if (pathname.startsWith("/api/")) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
      }
      const landing = process.env.NEXT_PUBLIC_LANDING_URL || process.env.LANDING_URL || '';
      if (landing) {
        return NextResponse.redirect(`${landing.replace(/\/$/, '')}/login?redirect=/super-admin`);
      }
      const loginUrl = new URL("/login", request.url);
      loginUrl.searchParams.set("redirect", pathname);
      return NextResponse.redirect(loginUrl);
    }

    if (role !== "SUPER_ADMIN") {
      if (pathname.startsWith("/api/")) {
        return NextResponse.json({ error: "Forbidden: Super Admin only" }, { status: 403 });
      }
      return NextResponse.redirect(new URL("/hrms/dashboard", request.url));
    }
  }

  // HRMS session guard for protected HRMS workspace routes
  const isProtectedHrms = HRMS_PROTECTED_PREFIXES.some(
    (p) => pathname === p || pathname.startsWith(p + "/"),
  );
  if (isProtectedHrms) {
    let hrmsSession = request.cookies.get("hrms_session");
    let sessionValue = hrmsSession?.value;

    // Fallback: unified platform_session
    if (!sessionValue || sessionValue.trim() === "") {
      const platformToken = request.cookies.get("platform_session")?.value;
      if (platformToken?.includes('.')) {
        try {
          const json = atob(platformToken.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'));
          const p = JSON.parse(json) as { hrmsAuthUserId?: string; role?: string };
          if (p.hrmsAuthUserId) {
            const role = p.role === 'SUPER_ADMIN' ? 'SUPER_ADMIN' : 'HR_ADMIN';
            const secret = process.env.SESSION_SECRET || '';
            if (secret) {
              const sessionData = `${p.hrmsAuthUserId}|${role}`;
              // Middleware cannot easily HMAC — rely on hrms_session from unified login
              // For dev without shared cookies, redirect to landing login
            }
          }
        } catch { /* ignore */ }
      }
    }

    if (!sessionValue || sessionValue.trim() === "") {
      const landing = process.env.NEXT_PUBLIC_LANDING_URL || process.env.LANDING_URL || '';
      if (landing) {
        return NextResponse.redirect(`${landing.replace(/\/$/, '')}/login?redirect=${encodeURIComponent(request.url)}`);
      }
      const loginUrl = new URL("/login", request.url);
      loginUrl.searchParams.set("redirect", pathname);
      return NextResponse.redirect(loginUrl);
    }

  }

  // If the user already has a session and visits /login or /signup,
  // redirect them to the role-specific default landing page.
  if (pathname === "/login" || pathname === "/signup") {
    const hrmsSession = request.cookies.get("hrms_session");
    const sessionValue = hrmsSession?.value;

    if (sessionValue && sessionValue.trim() !== "") {
      const role = getRoleFromCookie(sessionValue);
      const defaultRoute = getDefaultRouteForRole(role ?? "");
      return NextResponse.redirect(new URL(defaultRoute, request.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/login",
    "/signup",
    "/forgot-password",
    "/dashboard/:path*",
    "/hrms/:path*",
    "/api/hrms/:path*",
    "/super-admin/:path*",
    "/api/super-admin/:path*",
  ],
};
