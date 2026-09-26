/**
 * POST /api/sso/hrms-validate  (HRMS internal)
 *
 * Called by ATS /api/sso/ats-consume to validate a HRMS-issued SSO token.
 * Protected by x-sync-secret. Marks token used on success.
 */
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function POST(request: NextRequest) {
  const syncSecret = process.env.HRMS_SYNC_SECRET;
  if (!syncSecret) return NextResponse.json({ error: 'SSO not enabled' }, { status: 503 });
  if (request.headers.get('x-sync-secret') !== syncSecret) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  let body: { rawToken: string; email: string };
  try { body = await request.json(); }
  catch { return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 }); }

  const { rawToken, email } = body;
  const now = new Date();

  const ssoToken = await (prisma as any).ssoToken.findUnique({ where: { token: rawToken } });
  if (!ssoToken)               return NextResponse.json({ error: 'Token not found' }, { status: 401 });
  if (ssoToken.usedAt)         return NextResponse.json({ error: 'Token already used' }, { status: 401 });
  if (ssoToken.expiresAt < now) return NextResponse.json({ error: 'Token expired' }, { status: 401 });
  if (ssoToken.email.toLowerCase() !== email.toLowerCase().trim())
                               return NextResponse.json({ error: 'Email mismatch' }, { status: 401 });

  await (prisma as any).ssoToken.update({ where: { id: ssoToken.id }, data: { usedAt: now } });

  const user = await (prisma as any).authUser.findFirst({
    where: { email: email.toLowerCase().trim(), isActive: true },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      companyId: true,
      company: { select: { atsOrgId: true, name: true } },
    },
  });

  return NextResponse.json({
    ok: true,
    email: ssoToken.email,
    name: user?.name || ssoToken.email.split('@')[0],
    role: user?.role || 'EMPLOYEE',
    companyId: user?.companyId || null,
    atsOrgId: user?.company?.atsOrgId || null,
    hrmsAuthUserId: user?.id || null,
  });
}
