/**
 * POST /api/sso/validate  (ATS internal — called by HRMS only)
 *
 * Validates a raw SSO token and marks it as used (single-use).
 * Protected by x-sync-secret header.
 *
 * Body: { rawToken: string, email: string }
 */
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function POST(request: NextRequest) {
  const syncSecret = process.env.HRMS_SYNC_SECRET;
  if (!syncSecret) {
    return NextResponse.json({ error: 'SSO not enabled' }, { status: 503 });
  }
  if (request.headers.get('x-sync-secret') !== syncSecret) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  let body: { rawToken: string; email: string };
  try { body = await request.json(); }
  catch { return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 }); }

  const { rawToken, email } = body;
  if (!rawToken || !email) {
    return NextResponse.json({ error: 'rawToken and email required' }, { status: 400 });
  }

  const now = new Date();
  const ssoToken = await (prisma as any).ssoToken.findUnique({ where: { token: rawToken } });

  if (!ssoToken)              return NextResponse.json({ error: 'Token not found' }, { status: 401 });
  if (ssoToken.usedAt)        return NextResponse.json({ error: 'Token already used' }, { status: 401 });
  if (ssoToken.expiresAt < now) return NextResponse.json({ error: 'Token expired' }, { status: 401 });
  if (ssoToken.email.toLowerCase() !== email.toLowerCase().trim())
                              return NextResponse.json({ error: 'Email mismatch' }, { status: 401 });

  await (prisma as any).ssoToken.update({ where: { id: ssoToken.id }, data: { usedAt: now } });

  const user = await prisma.user.findFirst({
    where: { email: email.toLowerCase().trim(), isActive: true },
    select: { id: true, name: true, email: true, role: true, organizationId: true },
  });

  return NextResponse.json({
    ok: true,
    email: ssoToken.email,
    name: user?.name || ssoToken.email.split('@')[0],
    role: user?.role || 'RECRUITER',
    organizationId: user?.organizationId || null,
    atsUserId: user?.id || null,
  });
}
