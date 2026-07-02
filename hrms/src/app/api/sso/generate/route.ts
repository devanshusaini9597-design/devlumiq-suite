/**
 * POST /api/sso/generate  (HRMS side)
 *
 * HRMS user clicks "Open ATS" — issues token, returns ATS redirect URL.
 *
 * Env vars required in HRMS .env:
 *   ATS_URL           - e.g. https://ats.atsflo w.mk
 *   SSO_SHARED_SECRET - same value as in ATS .env
 */
import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/lib/server-auth';
import { prisma } from '@/lib/prisma';
import { randomBytes, createHmac } from 'crypto';

const SSO_TOKEN_TTL_MS = 10 * 60 * 1000;

export async function POST(request: NextRequest) {
  const auth = await requireAuth(request);
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const atsUrl = process.env.ATS_URL;
  const ssoSecret = process.env.SSO_SHARED_SECRET;

  if (!atsUrl || !ssoSecret) {
    return NextResponse.json(
      { error: 'SSO not configured. Add ATS_URL and SSO_SHARED_SECRET to HRMS .env' },
      { status: 503 },
    );
  }

  await (prisma as any).ssoToken
    .deleteMany({ where: { userId: auth.authUser.id, expiresAt: { lt: new Date() } } })
    .catch(() => {});

  const rawToken = randomBytes(32).toString('hex');
  const sig = createHmac('sha256', ssoSecret).update(rawToken).digest('hex');
  const signedToken = `${rawToken}.${sig}`;
  const expiresAt = new Date(Date.now() + SSO_TOKEN_TTL_MS);

  await (prisma as any).ssoToken.create({
    data: {
      token: rawToken,
      userId: auth.authUser.id,
      email: auth.authUser.email,
      targetApp: 'ats',
      expiresAt,
    },
  });

  const url =
    `${atsUrl}/sso/login` +
    `?token=${encodeURIComponent(signedToken)}` +
    `&email=${encodeURIComponent(auth.authUser.email)}`;

  return NextResponse.json({ url });
}
