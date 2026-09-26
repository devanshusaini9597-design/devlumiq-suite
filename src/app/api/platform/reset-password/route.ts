import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { prisma } from '@/lib/blog-db';
import { rateLimit, getClientIp } from '@/lib/rate-limit';

async function findResetUser(token: string) {
  const cleaned = token.trim();
  if (!cleaned.startsWith('rst_')) return null;
  const user = await prisma.platformUser.findFirst({
    where: { inviteToken: cleaned },
  });
  if (!user || !user.isActive) return null;
  if (!user.inviteTokenExpiry || user.inviteTokenExpiry.getTime() <= Date.now()) return null;
  return user;
}

export async function GET(request: NextRequest) {
  const token = request.nextUrl.searchParams.get('token') || '';
  const user = await findResetUser(token);
  if (!user) {
    return NextResponse.json(
      { error: 'This reset link is invalid or has expired. Request a new one from the sign-in page.' },
      { status: 404 },
    );
  }
  return NextResponse.json({ email: user.email, name: user.name });
}

export async function POST(request: NextRequest) {
  try {
    const ip = getClientIp(request);
    const limited = rateLimit(`platform-reset:${ip}`, 20, 60 * 60 * 1000);
    if (!limited.success) {
      return NextResponse.json({ error: 'Too many attempts. Try again later.' }, { status: 429 });
    }

    const body = await request.json().catch(() => ({}));
    const token = String(body.token || '');
    const password = String(body.password || '');
    if (password.length < 8) {
      return NextResponse.json({ error: 'Password must be at least 8 characters.' }, { status: 400 });
    }

    const user = await findResetUser(token);
    if (!user) {
      return NextResponse.json(
        { error: 'This reset link is invalid or has expired. Request a new one from the sign-in page.' },
        { status: 400 },
      );
    }

    const passwordHash = await bcrypt.hash(password, 12);
    await prisma.platformUser.update({
      where: { id: user.id },
      data: {
        passwordHash,
        inviteToken: null,
        inviteTokenExpiry: null,
        mustChangePassword: false,
        tokenVersion: { increment: 1 },
      },
    });

    const redirect =
      user.role === 'SUPER_ADMIN'
        ? `/login?redirect=/super-admin&role=operator&reset=1&email=${encodeURIComponent(user.email)}`
        : `/login?redirect=/portal&reset=1&email=${encodeURIComponent(user.email)}`;

    return NextResponse.json({ success: true, redirect });
  } catch (e) {
    console.error('[platform-reset-password]', e);
    return NextResponse.json({ error: 'Could not reset password' }, { status: 500 });
  }
}
