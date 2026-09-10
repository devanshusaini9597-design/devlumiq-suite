import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { prisma } from '@/lib/blog-db';
import { attachUnifiedSessionCookies } from '@/lib/platform-cookies';

type LoginIntent = 'workspace' | 'operator';

function parseIntent(raw: unknown): LoginIntent {
  return raw === 'operator' ? 'operator' : 'workspace';
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { email, password } = body;
    const intent = parseIntent(body.intent);

    if (!email?.trim() || !password) {
      return NextResponse.json(
        { error: 'Work email and password are required.' },
        { status: 400 },
      );
    }

    const normalizedEmail = email.toLowerCase().trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/i.test(normalizedEmail)) {
      return NextResponse.json(
        { error: 'Enter a valid work email address.' },
        { status: 400 },
      );
    }

    const user = await prisma.platformUser.findUnique({
      where: { email: normalizedEmail },
      include: { platformTenant: true },
    });

    if (!user || !user.isActive) {
      return NextResponse.json(
        { error: 'We could not verify that work email and password.' },
        { status: 401 },
      );
    }

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      return NextResponse.json(
        { error: 'We could not verify that work email and password.' },
        { status: 401 },
      );
    }

    // Pending email invite — must activate via invitation link first.
    if (
      user.inviteToken &&
      user.inviteTokenExpiry &&
      user.inviteTokenExpiry.getTime() > Date.now()
    ) {
      return NextResponse.json(
        {
          error:
            'Your account activation is still pending. Open the invitation link sent to your email to set your password, then sign in here.',
          code: 'ACCOUNT_SETUP_REQUIRED',
        },
        { status: 403 },
      );
    }

    if (user.platformTenant?.isSuspended && user.role !== 'SUPER_ADMIN') {
      return NextResponse.json(
        { error: 'This organization is suspended. Please contact support for assistance.' },
        { status: 403 },
      );
    }

    if (intent === 'workspace') {
      // Install admin may also own a company workspace (linked via /register).
      if (user.role === 'SUPER_ADMIN' && !user.platformTenantId) {
        return NextResponse.json(
          {
            error:
              'No company workspace is linked to this email yet. Create your workspace to continue, then sign in here.',
            code: 'WORKSPACE_REQUIRED',
          },
          { status: 403 },
        );
      }
    } else if (user.role !== 'SUPER_ADMIN') {
      return NextResponse.json(
        {
          error: 'Use Workspace sign-in for this email to open your company portal.',
          code: 'WORKSPACE_LOGIN_REQUIRED',
        },
        { status: 403 },
      );
    }

    await prisma.platformUser.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });

    if (user.platformTenantId) {
      try {
        const { ensureWorkspaceOwner } = await import('@/lib/platform-team');
        await ensureWorkspaceOwner(user.platformTenantId);
      } catch (err) {
        console.warn('[platform/login] owner ensure skipped', err);
      }
    }

    const refreshed = await prisma.platformUser.findUnique({
      where: { id: user.id },
      include: { platformTenant: true },
    });
    const sessionUser = refreshed || user;

    const { createPlatformUserSession } = await import('@/lib/platform-sessions');
    const deviceSession = await createPlatformUserSession({
      userId: sessionUser.id,
      request,
    });

    const mustChange = sessionUser.mustChangePassword === true;
    const redirect =
      intent === 'operator'
        ? '/super-admin'
        : mustChange
          ? '/portal/change-password'
          : '/portal';

    const response = NextResponse.json({
      user: {
        id: sessionUser.id,
        email: sessionUser.email,
        name: sessionUser.name,
        role: sessionUser.role,
        tenantId: sessionUser.platformTenantId,
        mustChangePassword: mustChange,
      },
      redirect,
    });

    return attachUnifiedSessionCookies(response, sessionUser, {
      workspaceApps: intent === 'workspace',
      sessionId: deviceSession?.id ?? null,
    });
  } catch (e) {
    console.error('[platform/login]', e);
    return NextResponse.json(
      { error: 'Unable to complete sign-in right now. Please try again.' },
      { status: 500 },
    );
  }
}
