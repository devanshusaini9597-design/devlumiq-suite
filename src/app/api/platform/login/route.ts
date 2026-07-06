import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { prisma } from '@/lib/blog-db';
import { attachUnifiedSessionCookies } from '@/lib/platform-cookies';

export async function POST(request: NextRequest) {
  try {
    const { email, password } = await request.json();
    if (!email?.trim() || !password) {
      return NextResponse.json({ error: 'Email and password are required' }, { status: 400 });
    }

    const normalizedEmail = email.toLowerCase().trim();
    const user = await prisma.platformUser.findUnique({
      where: { email: normalizedEmail },
      include: { platformTenant: true },
    });

    if (!user || !user.isActive) {
      return NextResponse.json({ error: 'Invalid email or password' }, { status: 401 });
    }

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      return NextResponse.json({ error: 'Invalid email or password' }, { status: 401 });
    }

    if (user.platformTenant?.isSuspended && user.role !== 'SUPER_ADMIN') {
      return NextResponse.json({ error: 'Your organization has been suspended. Contact support.' }, { status: 403 });
    }

    await prisma.platformUser.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });

    const response = NextResponse.json({
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        tenantId: user.platformTenantId,
      },
      redirect:
        user.role === 'SUPER_ADMIN'
          ? '/super-admin'
          : '/portal',
    });

    return attachUnifiedSessionCookies(response, user);
  } catch (e) {
    console.error('[platform/login]', e);
    return NextResponse.json({ error: 'Login failed' }, { status: 500 });
  }
}
