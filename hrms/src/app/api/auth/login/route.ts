import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { prisma } from '@/lib/prisma';
import { checkRateLimit, getRateLimitKey } from '@/lib/rate-limit';

export async function POST(request: Request) {
  try {
    // Phase B5: Rate limit login attempts per IP
    const rateLimit = await checkRateLimit(getRateLimitKey(request, 'login'));
    if (!rateLimit.allowed) {
      return NextResponse.json(
        { error: 'Too many login attempts. Please try again later.', retryAfter: rateLimit.retryAfter },
        { status: 429, headers: { 'Retry-After': String(rateLimit.retryAfter) } }
      );
    }

    const { email, password, companySlug, rememberMe } = await request.json();

    if (!email?.trim() || !password?.trim()) {
      return NextResponse.json({ error: 'Email and password are required' }, { status: 400 });
    }

    const normalizedEmail = email.toLowerCase().trim();
    let user;

    // Phase E5: Multi-tenant login with company scoping
    if (companySlug) {
      // Company specified - find company first, then user
      const company = await prisma.company.findUnique({
        where: { slug: companySlug },
        select: { id: true, isDemo: true },
      });

      if (!company) {
        return NextResponse.json({ error: 'Invalid email, password, or company' }, { status: 401 });
      }

      user = await prisma.authUser.findFirst({
        where: { email: normalizedEmail, companyId: company.id },
        include: { company: true },
      });
    } else {
      // No company specified - find by email only
      const users = await prisma.authUser.findMany({
        where: { email: normalizedEmail },
        include: { company: true },
      });

      if (users.length === 0) {
        return NextResponse.json({ error: 'Invalid email or password' }, { status: 401 });
      }

      if (users.length > 1) {
        // Multiple companies found - require companySlug for security
        return NextResponse.json({
          error: 'Multiple accounts found. Please specify your company.',
          requireCompanySlug: true,
        }, { status: 401 });
      }

      user = users[0];
    }

    if (!user || !user.isActive) {
      return NextResponse.json({ error: 'Invalid email or password' }, { status: 401 });
    }

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      return NextResponse.json({ error: 'Invalid email or password' }, { status: 401 });
    }

    // Phase B1: Sign session cookie with SESSION_SECRET
    if (!process.env.SESSION_SECRET) {
      throw new Error('SESSION_SECRET environment variable must be set');
    }
    const sessionSecret = process.env.SESSION_SECRET;
    const crypto = await import('crypto');
    const sessionData = `${user.id}|${user.role}`;
    const signature = crypto.createHmac('sha256', sessionSecret).update(sessionData).digest('hex').slice(0, 16);
    const sessionValue = encodeURIComponent(`${sessionData}|${signature}`);

    const cookieMaxAge = rememberMe ? 60 * 60 * 24 * 30 : 60 * 60 * 24 * 7;
    const response = NextResponse.json({
      id: user.id, email: user.email, name: user.name, role: user.role,
      companyId: user.companyId, companyName: user.company.name,
      companySlug: user.company.slug,
      isDemo: user.company.isDemo,
    });
    const cookieOpts = {
      httpOnly: true,
      path: '/',
      maxAge: cookieMaxAge,
      sameSite: 'lax' as const,
      secure: process.env.NODE_ENV === 'production',
    };
    response.cookies.set('hrms_session', sessionValue, cookieOpts);
    response.cookies.set('hrms_is_demo', user.company.isDemo ? '1' : '0', cookieOpts);
    return response;
  } catch (err) {
    console.error('[auth/login]', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
