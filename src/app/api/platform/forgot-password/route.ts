import { NextRequest, NextResponse } from 'next/server';
import { randomBytes } from 'crypto';
import { prisma } from '@/lib/blog-db';
import { rateLimit, getClientIp } from '@/lib/rate-limit';
import { sendPlatformEmail, buildPasswordResetEmail, isSmtpConfigured } from '@/lib/platform-email';

function landingBase(): string {
  return (
    process.env.NEXT_PUBLIC_LANDING_URL ||
    process.env.NEXT_PUBLIC_APP_URL ||
    'https://workflow.mk'
  ).replace(/\/$/, '');
}

const GENERIC =
  'If an account exists for that email, a reset link has been sent. Check your inbox and spam folder.';

export async function POST(request: NextRequest) {
  try {
    const ip = getClientIp(request);
    const limited = rateLimit(`platform-forgot:${ip}`, 8, 15 * 60 * 1000);
    if (!limited.success) {
      return NextResponse.json({ error: 'Too many requests. Try again later.' }, { status: 429 });
    }

    const body = await request.json().catch(() => ({}));
    const email = String(body.email || '').trim().toLowerCase();
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json({ error: 'Enter a valid work email address.' }, { status: 400 });
    }

    const user = await prisma.platformUser.findUnique({
      where: { email },
      select: { id: true, name: true, email: true, isActive: true },
    });

    if (user?.isActive) {
      const token = `rst_${randomBytes(32).toString('hex')}`;
      const expiry = new Date(Date.now() + 60 * 60 * 1000);
      await prisma.platformUser.update({
        where: { id: user.id },
        data: { inviteToken: token, inviteTokenExpiry: expiry },
      });

      const resetUrl = `${landingBase()}/reset-password?token=${token}`;
      const mail = buildPasswordResetEmail({
        name: user.name || 'there',
        resetUrl,
        expiresIn: '1 hour',
      });

      if (isSmtpConfigured()) {
        await sendPlatformEmail({
          to: user.email,
          subject: mail.subject,
          html: mail.html,
          text: mail.text,
        });
      } else {
        console.warn('[platform-forgot-password] SMTP is not configured; reset URL was not emailed.');
      }
    }

    return NextResponse.json({
      message: GENERIC,
      smtpConfigured: isSmtpConfigured(),
    });
  } catch (e) {
    console.error('[platform-forgot-password]', e);
    return NextResponse.json({ error: 'Request failed' }, { status: 500 });
  }
}
