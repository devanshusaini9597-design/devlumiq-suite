import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { resolveAuthUser } from '@/lib/server-auth';
import {
  generateTotpSecret,
  buildOtpAuthUri,
  generateBackupCodes,
  hashBackupCode,
  verifyTotp,
  verifyBackupCode,
} from '@/lib/totp';
import { PRODUCT_MODULE_NAME } from '@/lib/product';

/** POST — start MFA enrollment (returns secret + otpauth URI). Does not enable until confirm. */
export async function POST(request: NextRequest) {
  const auth = await resolveAuthUser(request);
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const secret = generateTotpSecret();
  await prisma.authUser.update({
    where: { id: auth.authUser.id },
    data: { mfaSecret: secret, mfaEnabled: false },
  });

  const issuer = PRODUCT_MODULE_NAME;
  return NextResponse.json({
    secret,
    otpauthUrl: buildOtpAuthUri(secret, auth.authUser.email, issuer),
    message: 'Scan the QR / enter the secret in your authenticator, then PUT /api/auth/mfa/setup to confirm',
  });
}

/** PUT — confirm enrollment with a valid TOTP code; returns one-time backup codes. */
export async function PUT(request: NextRequest) {
  const auth = await resolveAuthUser(request);
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { code } = await request.json();
  const user = await prisma.authUser.findUnique({
    where: { id: auth.authUser.id },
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
  await prisma.authUser.update({
    where: { id: auth.authUser.id },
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
  const auth = await resolveAuthUser(request);
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { code } = await request.json().catch(() => ({}));
  const user = await prisma.authUser.findUnique({
    where: { id: auth.authUser.id },
    select: { mfaSecret: true, mfaBackupCodes: true, mfaEnabled: true },
  });
  if (!user?.mfaEnabled) {
    return NextResponse.json({ enabled: false });
  }

  const hashed: string[] = user.mfaBackupCodes ? JSON.parse(user.mfaBackupCodes) : [];
  const totpOk = !!(user.mfaSecret && verifyTotp(String(code || ''), user.mfaSecret));
  const backupValid = verifyBackupCode(String(code || ''), hashed);

  if (!totpOk && !backupValid) {
    return NextResponse.json({ error: 'Invalid MFA code' }, { status: 400 });
  }

  await prisma.authUser.update({
    where: { id: auth.authUser.id },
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
export async function GET(request: NextRequest) {
  const auth = await resolveAuthUser(request);
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const user = await prisma.authUser.findUnique({
    where: { id: auth.authUser.id },
    select: {
      mfaEnabled: true,
      mfaVerifiedAt: true,
      company: { select: { mfaRequired: true } },
    },
  });

  return NextResponse.json({
    mfaEnabled: user?.mfaEnabled ?? false,
    mfaVerifiedAt: user?.mfaVerifiedAt,
    orgRequiresMfa: user?.company?.mfaRequired ?? false,
  });
}
