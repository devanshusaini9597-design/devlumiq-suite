import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import bcrypt from 'bcryptjs';

/**
 * POST /api/super-admin/bootstrap
 *
 * First-run Super Admin setup endpoint.
 * - Blocked permanently once ANY Super Admin exists.
 * - Requires SUPER_ADMIN_BOOTSTRAP_SECRET in .env.
 *
 * Body: { email, password, name, bootstrapSecret }
 */
export async function POST(request: NextRequest) {
  const configuredSecret = process.env.SUPER_ADMIN_BOOTSTRAP_SECRET;
  if (!configuredSecret) {
    return NextResponse.json(
      { error: 'Bootstrap is disabled. Set SUPER_ADMIN_BOOTSTRAP_SECRET in .env to enable first-run setup.' },
      { status: 403 }
    );
  }

  try {
    const { email, password, name, bootstrapSecret } = await request.json();

    if (!bootstrapSecret || bootstrapSecret !== configuredSecret) {
      return NextResponse.json({ error: 'Invalid bootstrap secret.' }, { status: 403 });
    }

    // Check if any SUPER_ADMIN already exists in AuthUser table
    const existingSuperAdmin = await prisma.authUser.findFirst({
      where: { role: 'SUPER_ADMIN' },
      select: { id: true },
    });

    if (existingSuperAdmin) {
      return NextResponse.json(
        { error: 'A Super Admin already exists. Bootstrap is permanently disabled.' },
        { status: 409 }
      );
    }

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

    // For SUPER_ADMIN (platform operator), we need a special "platform" company
    // or we can create without company for cross-tenant access
    // First check if email already exists
    const existingUser = await prisma.authUser.findFirst({ 
      where: { email: email.toLowerCase() },
      select: { id: true, email: true, name: true, role: true, companyId: true }
    });
    
    if (existingUser) {
      // Promote existing user to SUPER_ADMIN
      const promoted = await prisma.authUser.update({
        where: { id: existingUser.id },
        data: { role: 'SUPER_ADMIN' },
        select: { id: true, email: true, name: true, role: true },
      });
      return NextResponse.json({
        success: true,
        message: `Existing user ${promoted.email} promoted to SUPER_ADMIN.`,
        user: promoted,
      });
    }

    // Create a platform company for the Super Admin
    const platformCompany = await prisma.company.upsert({
      where: { slug: 'platform-admin' },
      update: {},
      create: {
        name: 'Platform Administration',
        slug: 'platform-admin',
        isDemo: false,
        plan: 'ENTERPRISE',
      },
    });

    const passwordHash = await bcrypt.hash(password, 12);
    const superAdmin = await prisma.authUser.create({
      data: {
        email: email.toLowerCase(),
        name,
        passwordHash,
        role: 'SUPER_ADMIN',
        companyId: platformCompany.id,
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

export async function GET() {
  const configuredSecret = process.env.SUPER_ADMIN_BOOTSTRAP_SECRET;
  if (!configuredSecret) {
    return NextResponse.json({ available: false, reason: 'SUPER_ADMIN_BOOTSTRAP_SECRET not set.' });
  }

  const existingSuperAdmin = await prisma.authUser.findFirst({
    where: { role: 'SUPER_ADMIN' },
    select: { id: true },
  }).catch(() => null);

  return NextResponse.json({
    available: !existingSuperAdmin,
    reason: existingSuperAdmin ? 'Super Admin already exists.' : 'Ready for first-run setup.',
  });
}
