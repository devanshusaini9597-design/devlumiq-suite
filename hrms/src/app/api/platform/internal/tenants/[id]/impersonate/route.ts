/**
 * POST /api/platform/internal/tenants/[id]/impersonate
 *
 * Service-secret protected. Issues a single-use, 5-minute opaque token for the
 * tenant's first active HR_ADMIN and returns an absolute bridge URL the
 * operator opens to assume that session on the HRMS domain.
 *
 * The authoritative operator identity is recorded centrally in the landing
 * PlatformAuditLog by the control plane.
 */
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { isPlatformServiceRequest } from '@/lib/platform-internal';
import { randomBytes } from 'crypto';

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  if (!isPlatformServiceRequest(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const { id } = await params;

  const company = await prisma.company.findUnique({
    where: { id },
    select: { id: true, name: true, isSuspended: true },
  });
  if (!company) return NextResponse.json({ error: 'Tenant not found' }, { status: 404 });
  if (company.isSuspended) {
    return NextResponse.json({ error: 'Cannot impersonate a suspended tenant' }, { status: 409 });
  }

  const adminUser = await prisma.authUser.findFirst({
    where: { companyId: id, role: 'HR_ADMIN', isActive: true },
    select: { id: true, email: true, name: true },
    orderBy: { createdAt: 'asc' },
  });
  if (!adminUser) {
    return NextResponse.json({ error: 'No active HR_ADMIN user found for this tenant' }, { status: 404 });
  }

  const token = randomBytes(32).toString('base64url');
  const expiresAt = new Date(Date.now() + 5 * 60 * 1000);

  await prisma.impersonationToken.create({
    data: {
      token,
      targetUserId: adminUser.id,
      // Platform-initiated: no HRMS operator user exists. FK requires a valid
      // AuthUser, so we self-reference the target; the real actor is logged
      // centrally in the landing PlatformAuditLog.
      initiatedByUserId: adminUser.id,
      companyId: id,
      expiresAt,
    },
  });

  const appUrl = (process.env.NEXT_PUBLIC_APP_URL || '').replace(/\/$/, '');

  return NextResponse.json({
    ok: true,
    app: 'HRMS',
    expiresInSeconds: 300,
    tenantName: company.name,
    asUser: { id: adminUser.id, email: adminUser.email, name: adminUser.name },
    redirectUrl: `${appUrl}/impersonate-bridge?token=${encodeURIComponent(token)}`,
  });
}
