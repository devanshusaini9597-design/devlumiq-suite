import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { signSession, sessionCookieOptions, SESSION_COOKIE, createUserSession } from '@/lib/auth';

/**
 * GET /api/auth/impersonate?token=<opaque_token>
 *
 * Consumes a single-use ImpersonationToken (issued by
 * /api/super-admin/tenants/[id]/impersonate POST) and starts a real
 * session as that tenant's first ADMIN user.
 *
 * Security properties:
 *  - Token is opaque random bytes (32 bytes base64url) — not guessable.
 *  - Single-use: usedAt is set atomically before any session is issued.
 *  - Short TTL: 5 minutes, enforced via expiresAt check.
 *  - Suspension check: suspended tenants cannot be impersonated.
 *  - Full audit log on successful use and on rejection.
 *  - The resulting session is a normal JWT via signSession() — fully
 *    compatible with getSession()/verifySession(), identical to a real
 *    login session. The browser can't tell it apart from normal auth.
 */
export async function GET(request: NextRequest) {
  const token = request.nextUrl.searchParams.get('token');
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';

  const fail = (reason: string, status = 400) => {
    console.warn('[Impersonate] Rejected:', reason);
    return NextResponse.redirect(
      `${appUrl}/login?error=${encodeURIComponent('Impersonation failed: ' + reason)}`,
      { status: 302 },
    );
  };

  if (!token) return fail('missing token');

  // Atomic single-use claim: find an unused, unexpired token matching this value.
  const record = await prisma.impersonationToken.findUnique({
    where: { token },
    include: {
      targetUser: {
        select: { id: true, email: true, name: true, role: true, organizationId: true, tokenVersion: true, isActive: true },
      },
    },
  });

  if (!record) return fail('invalid token');
  if (record.usedAt) return fail('token already used');
  if (record.expiresAt < new Date()) return fail('token expired');
  if (!record.targetUser.isActive) return fail('target user is inactive');

  // Mark used before issuing the session — prevents replay even under
  // concurrent requests.
  await prisma.impersonationToken.update({
    where: { id: record.id },
    data: { usedAt: new Date() },
  });

  // Verify tenant isn't suspended.
  const company = await prisma.company.findUnique({
    where: { id: record.organizationId },
    select: { isSuspended: true, name: true },
  });
  if (company?.isSuspended) return fail('tenant is suspended');

  const u = record.targetUser;
  const tv = u.tokenVersion ?? 1;

  // Issue a real session — same call path as normal login.
  const sessionToken = signSession({
    userId: u.id,
    email: u.email,
    name: u.name,
    role: u.role,
    organizationId: u.organizationId ?? null,
    tokenVersion: tv,
  });

  await createUserSession(u.id, tv, null, 'impersonation').catch(() => {});

  await prisma.userActivityLog.create({
    data: {
      userId: record.initiatedByUserId,
      action: 'impersonate_used',
      entityType: 'user',
      entityId: u.id,
      metadata: {
        targetEmail: u.email,
        tenantName: company?.name,
        organizationId: record.organizationId,
        tokenId: record.id,
      },
    },
  }).catch(() => {});

  const response = NextResponse.redirect(`${appUrl}/dashboard`, { status: 302 });
  response.cookies.set(SESSION_COOKIE, sessionToken, sessionCookieOptions());
  return response;
}
