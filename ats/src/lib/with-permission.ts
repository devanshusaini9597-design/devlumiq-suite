import { NextRequest, NextResponse } from 'next/server';
import { getSession, SessionUser } from '@/lib/auth';
import { hasPermission, hasAnyPermission, Permission, Role } from '@/lib/roles';
import { prisma } from '@/lib/prisma';

/** Checks if the session's organization is suspended. Returns 403 if so. */
async function checkNotSuspended(organizationId: string): Promise<NextResponse | null> {
  const company = await prisma.company.findUnique({
    where: { id: organizationId },
    select: { isSuspended: true, isDemo: true },
  });
  if (!company || company.isDemo) return null;
  if (company.isSuspended) {
    return NextResponse.json(
      { error: 'Your account has been suspended. Please contact support.' },
      { status: 403 },
    );
  }
  return null;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type RouteContext = { params: Promise<any> };
type AuthedHandler<T extends RouteContext = RouteContext> = (
  req: NextRequest,
  ctx: T,
  session: SessionUser,
) => Promise<NextResponse> | NextResponse;

/**
 * Wraps an API route handler and enforces a single permission check.
 * Returns 401 if unauthenticated, 403 if missing permission or tenant suspended.
 *
 * Usage:
 *   export const POST = withPermission('CREATE_JOB', async (req, ctx, session) => { ... });
 */
export function withPermission<T extends RouteContext>(
  permission: Permission,
  handler: AuthedHandler<T>,
) {
  return async (req: NextRequest, ctx: T) => {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    // Enforce suspension for org-scoped users
    if (session.organizationId) {
      const suspendedError = await checkNotSuspended(session.organizationId);
      if (suspendedError) return suspendedError;
    }
    if (!hasPermission(session.role as Role, permission)) {
      return NextResponse.json(
        { error: 'Forbidden', required: permission },
        { status: 403 },
      );
    }
    return handler(req, ctx, session);
  };
}

/**
 * Like withPermission but accepts multiple permissions (OR logic by default).
 * Pass requireAll: true for AND logic.
 */
export function withAnyPermission<T extends RouteContext>(
  permissions: Permission[],
  handler: AuthedHandler<T>,
  requireAll = false,
) {
  return async (req: NextRequest, ctx: T) => {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    if (session.organizationId) {
      const suspendedError = await checkNotSuspended(session.organizationId);
      if (suspendedError) return suspendedError;
    }
    const role = session.role as Role;
    const granted = requireAll
      ? permissions.every((p) => hasPermission(role, p))
      : hasAnyPermission(role, permissions);

    if (!granted) {
      return NextResponse.json(
        { error: 'Forbidden', required: permissions },
        { status: 403 },
      );
    }
    return handler(req, ctx, session);
  };
}

/**
 * Restricts a route to SUPER_ADMIN role only.
 * Use on all /api/super-admin/* routes.
 */
export function withSuperAdmin<T extends RouteContext>(handler: AuthedHandler<T>) {
  return async (req: NextRequest, ctx: T) => {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    if (session.role !== 'SUPER_ADMIN') {
      return NextResponse.json({ error: 'Forbidden: Super Admin only' }, { status: 403 });
    }
    return handler(req, ctx, session);
  };
}

/**
 * Only requires authentication — no specific permission needed.
 * Use for routes that just need to know who the user is.
 * If the user belongs to an organization, also checks suspension.
 */
export function withAuth<T extends RouteContext>(handler: AuthedHandler<T>) {
  return async (req: NextRequest, ctx: T) => {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    if (session.organizationId) {
      const suspendedError = await checkNotSuspended(session.organizationId);
      if (suspendedError) return suspendedError;
    }
    return handler(req, ctx, session);
  };
}

/**
 * Like withAuth but ALSO requires a non-null organizationId.
 * Use on any route that queries tenant-scoped data to prevent cross-tenant leakage.
 * Returns 403 if the user has no organization assigned.
 */
export function withOrg<T extends RouteContext>(handler: AuthedHandler<T>) {
  return async (req: NextRequest, ctx: T) => {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    if (!session.organizationId) {
      return NextResponse.json(
        { error: 'Forbidden: no organization assigned to this account' },
        { status: 403 },
      );
    }
    const suspendedError = await checkNotSuspended(session.organizationId);
    if (suspendedError) return suspendedError;
    return handler(req, ctx, session);
  };
}

/**
 * Like withPermission but ALSO requires a non-null organizationId.
 */
export function withOrgPermission<T extends RouteContext>(
  permission: Permission,
  handler: AuthedHandler<T>,
) {
  return async (req: NextRequest, ctx: T) => {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    if (!session.organizationId) {
      return NextResponse.json(
        { error: 'Forbidden: no organization assigned to this account' },
        { status: 403 },
      );
    }
    const suspendedError = await checkNotSuspended(session.organizationId);
    if (suspendedError) return suspendedError;
    if (!hasPermission(session.role as Role, permission)) {
      return NextResponse.json(
        { error: 'Forbidden', required: permission },
        { status: 403 },
      );
    }
    return handler(req, ctx, session);
  };
}
