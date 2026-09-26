/**
 * POST /api/sso/ats-consume  (ATS)
 *
 * Called by ATS /sso/login page when a user arrives from HRMS.
 * Validates signed token via HRMS /api/sso/hrms-validate,
 * finds or auto-provisions the ATS User when orgs are linked, sets ats_session.
 */
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { signSession, sessionCookieOptions, SESSION_COOKIE } from '@/lib/auth';
import { createHmac, randomBytes } from 'crypto';
import bcrypt from 'bcryptjs';

function mapHrmsRoleToAts(role: string | null | undefined): string {
  const r = (role || '').toUpperCase();
  if (r === 'OWNER' || r === 'SUPER_ADMIN') return 'ADMIN';
  if (r === 'HR_ADMIN' || r === 'ADMIN') return 'RECRUITER';
  if (r === 'MANAGER') return 'HIRING_MANAGER';
  return 'VIEWER';
}

export async function POST(request: NextRequest) {
  const ssoSecret = process.env.SSO_SHARED_SECRET;
  const hrmsUrl = process.env.HRMS_INTERNAL_URL;
  const syncSecret = process.env.HRMS_SYNC_SECRET;

  if (!ssoSecret || !hrmsUrl || !syncSecret) {
    return NextResponse.json({ error: 'SSO not configured on ATS' }, { status: 503 });
  }

  let body: { signedToken: string; email: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  const { signedToken, email } = body;
  if (!signedToken || !email) {
    return NextResponse.json({ error: 'signedToken and email required' }, { status: 400 });
  }

  const dotIdx = signedToken.lastIndexOf('.');
  if (dotIdx === -1) return NextResponse.json({ error: 'Malformed token' }, { status: 400 });

  const rawToken = signedToken.slice(0, dotIdx);
  const receivedSig = signedToken.slice(dotIdx + 1);
  const expectedSig = createHmac('sha256', ssoSecret).update(rawToken).digest('hex');

  if (receivedSig !== expectedSig) {
    return NextResponse.json({ error: 'Invalid token signature' }, { status: 401 });
  }

  const validateRes = await fetch(`${hrmsUrl}/api/sso/hrms-validate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-sync-secret': syncSecret },
    body: JSON.stringify({ rawToken, email }),
    signal: AbortSignal.timeout(5000),
  });

  if (!validateRes.ok) {
    const err = await validateRes.json().catch(() => ({}));
    return NextResponse.json(
      { error: (err as any).error ?? 'HRMS token validation failed' },
      { status: 401 },
    );
  }

  const validated = (await validateRes.json().catch(() => ({}))) as {
    name?: string;
    role?: string;
    atsOrgId?: string | null;
  };

  const normalizedEmail = email.toLowerCase().trim();
  let user = await prisma.user.findUnique({
    where: { email: normalizedEmail },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      organizationId: true,
      isActive: true,
      tokenVersion: true,
    },
  });

  if ((!user || !user.isActive) && validated.atsOrgId) {
    const org = await prisma.company.findFirst({
      where: { id: validated.atsOrgId },
      select: { id: true },
    });
    if (org) {
      const passwordHash = await bcrypt.hash(randomBytes(24).toString('hex'), 10);
      user = await prisma.user.create({
        data: {
          email: normalizedEmail,
          name: validated.name || normalizedEmail.split('@')[0],
          password: passwordHash,
          role: mapHrmsRoleToAts(validated.role) as any,
          organizationId: org.id,
          isActive: true,
          isEmailVerified: true,
        },
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          organizationId: true,
          isActive: true,
          tokenVersion: true,
        },
      });
    }
  }

  if (!user || !user.isActive) {
    return NextResponse.json(
      {
        error:
          'No active ATS account found for this email. Register via the suite portal, or contact your administrator.',
      },
      { status: 404 },
    );
  }

  const token = signSession({
    userId: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    organizationId: user.organizationId ?? null,
    tokenVersion: user.tokenVersion ?? 0,
  });

  const response = NextResponse.json({
    ok: true,
    user: { id: user.id, name: user.name, email: user.email, role: user.role },
  });
  response.cookies.set(SESSION_COOKIE, token, sessionCookieOptions());
  return response;
}
