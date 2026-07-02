/**
 * POST /api/sso/consume
 *
 * Called by /sso/login page (HRMS) after receiving the token from ATS.
 * Validates token signature + expiry + single-use, finds or creates the
 * HRMS AuthUser for the incoming email, sets hrms_session cookie.
 *
 * Env vars required in HRMS .env:
 *   SSO_SHARED_SECRET - same value as in ATS .env
 *   ATS_URL           - e.g. https://ats.atsflo w.mk  (for HRMS→ATS direction)
 */

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { createHmac } from 'crypto';

const SESSION_SECRET = process.env.SESSION_SECRET ?? '';

function buildHrmsSessionCookie(userId: string, role: string): string {
  const sessionData = `${userId}|${role}`;
  const signature = createHmac('sha256', SESSION_SECRET)
    .update(sessionData)
    .digest('hex')
    .slice(0, 16);
  return encodeURIComponent(`${sessionData}|${signature}`);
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

    // ── 1. Verify signature ───────────────────────────────────────────────────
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

    // ── 2. Look up token in ATS DB via HRMS_SYNC_SECRET proxy ────────────────
    // Since ATS and HRMS run separate DBs, we validate via the ATS internal API.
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

    // ── 3. Find or provision HRMS user for this email ─────────────────────────
    // Find the company mapped to the ATS organization (via atsOrgId).
    // Fall back to finding by email if mapping exists.
    const existingUser = await (prisma as any).authUser.findFirst({
      where: { email: email.toLowerCase().trim(), isActive: true },
      include: { company: true },
    });

    if (!existingUser) {
      return NextResponse.json(
        {
          error:
            'No HRMS account found for this email. ' +
            'An HR Admin must invite you to the HRMS first.',
        },
        { status: 404 },
      );
    }

    // ── 4. Set hrms_session cookie ────────────────────────────────────────────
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

    response.cookies.set('hrms_session', sessionCookie, {
      httpOnly: true,
      path: '/',
      maxAge: 60 * 60 * 24 * 7, // 7 days
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
    });

    return response;
  } catch (err) {
    console.error('[sso/consume]', err);
    return NextResponse.json({ error: 'SSO login failed' }, { status: 500 });
  }
}
