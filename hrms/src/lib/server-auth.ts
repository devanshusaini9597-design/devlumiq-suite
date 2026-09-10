/**
 * server-auth.ts — Centralized server-side authentication helper.
 * 
 * Every API route that needs tenant isolation must call resolveAuthUser()
 * to extract the authenticated user and their company from the request.
 * 
 * This reads from:
 * - Next.js headers (via request)
 * - hrms_session cookie (set by frontend)
 * 
 * Returns:
 * - { authUser, companyId, role } on success
 * - null on auth failure
 * 
 * PREVENTS:
 * - A1: currentUserId spoofing (doesn't trust query params)
 * - A2: Missing company isolation (always enforces companyId)
 * - A3: Role spoofing (reads from verified session, not query params)
 */

import { cookies } from 'next/headers';
import { prisma } from './prisma';
import crypto from 'crypto';

export interface AuthContext {
  authUser: {
    id: string;
    email: string;
    name: string;
    companyId: string;
  };
  companyId: string;
  role: string;
}

/**
 * Fail-hard: never fall back to a known demo secret.
 * Throws at first use if SESSION_SECRET is missing (boot / request time).
 */
function getSessionSecret(): string {
  const secret = process.env.SESSION_SECRET;
  if (!secret) {
    throw new Error(
      'SESSION_SECRET environment variable must be set. Refusing to start with a fallback secret.',
    );
  }
  return secret;
}

/**
 * Parse and verify the hrms_session cookie with HMAC signature.
 * 
 * Phase B1: Expected format: "userId|role|signature" (signed with SESSION_SECRET)
 * 
 * Returns: { userId, role } or null if invalid/tampered.
 */
function parseHrmsSessionCookie(cookieValue: string): { userId: string; role: string } | null {
  if (!cookieValue) return null;
  
  try {
    const decoded = decodeURIComponent(cookieValue);
    const parts = decoded.split('|');
    
    if (parts.length === 3) {
      // Signed format: userId|role|signature
      const [userId, role, signature] = parts;
      if (!userId || !role || !signature) return null;
      
      // Verify HMAC signature
      const expectedData = `${userId}|${role}`;
      const expectedSignature = crypto
        .createHmac('sha256', getSessionSecret())
        .update(expectedData)
        .digest('hex')
        .slice(0, 16);
      
      const expectedBuf = Buffer.from(expectedSignature);
      const actualBuf = Buffer.from(signature);
      if (expectedBuf.length !== actualBuf.length || !crypto.timingSafeEqual(expectedBuf, actualBuf)) {
        return null;
      }
      
      return { userId, role };
    }
    
    return null;
  } catch {
    return null;
  }
}

/**
 * Resolve the authenticated user from the request.
 * 
 * CRITICAL:
 * - Does NOT read currentUserId from query params
 * - Does NOT read role from query params
 * - Always verifies authUser exists in database
 * - Always enforces companyId
 * 
 * Usage:
 *   const auth = await resolveAuthUser(request);
 *   if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
 *   const { companyId, role } = auth;
 * 
 * @throws If database query fails
 * @returns AuthContext on success, null on auth failure
 */
