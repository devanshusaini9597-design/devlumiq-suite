/**
 * POST /api/sso/generate
 *
 * Issues a short-lived (10 min), single-use SSO token.
 * ATS user clicks "Open HRMS" → this returns the HRMS redirect URL.
 *
 * Env vars required in ATS .env:
 *   HRMS_INTERNAL_URL - e.g. https://hr.atsflo w.mk
 *   SSO_SHARED_SECRET - 32+ char random string, same value in HRMS .env
 */

import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { randomBytes, createHmac } from 'crypto';

const SSO_TOKEN_TTL_MS = 10 * 60 * 1000;

export async function POST() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const hrmsUrl = process.env.HRMS_INTERNAL_URL;
  const ssoSecret = process.env.SSO_SHARED_SECRET;

  if (!hrmsUrl || !ssoSecret) {
    return NextResponse.json(
      { error: 'SSO not configured. Add HRMS_INTERNAL_URL and SSO_SHARED_SECRET to ATS .env' },
      { status: 503 },
    );
  }

  // Housekeeping: drop expired tokens for this user
  await (prisma as any).ssoToken
    .deleteMany({ where: { userId: session.id, expiresAt: { lt: new Date() } } })
    .catch(() => {});

  const rawToken = randomBytes(32).toString('hex');
  const sig = createHmac('sha256', ssoSecret).update(rawToken).digest('hex');
  const signedToken = `${rawToken}.${sig}`;
  const expiresAt = new Date(Date.now() + SSO_TOKEN_TTL_MS);

  await (prisma as any).ssoToken.create({
    data: {
      token: rawToken,
      userId: session.id,
      email: session.email,
      targetApp: 'hrms',
      expiresAt,
    },
  });

  const url =
    `${hrmsUrl}/sso/login` +
    `?token=${encodeURIComponent(signedToken)}` +
    `&email=${encodeURIComponent(session.email)}`;

  return NextResponse.json({ url });
}
