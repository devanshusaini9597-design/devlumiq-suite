import { NextRequest, NextResponse } from 'next/server';
import { createHmac } from 'crypto';
import { prisma } from '@/lib/prisma';
import { verifyTotp, verifyBackupCode, hashBackupCode } from '@/lib/totp';
import { checkRateLimit, getRateLimitKey } from '@/lib/rate-limit';
import { MFA_PENDING_COOKIE, verifyMfaPending } from '@/lib/mfa-pending';

function signSessionCookie(userId: string, role: string): string {
  const sessionSecret = process.env.SESSION_SECRET;
  if (!sessionSecret) throw new Error('SESSION_SECRET environment variable must be set');
  const sessionData = `${userId}|${role}`;
  const signature = createHmac('sha256', sessionSecret).update(sessionData).digest('hex').slice(0, 16);
  return encodeURIComponent(`${sessionData}|${signature}`);
}

/**
 * Complete login after password step when MFA is required.
 * Body: { code: string, useBackupCode?: boolean, rememberMe?: boolean }
 * Cookie: hrms_mfa_pending
 */
export async function POST(request: NextRequest) {
  try {
    const rateLimit = await checkRateLimit(getRateLimitKey(request, 'mfa'));
    if (!rateLimit.allowed) {
      return NextResponse.json(
        { error: 'Too many MFA attempts', retryAfter: rateLimit.retryAfter },
        { status: 429, headers: { 'Retry-After': String(rateLimit.retryAfter) } },
      );
    }

    const pending = request.cookies.get(MFA_PENDING_COOKIE)?.value;
    if (!pending) {
      return NextResponse.json({ error: 'MFA challenge expired. Sign in again.' }, { status: 401 });
    }

    const pendingPayload = verifyMfaPending(pending);
    if (!pendingPayload || pendingPayload.purpose !== 'mfa') {
      return NextResponse.json({ error: 'MFA challenge expired. Sign in again.' }, { status: 401 });
    }

    const { code, useBackupCode, rememberMe } = await request.json();
    const user = await prisma.authUser.findUnique({
      where: { id: pendingPayload.userId },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        isActive: true,
        companyId: true,
        tokenVersion: true,
        mfaEnabled: true,
        mfaSecret: true,
        mfaBackupCodes: true,
        company: { select: { name: true, slug: true, isDemo: true, mfaRequired: true } },
      },
    });

    if (!user?.isActive || !user.mfaEnabled || !user.mfaSecret) {
      return NextResponse.json({ error: 'MFA not available for this account' }, { status: 400 });
    }

    if ((user.tokenVersion ?? 0) !== pendingPayload.tokenVersion) {
      return NextResponse.json({ error: 'MFA challenge expired. Sign in again.' }, { status: 401 });
    }

    const hashed: string[] = user.mfaBackupCodes ? JSON.parse(user.mfaBackupCodes) : [];
    let ok = false;

    if (useBackupCode) {
      ok = verifyBackupCode(String(code || ''), hashed);
      if (ok) {
        const used = hashBackupCode(String(code || ''));
        const remaining = hashed.filter((h) => h !== used);
        await prisma.authUser.update({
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

    const cookieMaxAge = rememberMe ? 60 * 60 * 24 * 30 : 60 * 60 * 24 * 7;
    const cookieOpts = {
      httpOnly: true,
      path: '/',
      maxAge: cookieMaxAge,
      sameSite: 'lax' as const,
      secure: process.env.NODE_ENV === 'production',
    };

    const response = NextResponse.json({
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      companyId: user.companyId,
      companyName: user.company.name,
      companySlug: user.company.slug,
      isDemo: user.company.isDemo,
    });
    response.cookies.set('hrms_session', signSessionCookie(user.id, user.role), cookieOpts);
    response.cookies.set('hrms_is_demo', user.company.isDemo ? '1' : '0', cookieOpts);
    response.cookies.set(MFA_PENDING_COOKIE, '', { ...cookieOpts, maxAge: 0 });
    return response;
  } catch (e) {
    console.error('POST /api/auth/mfa/verify', e);
    return NextResponse.json({ error: 'MFA verification failed' }, { status: 500 });
  }
}
