import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { randomBytes } from 'crypto';
import { generatePasswordResetEmail } from '@/lib/email';
import { enqueueEmail } from '@/lib/enqueue-email';
import { rateLimit, getClientIp } from '@/lib/rate-limit';
import { ensureAppMysqlSchema } from '@/lib/ensure-app-mysql-schema';
import { isMysqlSchemaGapError } from '@/lib/mysql-from-prisma';

import { env } from '@/lib/env';

export async function POST(request: NextRequest) {
  try {
    const ip = getClientIp(request);
    const rl = rateLimit(`forgot-password:${ip}`, 5, 15 * 60 * 1000);
    if (!rl.success) {
      return NextResponse.json(
        { error: 'Too many requests. Please try again later.' },
        { status: 429, headers: { 'Retry-After': String(rl.retryAfterSeconds) } },
      );
    }

    const body = await request.json();
    const email = (body?.email ?? '').toString().trim().toLowerCase();
    if (!email) return NextResponse.json({ error: 'Email is required' }, { status: 400 });

    await ensureAppMysqlSchema();
    let user;
    try {
      user = await prisma.user.findUnique({
        where: { email },
        select: { id: true, name: true, email: true, organizationId: true },
      });
    } catch (err) {
      if (!isMysqlSchemaGapError(err)) throw err;
      await ensureAppMysqlSchema({ force: true });
      user = await prisma.user.findUnique({
        where: { email },
        select: { id: true, name: true, email: true, organizationId: true },
      });
    }

    // Always return 200 — don't leak whether the email exists
    if (!user) {
      return NextResponse.json({ message: 'If an account exists for that email, a reset link has been sent.' });
    }

    const token = randomBytes(32).toString('hex');
    const expiry = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

    await prisma.user.update({
      where: { id: user.id },
      data: { resetToken: token, resetTokenExpiry: expiry },
    });

    const resetUrl = `${env.APP_URL}/reset-password?token=${token}`;
    const { subject, html, text } = generatePasswordResetEmail(user.name, resetUrl);

    await enqueueEmail({
      to: user.email,
      subject,
      html,
      text,
      organizationId: user.organizationId,
    });

    return NextResponse.json({ message: 'If an account exists for that email, a reset link has been sent.' });
  } catch (e) {
    console.error('POST /api/auth/forgot-password', e);
    return NextResponse.json({ error: 'Request failed' }, { status: 500 });
  }
}
