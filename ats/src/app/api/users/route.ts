import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { randomBytes } from 'crypto';
import { withOrgPermission } from '@/lib/with-permission';
import { ROLES, INVITABLE_ROLES } from '@/lib/roles';
import { checkOrgLimit } from '@/lib/plan-limits';
import type { SessionUser } from '@/lib/auth';
import { generateInviteEmail } from '@/lib/email';
import { enqueueEmail } from '@/lib/enqueue-email';
import { requireOrgId } from '@/lib/tenant-guards';

/** GET /api/users — list users in the same org (ADMIN only) */
export const GET = withOrgPermission('MANAGE_USERS', async (_req: NextRequest, _ctx, session: SessionUser) => {
  const org = requireOrgId(session.organizationId);
  if (!org.ok) return org.response;

  try {
    const orgFilter = { organizationId: org.orgId };
    const users = await prisma.user.findMany({
      where: orgFilter,
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        isActive: true,
        lastLoginAt: true,
        createdAt: true,
      },
    });
    return NextResponse.json({ users });
  } catch (e) {
    console.error('GET /api/users', e);
    return NextResponse.json({ error: 'Failed to load users' }, { status: 500 });
  }
});

const APP_URL = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';

/** POST /api/users — invite a user into the same org (ADMIN only) */
export const POST = withOrgPermission('MANAGE_USERS', async (request: NextRequest, _ctx, session: SessionUser) => {
  const org = requireOrgId(session.organizationId);
  if (!org.ok) return org.response;

  try {
    const body = await request.json();
    const name = (body?.name ?? '').toString().trim();
    const email = (body?.email ?? '').toString().trim().toLowerCase();
    const role = (body?.role ?? 'RECRUITER').toString().toUpperCase();

    if (!name) return NextResponse.json({ error: 'Name is required' }, { status: 400 });
    if (!email) return NextResponse.json({ error: 'Email is required' }, { status: 400 });
    const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRe.test(email)) return NextResponse.json({ error: 'Invalid email address' }, { status: 400 });
    if (role === 'OWNER' || role === 'SUPER_ADMIN') {
      return NextResponse.json(
        { error: 'Cannot invite an Owner or Super Admin. Invite Administrators from Suite portal or assign Admin here.' },
        { status: 403 },
      );
    }
    if (!Object.keys(ROLES).includes(role) || !([...INVITABLE_ROLES, 'ADMIN'] as string[]).includes(role)) {
      return NextResponse.json({ error: 'Invalid role' }, { status: 400 });
    }
    if (role === 'ADMIN' && session.role !== 'OWNER' && session.role !== 'SUPER_ADMIN') {
      return NextResponse.json(
        { error: 'Only the Owner can invite Administrators.' },
        { status: 403 },
      );
    }

    const limitCheck = await checkOrgLimit(org.orgId, 'seats');
    if (!limitCheck.allowed) {
      return NextResponse.json(
        { error: `Seat limit reached (${limitCheck.current}/${limitCheck.limit}). Upgrade your plan to add more users.`, code: 'PLAN_LIMIT_REACHED' },
        { status: 403 }
      );
    }

    const existing = await prisma.user.findFirst({
      where: {
        email,
        organizationId: org.orgId,
      },
    });
    if (existing) {
      return NextResponse.json({ error: 'A user with this email already exists in this organization' }, { status: 409 });
    }

    const inviteToken = randomBytes(32).toString('hex');
    const inviteTokenExpiry = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days

    const user = await prisma.user.create({
      data: {
        name,
        email,
        role: role as keyof typeof ROLES,
        organizationId: org.orgId,
        isEmailVerified: false,
        inviteToken,
        inviteTokenExpiry,
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        isActive: true,
        lastLoginAt: true,
        createdAt: true,
      },
    });

    const company = await prisma.company.findUnique({ where: { id: org.orgId }, select: { name: true } });
    const orgName = company?.name ?? 'your organisation';

    const setupUrl = `${APP_URL}/setup-account?token=${inviteToken}`;
    const { subject, html, text } = generateInviteEmail(name, session.name, orgName, setupUrl);
    await enqueueEmail({ to: email, subject, html, text, organizationId: org.orgId });

    return NextResponse.json({ user }, { status: 201 });
  } catch (e) {
    console.error('POST /api/users', e);
    return NextResponse.json({ error: 'Failed to invite user' }, { status: 500 });
  }
});
