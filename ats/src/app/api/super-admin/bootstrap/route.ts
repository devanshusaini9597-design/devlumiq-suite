import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import bcrypt from 'bcryptjs';

/**
 * POST /api/super-admin/bootstrap
 *
 * First-run Super Admin setup endpoint.
 * - Blocked permanently once ANY Super Admin exists in the database.
 * - Requires SUPER_ADMIN_BOOTSTRAP_SECRET from .env for security.
 *   Set a strong random value; omit it to disable bootstrapping entirely.
 *
 * Body: { email, password, name, bootstrapSecret }
 */
export async function POST(request: NextRequest) {
  // Must have a bootstrap secret configured
  const configuredSecret = process.env.SUPER_ADMIN_BOOTSTRAP_SECRET;
  if (!configuredSecret) {
    return NextResponse.json(
      { error: 'Bootstrap is disabled. Set SUPER_ADMIN_BOOTSTRAP_SECRET in .env to enable first-run setup.' },
      { status: 403 }
    );
  }

  try {
    const { email, password, name, bootstrapSecret } = await request.json();

    // Validate secret
    if (!bootstrapSecret || bootstrapSecret !== configuredSecret) {
      return NextResponse.json({ error: 'Invalid bootstrap secret.' }, { status: 403 });
    }

    // Block if any Super Admin already exists
    const existingSuperAdmin = await prisma.user.findFirst({
      where: { role: 'SUPER_ADMIN' },
      select: { id: true },
    });

    if (existingSuperAdmin) {
      return NextResponse.json(
        { error: 'A Super Admin already exists. Bootstrap is permanently disabled.' },
        { status: 409 }
      );
    }

    // Validate inputs
    if (!email || !password || !name) {
      return NextResponse.json({ error: 'email, password, and name are required.' }, { status: 400 });
    }

    if (password.length < 12) {
      return NextResponse.json({ error: 'Password must be at least 12 characters.' }, { status: 400 });
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return NextResponse.json({ error: 'Invalid email address.' }, { status: 400 });
    }

    // Check if email is taken
    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (existingUser) {
      // Promote existing user to Super Admin
      const promoted = await prisma.user.update({
        where: { email },
        data: { role: 'SUPER_ADMIN' },
        select: { id: true, email: true, name: true, role: true },
      });
      return NextResponse.json({
        success: true,
        message: `Existing user ${promoted.email} promoted to SUPER_ADMIN.`,
        user: promoted,
      });
    }

    // Create brand-new Super Admin
    const passwordHash = await bcrypt.hash(password, 12);
    const superAdmin = await prisma.user.create({
      data: {
        email,
        name,
        password: passwordHash,
        role: 'SUPER_ADMIN',
        emailVerified: new Date(), // pre-verified
      },
      select: { id: true, email: true, name: true, role: true, createdAt: true },
    });

    return NextResponse.json({
      success: true,
      message: 'Super Admin account created successfully.',
      user: superAdmin,
    });
  } catch (error: any) {
    console.error('Super Admin bootstrap error:', error);
    return NextResponse.json({ error: 'Bootstrap failed: ' + error.message }, { status: 500 });
  }
}

/**
 * GET /api/super-admin/bootstrap
 * Returns whether bootstrap is available (no Super Admin exists yet).
 * Safe to call unauthenticated — only reveals a boolean.
 */
export async function GET() {
  const configuredSecret = process.env.SUPER_ADMIN_BOOTSTRAP_SECRET;
  if (!configuredSecret) {
    return NextResponse.json({ available: false, reason: 'SUPER_ADMIN_BOOTSTRAP_SECRET not set.' });
  }

  const existingSuperAdmin = await prisma.user.findFirst({
    where: { role: 'SUPER_ADMIN' },
    select: { id: true },
  }).catch(() => null);

  return NextResponse.json({
    available: !existingSuperAdmin,
    reason: existingSuperAdmin ? 'Super Admin already exists.' : 'Ready for first-run setup.',
  });
}
