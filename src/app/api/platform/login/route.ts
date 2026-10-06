import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { prisma } from '@/lib/blog-db';
import { attachUnifiedSessionCookies } from '@/lib/platform-cookies';
import type { PlatformUserRecord } from '@/lib/platform-auth';
import { ensurePlatformSchema } from '@/lib/ensure-platform-schema';
import {
  coercePlatformUserRow,
  parseLoginIntent,
} from '@/lib/platform-schema-sql';
import { isMysqlSchemaGapError } from '@/lib/mysql-from-prisma';

function asRecord(user: {
  id: string;
  email: string;
  name: string;
  role: string;
  isActive: boolean;
  passwordHash: string;
  platformTenantId: string | null;
  atsUserId: string | null;
  hrmsAuthUserId: string | null;
  mustChangePassword?: boolean;
  inviteToken?: string | null;
  inviteTokenExpiry?: Date | null;
  tokenVersion?: number;
  platformTenant?: PlatformUserRecord['platformTenant'];
}): PlatformUserRecord & { passwordHash: string; isActive: boolean } {
  return {
    ...user,
    tokenVersion: user.tokenVersion ?? 0,
    platformTenant: user.platformTenant ?? null,
  };
}

/** Live MySQL may be missing newer columns; never fail operator login for that. */
async function loadUserByEmail(email: string) {
  const tryPrisma = async () => {
    try {
      const user = await prisma.platformUser.findUnique({
        where: { email },
        include: { platformTenant: true },
      });
      if (user) return asRecord(user);
    } catch (err) {
      console.warn('[platform/login] findUnique+tenant failed', err);
      if (isMysqlSchemaGapError(err)) throw err;
    }

    try {
      const user = await prisma.platformUser.findUnique({ where: { email } });
      if (user) return asRecord(user);
    } catch (err) {
      console.warn('[platform/login] findUnique failed', err);
      if (isMysqlSchemaGapError(err)) throw err;
    }

    const rows = await prisma.$queryRaw<Array<Record<string, unknown>>>`
      SELECT id, email, passwordHash, name, platformTenantId, atsUserId, hrmsAuthUserId, role, isActive
      FROM PlatformUser WHERE email = ${email} LIMIT 1
    `;
    const row = rows[0];
    if (!row) return null;
    return asRecord(coercePlatformUserRow(row));
  };

  try {
    return await tryPrisma();
  } catch (err) {
    if (!isMysqlSchemaGapError(err)) {
      console.error('[platform/login] lookup failed', err);
      return null;
    }
    await ensurePlatformSchema({ force: true });
    try {
      return await tryPrisma();
    } catch (retryErr) {
      console.error('[platform/login] lookup retry failed', retryErr);
      return null;
    }
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { email, password } = body;
    const intent = parseLoginIntent(body.intent);

    await ensurePlatformSchema();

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

    const user = await loadUserByEmail(normalizedEmail);

    if (!user || !user.isActive) {
      return NextResponse.json(
        { error: 'We could not verify that work email and password.' },
        { status: 401 },
      );
    }

    if (!user.passwordHash) {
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

    // Pending invite must not block the Platform Operator.
    if (
      user.role !== 'SUPER_ADMIN' &&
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

    try {
      await prisma.platformUser.update({
        where: { id: user.id },
        data: { lastLoginAt: new Date() },
      });
    } catch (err) {
      console.warn('[platform/login] lastLoginAt skipped', err);
    }

    if (user.platformTenantId) {
      try {
        const { ensureWorkspaceOwner } = await import('@/lib/platform-team');
        await ensureWorkspaceOwner(user.platformTenantId);
      } catch (err) {
        console.warn('[platform/login] owner ensure skipped', err);
      }
    }

    const { createPlatformUserSession } = await import('@/lib/platform-sessions');
    const deviceSession = await createPlatformUserSession({
      userId: user.id,
      request,
    });

    const mustChange = user.mustChangePassword === true;
    const redirect =
      intent === 'operator'
        ? '/super-admin'
        : mustChange
          ? '/portal/change-password'
          : '/portal';

    const response = NextResponse.json({
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        tenantId: user.platformTenantId,
        mustChangePassword: mustChange,
      },
      redirect,
    });

    try {
      return attachUnifiedSessionCookies(response, user, {
        workspaceApps: intent === 'workspace',
        sessionId: deviceSession?.id ?? null,
      });
    } catch (err) {
      console.error('[platform/login] session cookie failed', err);
      return NextResponse.json(
        { error: 'Unable to complete sign-in right now. Please try again.' },
        { status: 500 },
      );
    }
  } catch (e) {
    console.error('[platform/login]', e);
    return NextResponse.json(
      { error: 'Unable to complete sign-in right now. Please try again.' },
      { status: 500 },
    );
  }
}
