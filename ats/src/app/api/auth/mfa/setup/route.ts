import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession } from '@/lib/auth';
import {
  generateTotpSecret,
  buildOtpAuthUri,
  generateBackupCodes,
  hashBackupCode,
  verifyTotp,
} from '@/lib/totp';
import { PRODUCT_MODULE_NAME } from '@/lib/product';

/** POST — start MFA enrollment (returns secret + otpauth URI). Does not enable until confirm. */
export async function POST() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const secret = generateTotpSecret();
  await prisma.user.update({
    where: { id: session.id },
    data: { mfaSecret: secret, mfaEnabled: false },
  });

  const issuer = PRODUCT_MODULE_NAME;
  return NextResponse.json({
    secret,
    otpauthUrl: buildOtpAuthUri(secret, session.email, issuer),
    message: 'Scan the QR / enter the secret in your authenticator, then POST /api/auth/mfa/confirm',
  });
}

/** PUT — confirm enrollment with a valid TOTP code; returns one-time backup codes. */
export async function PUT(request: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { code } = await request.json();
  const user = await prisma.user.findUnique({
    where: { id: session.id },
    select: { mfaSecret: true },
  });
  if (!user?.mfaSecret) {
    return NextResponse.json({ error: 'Call POST /api/auth/mfa/setup first' }, { status: 400 });
  }
  if (!verifyTotp(String(code || ''), user.mfaSecret)) {
    return NextResponse.json({ error: 'Invalid authenticator code' }, { status: 400 });
  }

  const backupCodes = generateBackupCodes(10);
  const hashed = backupCodes.map((c) => hashBackupCode(c));
  await prisma.user.update({
    where: { id: session.id },
    data: {
      mfaEnabled: true,
      mfaVerifiedAt: new Date(),
      mfaBackupCodes: JSON.stringify(hashed),
    },
  });

  const response = NextResponse.json({
    enabled: true,
    backupCodes,
    message: 'Store these backup codes securely. They will not be shown again.',
  });
  response.cookies.set('mfa_enroll_required', '', {
    httpOnly: false,
    path: '/',
    maxAge: 0,
  });
  return response;
}

/** DELETE — disable MFA (requires current TOTP or backup code). */
export async function DELETE(request: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { code } = await request.json().catch(() => ({}));
  const user = await prisma.user.findUnique({
    where: { id: session.id },
    select: { mfaSecret: true, mfaBackupCodes: true, mfaEnabled: true },
  });
  if (!user?.mfaEnabled) {
    return NextResponse.json({ enabled: false });
  }

  const hashed: string[] = user.mfaBackupCodes ? JSON.parse(user.mfaBackupCodes) : [];
  const { verifyBackupCode } = await import('@/lib/totp');
  const totpOk = !!(user.mfaSecret && verifyTotp(String(code || ''), user.mfaSecret));
  const backupValid = verifyBackupCode(String(code || ''), hashed);

  if (!totpOk && !backupValid) {
    return NextResponse.json({ error: 'Invalid MFA code' }, { status: 400 });
  }

  await prisma.user.update({
    where: { id: session.id },
    data: {
      mfaEnabled: false,
      mfaSecret: null,
      mfaBackupCodes: null,
      mfaVerifiedAt: null,
    },
  });

  return NextResponse.json({ enabled: false });
}

/** GET — MFA status for current user + org policy */
export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const user = await prisma.user.findUnique({
    where: { id: session.id },
    select: {
      mfaEnabled: true,
      mfaVerifiedAt: true,
      organization: { select: { mfaRequired: true } },
    },
  });

  return NextResponse.json({
    mfaEnabled: user?.mfaEnabled ?? false,
    mfaVerifiedAt: user?.mfaVerifiedAt,
    orgRequiresMfa: user?.organization?.mfaRequired ?? false,
  });
}