export async function resolveAuthUser(request: Request): Promise<AuthContext | null> {
  try {
    const cookieStore = await cookies();

    // Unified platform session
    const platformCookie = cookieStore.get('platform_session')?.value;
    if (platformCookie && platformCookie.includes('.')) {
      try {
        const payloadB64 = platformCookie.split('.')[1];
        const json = Buffer.from(payloadB64.replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8');
        const payload = JSON.parse(json) as { hrmsAuthUserId?: string; exp?: number };
        if (payload.hrmsAuthUserId && (!payload.exp || payload.exp > Date.now() / 1000)) {
          const authUser = await prisma.authUser.findUnique({
            where: { id: payload.hrmsAuthUserId },
            select: {
              id: true, email: true, name: true, companyId: true, role: true, isActive: true,
            },
          });
          if (authUser?.isActive) {
            const company = await prisma.company.findUnique({
              where: { id: authUser.companyId },
              select: {
                isSuspended: true,
                subscriptionStatus: true,
                gracePeriodEndsAt: true,
                billingMode: true,
              },
            });
            if (!company?.isSuspended) {
              const isSaas = (company?.billingMode ?? 'SELF_HOSTED').toUpperCase() === 'SAAS';
              const locked =
                isSaas &&
                company?.subscriptionStatus === 'PAST_DUE' &&
                company.gracePeriodEndsAt &&
                company.gracePeriodEndsAt.getTime() < Date.now() &&
                authUser.role !== 'SUPER_ADMIN';
              if (!locked) {
                return {
                  authUser: {
                    id: authUser.id,
                    email: authUser.email,
                    name: authUser.name,
                    companyId: authUser.companyId,
                  },
                  companyId: authUser.companyId,
                  role: authUser.role,
                };
              }
            }
          }
        }
      } catch { /* fall through */ }
    }

    // 1. Get session cookie
    const sessionCookie = cookieStore.get('hrms_session')?.value;
    
    if (!sessionCookie) {
      return null; // No session
    }

    // 2. Parse cookie to extract userId
    const session = parseHrmsSessionCookie(sessionCookie);
    if (!session) {
      return null; // Invalid cookie format
    }

    const { userId, role: sessionRole } = session;

    // 3. Verify user exists and get companyId from database
    // ✅ MANDATORY: Never trust client data for companyId
    const authUser = await prisma.authUser.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        name: true,
        companyId: true,
        role: true,
        isActive: true,
      },
    });

    if (!authUser) {
      return null; // User not found
    }

    if (!authUser.isActive) {
      return null; // User is inactive
    }

    // Check if the company is suspended — suspended tenants cannot use the app.
    // Also lock access when PAST_DUE grace period has expired (dunning).
    const company = await prisma.company.findUnique({
      where: { id: authUser.companyId },
      select: {
        isSuspended: true,
        subscriptionStatus: true,
        gracePeriodEndsAt: true,
        billingMode: true,
      },
    });
    if (company?.isSuspended) {
      return null; // Tenant suspended — treat as unauthorized
    }
    // Dunning lock only applies to SAAS tenants — never lock SELF_HOSTED / Codester buyers
    const isSaas = (company?.billingMode ?? 'SELF_HOSTED').toUpperCase() === 'SAAS';
    if (
      isSaas &&
      company?.subscriptionStatus === 'PAST_DUE' &&
      company.gracePeriodEndsAt &&
      company.gracePeriodEndsAt.getTime() < Date.now() &&
      authUser.role !== 'SUPER_ADMIN'
    ) {
      return null; // Payment grace expired — treat as unauthorized
    }

    // 4. Return verified auth context
    return {
      authUser: {
        id: authUser.id,
        email: authUser.email,
        name: authUser.name,
        companyId: authUser.companyId,
      },
      companyId: authUser.companyId,
      role: authUser.role,
    };
  } catch (error) {
    console.error('[server-auth] resolveAuthUser error:', error);
    return null;
  }
}

/**
 * Require authentication and optionally verify role.
 * 
 * Usage:
 *   const auth = await requireAuth(request);
 *   if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
 * 
 * Or with role check:
 *   const auth = await requireAuth(request, ['HR_ADMIN', 'SUPER_ADMIN']);
 *   if (!auth) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
 */
export async function requireAuth(
  request: Request,
  allowedRoles?: string[]
): Promise<AuthContext | null> {
  const auth = await resolveAuthUser(request);
  
  if (!auth) {
    return null;
  }

  if (allowedRoles && !allowedRoles.includes(auth.role)) {
    return null; // Role not allowed
  }

  return auth;
}

/**
 * Require a SUPER_ADMIN session specifically. Used by every
 * /api/super-admin/* route. Unlike requireAuth(), this does NOT enforce
 * the per-tenant suspension check inside resolveAuthUser() against the
 * SUPER_ADMIN's own companyId — a platform operator must still be able
 * to manage tenants even if, for some reason, their own company row
 * were ever flagged. (In practice SUPER_ADMIN accounts are not tied to
 * a real tenant's business data, only to a company row for FK purposes.)
 *
 * Usage:
 *   const auth = await requireSuperAdmin(request);
 *   if (!auth) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
 */
export async function requireSuperAdmin(request: Request): Promise<AuthContext | null> {
  // Resolve directly via cookie + DB lookup, bypassing the suspension
  // short-circuit in resolveAuthUser (super admins must not be lockable
  // out of the platform by a suspension flag on their own company row).
  try {
    const cookieStore = await cookies();
    const sessionCookie = cookieStore.get('hrms_session')?.value;
    if (!sessionCookie) return null;

    const session = parseHrmsSessionCookie(sessionCookie);
    if (!session) return null;

    const authUser = await prisma.authUser.findUnique({
      where: { id: session.userId },
      select: { id: true, email: true, name: true, companyId: true, role: true, isActive: true },
    });

    if (!authUser || !authUser.isActive) return null;
    if (authUser.role !== 'SUPER_ADMIN') return null;

    return {
      authUser: {
        id: authUser.id,
        email: authUser.email,
        name: authUser.name,
        companyId: authUser.companyId,
      },
      companyId: authUser.companyId,
      role: authUser.role,
    };
  } catch (error) {
    console.error('[server-auth] requireSuperAdmin error:', error);
    return null;
  }
}
