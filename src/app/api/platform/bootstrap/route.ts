import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { prisma } from '@/lib/blog-db';
import { attachUnifiedSessionCookies } from '@/lib/platform-cookies';
import { ensurePlatformSchema } from '@/lib/ensure-platform-schema';

/**
 * POST /api/platform/bootstrap — Create the platform operator (SUPER_ADMIN)
 */
export async function POST(request: NextRequest) {
  const configuredSecret = process.env.SUPER_ADMIN_BOOTSTRAP_SECRET;
  if (!configuredSecret) {
    return NextResponse.json(
      { error: 'Bootstrap disabled. Set SUPER_ADMIN_BOOTSTRAP_SECRET in .env.local' },
      { status: 403 },
    );
  }

  try {
    await ensurePlatformSchema();
    const { email, password, name, bootstrapSecret } = await request.json();
    if (!bootstrapSecret || bootstrapSecret !== configuredSecret) {
      return NextResponse.json({ error: 'Invalid bootstrap secret' }, { status: 403 });
    }

    const existing = await prisma.platformUser.findFirst({
      where: { role: 'SUPER_ADMIN' },
      select: { id: true },
    });
    if (existing) {
      return NextResponse.json({ error: 'Platform operator already exists' }, { status: 409 });
    }

    if (!email || !password || !name) {
      return NextResponse.json({ error: 'email, password, and name are required' }, { status: 400 });
    }
    if (password.length < 12) {
      return NextResponse.json({ error: 'Password must be at least 12 characters' }, { status: 400 });
    }

    const normalizedEmail = email.toLowerCase().trim();
    const dup = await prisma.platformUser.findUnique({ where: { email: normalizedEmail } });
    if (dup) {
      return NextResponse.json({ error: 'Email already in use' }, { status: 409 });
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const user = await prisma.platformUser.create({
      data: {
        email: normalizedEmail,
        name: name.trim(),
        passwordHash,
        role: 'SUPER_ADMIN',
      },
      include: { platformTenant: true },
    });

    const response = NextResponse.json({
      success: true,
      message: 'Platform operator created. Redirecting to Super Admin…',
      redirect: '/super-admin',
    });

    return attachUnifiedSessionCookies(response, user);
  } catch (e) {
    console.error('[platform/bootstrap]', e);
    return NextResponse.json({ error: 'Bootstrap failed' }, { status: 500 });
  }
}

export async function GET() {
  const configuredSecret = process.env.SUPER_ADMIN_BOOTSTRAP_SECRET;
  if (!configuredSecret) {
    return NextResponse.json({ available: false, reason: 'SUPER_ADMIN_BOOTSTRAP_SECRET not set' });
  }

  await ensurePlatformSchema().catch(() => undefined);

  const existing = await prisma.platformUser.findFirst({
    where: { role: 'SUPER_ADMIN' },
    select: { id: true },
  }).catch(() => null);

  return NextResponse.json({
    available: !existing,
    reason: existing ? 'Platform operator already exists' : 'Ready for first-run setup',
  });
}
