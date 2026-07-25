import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import {
  signSession,
  sessionCookieOptions,
  SESSION_COOKIE,
  DEMO_COOKIE,
  createUserSession,
  requireJwtSecret,
} from '@/lib/auth';
import { verifyTotp, verifyBackupCode, hashBackupCode } from '@/lib/totp';
import { rateLimit, getClientIp } from '@/lib/rate-limit';
import jwt from 'jsonwebtoken';

const MFA_PENDING_COOKIE = 'ats_mfa_pending';

/**
 * Complete login after password step when MFA is required.
 * Body: { code: string, useBackupCode?: boolean }
 * Cookie: ats_mfa_pending (short-lived JWT with userId)
 */
export async function POST(request: NextRequest) {
  try {
    const ip = getClientIp(request);
    const rl = rateLimit(`mfa:${ip}`, 20, 15 * 60 * 1000);
    if (!rl.success) {
      return NextResponse.json({ error: 'Too many MFA attempts' }, { status: 429 });
    }

    const pending = request.cookies.get(MFA_PENDING_COOKIE)?.value;
    if (!pending) {
      return NextResponse.json({ error: 'MFA challenge expired. Sign in again.' }, { status: 401 });
    }

    let pendingPayload: { userId: string; tokenVersion?: number };
    try {
      pendingPayload = jwt.verify(pending, requireJwtSecret()) as typeof pendingPayload;
    } catch {
      return NextResponse.json({ error: 'MFA challenge expired. Sign in again.' }, { status: 401 });
    }

    const { code, useBackupCode } = await request.json();
    const user = await prisma.user.findUnique({
      where: { id: pendingPayload.userId },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        isActive: true,
        organizationId: true,
        tokenVersion: true,
        mfaEnabled: true,
        mfaSecret: true,
        mfaBackupCodes: true,
        organization: { select: { isDemo: true, mfaRequired: true } },
      },
    });

    if (!user?.isActive || !user.mfaEnabled || !user.mfaSecret) {
      return NextResponse.json({ error: 'MFA not available for this account' }, { status: 400 });
    }

    const hashed: string[] = user.mfaBackupCodes ? JSON.parse(user.mfaBackupCodes) : [];
    let ok = false;

    if (useBackupCode) {
      ok = verifyBackupCode(String(code || ''), hashed);
      if (ok) {
        const used = hashBackupCode(String(code || ''));
        const remaining = hashed.filter((h) => h !== used);
        await prisma.user.update({
          where: { id: user.id },
          data: { mfaBackupCodes: JSON.stringify(remaining) },
        });
      }
    } else {
      ok = verifyTotp(String(code || ''), user.mfaSecret);
    }

    if (!ok) {
      return NextResponse.json({ error: 'Invalid MFA code' }, { status: 401 });
    }

    const tv = user.tokenVersion ?? 0;
    const token = signSession({
      userId: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      organizationId: user.organizationId ?? null,
      tokenVersion: tv,
    });
    await createUserSession(user.id, tv, ip, request.headers.get('user-agent'));

    const response = NextResponse.json({
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        initials: user.name.slice(0, 2).toUpperCase(),
        isDemo: user.organization?.isDemo ?? false,
      },
    });
    const cookieOpts = sessionCookieOptions();
    response.cookies.set(SESSION_COOKIE, token, cookieOpts);
    response.cookies.set(DEMO_COOKIE, user.organization?.isDemo ? '1' : '0', cookieOpts);
    response.cookies.set(MFA_PENDING_COOKIE, '', { ...cookieOpts, maxAge: 0 });
    return response;
  } catch (e) {
    console.error('POST /api/auth/mfa/verify', e);
    return NextResponse.json({ error: 'MFA verification failed' }, { status: 500 });
  }
}
