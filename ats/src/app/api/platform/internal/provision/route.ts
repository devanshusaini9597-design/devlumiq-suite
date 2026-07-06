/**
 * POST /api/platform/internal/provision — ATS tenant provisioning (platform hub only)
 * DELETE — rollback failed bundle registration
 */
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import bcrypt from 'bcryptjs';

function authorized(request: NextRequest): boolean {
  const secret = process.env.PLATFORM_SERVICE_SECRET || process.env.HRMS_SYNC_SECRET;
  if (!secret) return false;
  return request.headers.get('x-platform-service-secret') === secret;
}

function slugify(name: string) {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
}

export async function POST(request: NextRequest) {
  if (!authorized(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { companyName, email, password, name } = await request.json();
    if (!companyName?.trim() || !email?.trim() || !password || !name?.trim()) {
      return NextResponse.json({ error: 'companyName, email, password, and name are required' }, { status: 400 });
    }

    const normalizedEmail = email.toLowerCase().trim();
    const existing = await prisma.user.findUnique({ where: { email: normalizedEmail } });
    if (existing) {
      return NextResponse.json({ error: 'Email already registered in ATS' }, { status: 409 });
    }

    const slug = `${slugify(companyName)}-${Date.now()}`;
    const passwordHash = await bcrypt.hash(password, 12);

    const company = await prisma.company.create({
      data: {
        name: companyName.trim(),
        slug,
        isPublished: false,
      },
    });

    const user = await prisma.user.create({
      data: {
        name: name.trim(),
        email: normalizedEmail,
        password: passwordHash,
        role: 'ADMIN',
        organizationId: company.id,
        isEmailVerified: true,
      },
    });

    await prisma.subscription.create({
      data: {
        organizationId: company.id,
        plan: 'FREE',
        status: 'ACTIVE',
      },
    }).catch(() => {});

    return NextResponse.json({
      orgId: company.id,
      userId: user.id,
      slug: company.slug,
    });
  } catch (e) {
    console.error('[platform/provision ATS]', e);
    return NextResponse.json({ error: 'ATS provision failed' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  if (!authorized(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { orgId } = await request.json();
    if (!orgId) return NextResponse.json({ error: 'orgId required' }, { status: 400 });

    await prisma.user.deleteMany({ where: { organizationId: orgId } });
    await prisma.subscription.deleteMany({ where: { organizationId: orgId } }).catch(() => {});
    await prisma.company.delete({ where: { id: orgId } }).catch(() => {});

    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error('[platform/provision ATS DELETE]', e);
    return NextResponse.json({ error: 'Rollback failed' }, { status: 500 });
  }
}
