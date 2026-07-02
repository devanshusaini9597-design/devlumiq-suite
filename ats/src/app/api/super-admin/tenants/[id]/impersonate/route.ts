import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { withSuperAdmin } from '@/lib/with-permission';
import { randomBytes } from 'crypto';

type Ctx = { params: Promise<{ id: string }> };

/**
 * SECURITY NOTE: the previous version of this route generated a token in
 * a custom base64.HMAC format that was NOT a valid session JWT (the real
 * session cookie is signed with jsonwebtoken via signSession/verifySession
 * in src/lib/auth.ts), and there was no consumer endpoint at all —
 * /api/auth/impersonate did not exist anywhere in the codebase, so the
 * "Impersonate" button in Super Admin always 404'd. It also had a
 * hardcoded fallback secret ('workflow-secret') that would have been a
 * real forgeable-token risk had a consumer route ever been added without
 * removing it.
 *
 * This version:
 *  - issues an opaque, random, single-use lookup token (NOT a JWT itself)
 *  - stores it in ImpersonationToken with a 5-minute expiry and full audit
 *    trail (who impersonated whom, when, from which tenant)
 *  - the actual session JWT is only minted by /api/auth/impersonate at
 *    consumption time, via the same signSession() used by normal login,
 *    so the resulting session is fully compatible with getSession().
 */
export const POST = withSuperAdmin(async (_req: NextRequest, ctx: Ctx, session) => {
  const { id } = await ctx.params;

  const company = await prisma.company.findUnique({
    where: { id },
    select: { id: true, name: true, isSuspended: true },
  });
  if (!company) return NextResponse.json({ error: 'Tenant not found' }, { status: 404 });

  // Find first active ADMIN of this tenant
  const adminUser = await prisma.user.findFirst({
    where: { organizationId: id, role: 'ADMIN', isActive: true },
    select: { id: true, email: true, name: true },
  });

  if (!adminUser) {
    return NextResponse.json(
      { error: 'No active ADMIN user found for this tenant' },
      { status: 404 },
    );
  }

  const token = randomBytes(32).toString('base64url');
  const expiresAt = new Date(Date.now() + 5 * 60 * 1000); // 5 minutes — intentionally short, this is a support tool

  await prisma.impersonationToken.create({
    data: {
      token,
      targetUserId: adminUser.id,
      initiatedByUserId: session.id,
      organizationId: id,
      expiresAt,
    },
  });

  await prisma.userActivityLog.create({
    data: {
      userId: session.id,
      action: 'impersonate_initiated',
      entityType: 'organization',
      entityId: id,
      metadata: { targetUserId: adminUser.id, targetEmail: adminUser.email, tenantName: company.name },
    },
  }).catch(() => {});

  return NextResponse.json({
    expiresInSeconds: 300,
    tenantName: company.name,
    asUser: { id: adminUser.id, email: adminUser.email, name: adminUser.name },
    redirectUrl: `/api/auth/impersonate?token=${encodeURIComponent(token)}`,
  });
});
