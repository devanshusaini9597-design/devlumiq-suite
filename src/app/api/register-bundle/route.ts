import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { prisma } from '@/lib/blog-db';
import { attachUnifiedSessionCookies } from '@/lib/platform-cookies';
import { provisionUnifiedTenant } from '@/lib/platform-provision';

export async function POST(request: NextRequest) {
  try {
    const { companyName, email, password, firstName, lastName } = await request.json();

    if (!companyName || !email || !password || !firstName || !lastName) {
      return NextResponse.json(
        { error: 'companyName, email, password, firstName, and lastName are required.' },
        { status: 400 },
      );
    }

    if (password.length < 8) {
      return NextResponse.json({ error: 'Password must be at least 8 characters.' }, { status: 400 });
    }

    const result = await provisionUnifiedTenant({
      companyName,
      email,
      password,
      firstName,
      lastName,
    });

    const user = await prisma.platformUser.findUnique({
      where: { id: result.platformUserId },
      include: { platformTenant: true },
    });

    if (!user) {
      return NextResponse.json({ error: 'Registration succeeded but session failed.' }, { status: 500 });
    }

    const atsUrl = process.env.NEXT_PUBLIC_ATS_URL || 'http://localhost:3001';
    const hrmsUrl = process.env.NEXT_PUBLIC_HRMS_URL || 'http://localhost:3002';

    const response = NextResponse.json({
      success: true,
      partial: false,
      message: `Welcome! Your unified workspace for ${companyName.trim()} is ready.`,
      redirect: '/portal',
      ats: { url: atsUrl },
      hrms: { url: hrmsUrl },
    });

    return attachUnifiedSessionCookies(response, user);
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Registration failed';
    console.error('[register-bundle]', error);
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
