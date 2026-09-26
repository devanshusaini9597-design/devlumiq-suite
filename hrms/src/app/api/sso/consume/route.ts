/**
 * POST /api/sso/consume
 *
 * Called by /sso/login page (HRMS) after receiving the token from ATS.
 * Validates token signature + expiry + single-use, finds or auto-provisions
 * the HRMS AuthUser for the incoming email (when company is linked via atsOrgId),
 * sets hrms_session cookie.
 */

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { createHmac, randomBytes } from 'crypto';

const SESSION_SECRET = process.env.SESSION_SECRET ?? '';

function buildHrmsSessionCookie(userId: string, role: string): string {
  const sessionData = `${userId}|${role}`;
  const signature = createHmac('sha256', SESSION_SECRET)
    .update(sessionData)
    .digest('hex')
    .slice(0, 16);
  return encodeURIComponent(`${sessionData}|${signature}`);
}

function mapAtsRoleToHrms(role: string | null | undefined): string {
  const r = (role || '').toUpperCase();
  if (r === 'ADMIN' || r === 'OWNER') return 'OWNER';
  if (r === 'RECRUITER' || r === 'HIRING_MANAGER') return 'HR_ADMIN';
  if (r === 'INTERVIEWER') return 'MANAGER';
  return 'EMPLOYEE';
}

export async function POST(request: NextRequest) {
  try {
    const ssoSecret = process.env.SSO_SHARED_SECRET;
    if (!ssoSecret || !SESSION_SECRET) {
      return NextResponse.json(
        { error: 'SSO not configured on this HRMS instance' },
        { status: 503 },
      );
    }

    const { signedToken, email } = await request.json();
    if (!signedToken || !email) {
      return NextResponse.json({ error: 'signedToken and email are required' }, { status: 400 });
    }

    const dotIdx = (signedToken as string).lastIndexOf('.');
    if (dotIdx === -1) {
      return NextResponse.json({ error: 'Malformed SSO token' }, { status: 400 });
    }
    const rawToken = (signedToken as string).slice(0, dotIdx);
    const receivedSig = (signedToken as string).slice(dotIdx + 1);
    const expectedSig = createHmac('sha256', ssoSecret).update(rawToken).digest('hex');

    if (receivedSig !== expectedSig) {
      return NextResponse.json({ error: 'Invalid SSO token signature' }, { status: 401 });
    }

    const atsUrl = process.env.ATS_URL;
    const syncSecret = process.env.HRMS_SYNC_SECRET;

    if (!atsUrl || !syncSecret) {
      return NextResponse.json(
        { error: 'ATS_URL and HRMS_SYNC_SECRET must be set for SSO token validation' },
        { status: 503 },
      );
    }

    const validateRes = await fetch(`${atsUrl}/api/sso/validate`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-sync-secret': syncSecret,
      },
      body: JSON.stringify({ rawToken, email }),
      signal: AbortSignal.timeout(5000),
    });

    if (!validateRes.ok) {
      const err = await validateRes.json().catch(() => ({}));
      return NextResponse.json(
        { error: (err as any).error ?? 'SSO token validation failed' },
        { status: 401 },
      );
    }

    const validated = (await validateRes.json().catch(() => ({}))) as {
      email?: string;
      name?: string;
      role?: string;
      organizationId?: string | null;
    };

    const normalizedEmail = String(email).toLowerCase().trim();
    let existingUser = await (prisma as any).authUser.findFirst({
      where: { email: normalizedEmail, isActive: true },
      include: { company: true },
    });

    // Auto-provision when ATS org is linked to an HRMS company (unified suite tenants).
    if (!existingUser && validated.organizationId) {
      const company = await (prisma as any).company.findFirst({
        where: { atsOrgId: validated.organizationId, isActive: true },
      });
      if (company) {
        const passwordHash = randomBytes(32).toString('hex');
        existingUser = await (prisma as any).authUser.create({
          data: {
            companyId: company.id,
            email: normalizedEmail,
            passwordHash,
            name: validated.name || normalizedEmail.split('@')[0],
            role: mapAtsRoleToHrms(validated.role),
            isActive: true,
          },
          include: { company: true },
        });
      }
    }

    if (!existingUser) {
      return NextResponse.json(
        {
          error:
            'No HRMS account found for this email. ' +
            'Register via the suite portal, or ask an HR Admin to invite you.',
        },
        { status: 404 },
      );
    }

    const sessionCookie = buildHrmsSessionCookie(existingUser.id, existingUser.role);
    const response = NextResponse.json({
      ok: true,
      user: {
        id: existingUser.id,
        email: existingUser.email,
        name: existingUser.name,
        role: existingUser.role,
        companyName: existingUser.company?.name,
      },
    });

    const cookieDomain = process.env.SESSION_COOKIE_DOMAIN?.trim() || undefined;
    response.cookies.set('hrms_session', sessionCookie, {
      httpOnly: true,
      path: '/',
      maxAge: 60 * 60 * 24 * 7,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      ...(cookieDomain ? { domain: cookieDomain } : {}),
    });

    return response;
  } catch (err) {
    console.error('[sso/consume]', err);
    return NextResponse.json({ error: 'SSO login failed' }, { status: 500 });
  }
}
