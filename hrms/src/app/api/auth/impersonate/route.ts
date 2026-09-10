/**
 * GET /api/auth/impersonate?token=<opaque-token>
 *
 * Consumes a single-use ImpersonationToken minted by
 * /api/super-admin/tenants/[id]/impersonate, mints a real hrms_session
 * cookie for the target HR_ADMIN user — using the exact same HMAC-signing
 * scheme as a normal login (see /api/auth/login/route.ts) — and returns
 * the session JSON so the client-side bridge page
 * (/impersonate-bridge) can call writeHrmsSession() to populate
 * localStorage exactly like a normal login does. The httpOnly cookie set
 * here is what every server API route (resolveAuthUser) actually checks;
 * the JSON body is only needed because the HRMS dashboard layout reads
 * its own UI state from localStorage, not from the cookie.
 *
 * The token:
 *  - is single-use (usedAt is set on first consumption, rejected after)
 *  - expires after 5 minutes
 *  - is opaque random bytes, never a JWT or signed session itself
 */
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import crypto from 'crypto';
import { requireImpersonationOperator } from '@/lib/impersonate-guard';

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const token = searchParams.get('token');

  if (!token) {
    return NextResponse.json({ error: 'missing_token' }, { status: 400 });
  }

  const operator = await requireImpersonationOperator();
  if (!operator.ok) {
    return NextResponse.json({ error: 'operator_session_required' }, { status: 403 });
  }

  // Atomic single-use claim — only one concurrent request can win.
  const claimed = await prisma.impersonationToken.updateMany({
    where: {
      token,
      usedAt: null,
      expiresAt: { gt: new Date() },
    },
    data: { usedAt: new Date() },
  });
  if (claimed.count !== 1) {
    return NextResponse.json({ error: 'invalid_or_expired_token' }, { status: 400 });
  }

  const impToken = await prisma.impersonationToken.findUnique({
    where: { token },
    include: { targetUser: { select: { id: true, email: true, name: true, role: true, companyId: true, isActive: true } } },
  });

  if (!impToken) {
    return NextResponse.json({ error: 'invalid_or_expired_token' }, { status: 400 });
  }

  if (!impToken.targetUser.isActive) {
    return NextResponse.json({ error: 'target_user_inactive' }, { status: 400 });
  }

  const company = await prisma.company.findUnique({
    where: { id: impToken.companyId },
    select: { name: true, slug: true, isDemo: true, isSuspended: true },
  });

  if (!company) {
    return NextResponse.json({ error: 'tenant_not_found' }, { status: 404 });
  }

  // Suspension check: suspended tenants cannot be impersonated into.
  // A super admin must explicitly reinstate the tenant first.
  if (company.isSuspended) {
    return NextResponse.json({ error: 'tenant_suspended' }, { status: 403 });
  }

  await prisma.platformAuditLog.create({
    data: {
      action: 'impersonate_used',
      performedBy: impToken.initiatedByUserId,
      targetCompanyId: impToken.companyId,
      metadata: JSON.stringify({ targetUserId: impToken.targetUserId, targetEmail: impToken.targetUser.email }),
    },
  }).catch(() => {});

  if (!process.env.SESSION_SECRET) {
    return NextResponse.json({ error: 'session_secret_not_configured' }, { status: 500 });
  }
  const sessionSecret = process.env.SESSION_SECRET;
  const { targetUser } = impToken;
  const sessionData = `${targetUser.id}|${targetUser.role}`;
  const signature = crypto.createHmac('sha256', sessionSecret).update(sessionData).digest('hex').slice(0, 16);
  const sessionValue = encodeURIComponent(`${sessionData}|${signature}`);

  // Short-lived session for impersonation — 4 hours, not the normal 7/30 days
  const cookieMaxAge = 60 * 60 * 4;
  const response = NextResponse.json({
    id: targetUser.id,
    email: targetUser.email,
    name: targetUser.name,
    role: targetUser.role,
    companyId: targetUser.companyId,
    companyName: company.name,
    companySlug: company.slug,
    isDemo: company.isDemo,
    impersonating: true,
  });
  const cookieOpts = {
    httpOnly: true,
    path: '/',
    maxAge: cookieMaxAge,
    sameSite: 'lax' as const,
    secure: process.env.NODE_ENV === 'production',
  };
  response.cookies.set('hrms_session', sessionValue, cookieOpts);
  response.cookies.set('hrms_is_demo', company.isDemo ? '1' : '0', cookieOpts);
  response.cookies.set('hrms_impersonating', '1', cookieOpts);

  return response;
}
