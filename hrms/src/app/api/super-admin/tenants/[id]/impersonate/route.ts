import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireSuperAdmin } from '@/lib/server-auth';
import { randomBytes } from 'crypto';

type Ctx = { params: Promise<{ id: string }> };

/**
 * POST /api/super-admin/tenants/[id]/impersonate
 *
 * Issues an opaque, random, single-use lookup token (NOT a JWT itself).
 * Stores it in ImpersonationToken with a 5-minute expiry and full audit
 * trail. The actual session cookie is only minted by
 * /api/auth/impersonate at consumption time, using the exact same
 * HMAC-signing scheme as a normal login (see /api/auth/login/route.ts),
 * so the resulting session is fully compatible with resolveAuthUser().
 */
export async function POST(req: Request, ctx: Ctx) {
  const auth = await requireSuperAdmin(req);
  if (!auth) {
    return NextResponse.json({ error: 'Forbidden: Super Admin only' }, { status: 403 });
  }

  const { id } = await ctx.params;

  const company = await prisma.company.findUnique({
    where: { id },
    select: { id: true, name: true, isSuspended: true },
  });
  if (!company) return NextResponse.json({ error: 'Tenant not found' }, { status: 404 });

  // Find first active HR_ADMIN of this tenant
  const adminUser = await prisma.authUser.findFirst({
    where: { companyId: id, role: 'HR_ADMIN', isActive: true },
    select: { id: true, email: true, name: true },
  });

  if (!adminUser) {
    return NextResponse.json(
      { error: 'No active HR_ADMIN user found for this tenant' },
      { status: 404 },
    );
  }

  const token = randomBytes(32).toString('base64url');
  const expiresAt = new Date(Date.now() + 5 * 60 * 1000); // 5 minutes — intentionally short, this is a support tool

  await prisma.impersonationToken.create({
    data: {
      token,
      targetUserId: adminUser.id,
      initiatedByUserId: auth.authUser.id,
      companyId: id,
      expiresAt,
    },
  });

  await prisma.platformAuditLog.create({
    data: {
      action: 'impersonate_initiated',
      performedBy: auth.authUser.id,
      targetCompanyId: id,
      metadata: JSON.stringify({ targetUserId: adminUser.id, targetEmail: adminUser.email, tenantName: company.name }),
    },
  }).catch(() => {});

  return NextResponse.json({
    expiresInSeconds: 300,
    tenantName: company.name,
    asUser: { id: adminUser.id, email: adminUser.email, name: adminUser.name },
    bridgeUrl: `/impersonate-bridge?token=${encodeURIComponent(token)}`,
  });
}
