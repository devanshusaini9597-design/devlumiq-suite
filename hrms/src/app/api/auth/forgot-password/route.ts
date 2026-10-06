import { NextResponse } from 'next/server';
import { randomBytes } from 'crypto';
import { prisma } from '@/lib/prisma';
import { generatePasswordResetEmail } from '@/lib/email';
import { enqueueEmail } from '@/lib/enqueue-email';
import { checkRateLimit, getRateLimitKey } from '@/lib/rate-limit';
import { ensureAppMysqlSchema } from '@/lib/ensure-app-mysql-schema';
import { env } from '@/lib/env';

export async function POST(request: Request) {
  try {
    // Phase B5: Rate limit forgot-password attempts per IP
    const rateLimit = await checkRateLimit(getRateLimitKey(request, 'forgot-password'));
    if (!rateLimit.allowed) {
      return NextResponse.json(
        { error: 'Too many attempts. Please try again later.', retryAfter: rateLimit.retryAfter },
        { status: 429, headers: { 'Retry-After': String(rateLimit.retryAfter) } }
      );
    }

    const { email, companySlug } = await request.json();

    if (!email?.trim()) {
      return NextResponse.json({ error: 'Email is required' }, { status: 400 });
    }

    const normalizedEmail = email.toLowerCase().trim();
    let user;

    await ensureAppMysqlSchema();

    // Phase E5: Multi-tenant forgot-password with company scoping
    if (companySlug) {
      const company = await prisma.company.findUnique({
        where: { slug: companySlug },
        select: { id: true },
      });

      if (company) {
        user = await prisma.authUser.findFirst({
          where: { email: normalizedEmail, companyId: company.id },
        });
      }
    } else {
      const users = await prisma.authUser.findMany({
        where: { email: normalizedEmail },
      });

      if (users.length === 1) {
        user = users[0];
      } else if (users.length > 1) {
        return NextResponse.json({
          error: 'Multiple accounts found. Please specify your company.',
          requireCompanySlug: true,
        }, { status: 400 });
      }
    }

    // Always return success to prevent email enumeration
    if (!user) {
      return NextResponse.json({ success: true });
    }

    // Generate secure token
    const token = randomBytes(32).toString('hex');
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

    // Invalidate any existing unused tokens for this email + company
    await prisma.passwordResetToken.updateMany({
      where: { email: user.email, companyId: user.companyId, used: false },
      data: { used: true },
    });

    // Create new token with company isolation
    await prisma.passwordResetToken.create({
      data: {
        email: user.email,
        token,
        expiresAt,
        companyId: user.companyId,
      },
    });

    // Build reset URL
    const baseUrl = env.APP_URL;
    const resetUrl = `${baseUrl}/reset-password?token=${token}`;

    // Send email using template helper
    const emailPayload = generatePasswordResetEmail(user.name, resetUrl);
    await enqueueEmail({
      to: user.email,
      ...emailPayload,
      companyId: user.companyId,
    });

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error('[auth/forgot-password]', err);
    return NextResponse.json({ error: 'Failed to process request' }, { status: 500 });
  }
}
