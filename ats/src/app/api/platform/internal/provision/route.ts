/**
 * POST /api/platform/internal/provision — ATS tenant provisioning (platform hub only)
 * DELETE — rollback failed bundle registration
 */
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import bcrypt from 'bcryptjs';
import { PLAN_LIMITS, PlanId } from '@/lib/plan-limits';
import { isPlatformServiceRequest } from '@/lib/platform-internal';

function normalizePlan(plan: unknown): PlanId {
  const p = String(plan || 'FREE').toUpperCase();
  return (['FREE', 'STARTER', 'PRO', 'ENTERPRISE'].includes(p) ? p : 'FREE') as PlanId;
}

function authorized(request: NextRequest): boolean {
  return isPlatformServiceRequest(request);
}

function slugify(name: string) {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
}

function isPrismaUnique(err: unknown): boolean {
  return Boolean(err && typeof err === 'object' && 'code' in err && (err as { code?: string }).code === 'P2002');
}

export async function POST(request: NextRequest) {
  if (!authorized(request)) {
    return NextResponse.json(
      { error: 'Provisioning is not authorized. Check PLATFORM_SERVICE_SECRET on landing and ATS.' },
      { status: 401 },
    );
  }

  try {
    const { companyName, email, password, name, plan } = await request.json();
    if (!companyName?.trim() || !email?.trim() || !password || !name?.trim()) {
      return NextResponse.json(
        { error: 'Organization name, work email, password, and full name are required.' },
        { status: 400 },
      );
    }

    const selectedPlan = normalizePlan(plan);
    const seatsLimit = PLAN_LIMITS[selectedPlan].seats;
    const seats = seatsLimit === -1 ? 999999 : seatsLimit;

    const normalizedEmail = email.toLowerCase().trim();
    const existing = await prisma.user.findUnique({ where: { email: normalizedEmail } });
    if (existing) {
      return NextResponse.json(
        {
          error:
            'This work email is already registered in ATS. Sign in with that account, or use a different work email to create a new workspace. Organization names may be reused; emails must be unique.',
          code: 'EMAIL_EXISTS',
        },
        { status: 409 },
      );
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
        role: 'OWNER',
        organizationId: company.id,
        isEmailVerified: true,
      },
    });

    await prisma.subscription.create({
      data: {
        organizationId: company.id,
        plan: selectedPlan,
        status: 'ACTIVE',
        seats,
      },
    }).catch(() => {});

    return NextResponse.json({
      orgId: company.id,
      userId: user.id,
      slug: company.slug,
    });
  } catch (e) {
    console.error('[platform/provision ATS]', e);
    if (isPrismaUnique(e)) {
      return NextResponse.json(
        {
          error:
            'This work email is already in use in ATS. Use a different work email to create the workspace.',
          code: 'EMAIL_EXISTS',
        },
        { status: 409 },
      );
    }
    const detail =
      e instanceof Error
        ? e.message
        : typeof e === 'object' && e && 'message' in e
          ? String((e as { message?: string }).message || '')
          : '';
    const prismaCode =
      e && typeof e === 'object' && 'code' in e ? String((e as { code?: string }).code || '') : '';

    if (/does not exist in the current database/i.test(detail)) {
      return NextResponse.json(
        {
          error:
            'ATS database schema is out of date on this install. Ask your platform operator to update the ATS database (run prisma db push against the ATS production DATABASE_URL), then try creating the workspace again.',
          code: 'ATS_SCHEMA_DRIFT',
        },
        { status: 503 },
      );
    }

    return NextResponse.json(
      {
        error: detail
          ? `ATS workspace setup failed: ${detail.slice(0, 240)}`
          : 'We could not create the ATS workspace right now. Please try again in a moment. If this continues, contact your platform operator.',
        code: 'ATS_PROVISION_FAILED',
        ...(prismaCode ? { debugCode: prismaCode } : {}),
      },
      { status: 500 },
    );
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
