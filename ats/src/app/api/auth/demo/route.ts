import { NextRequest, NextResponse } from 'next/server';
import {
  signSession,
  sessionCookieOptions,
  SESSION_COOKIE,
  DEMO_COOKIE,
  createUserSession,
} from '@/lib/auth';
import { findDemoUserByRole, listDemoUsersFromDb } from '@/lib/demo-login';
import { DEMO_PASSWORD, DEMO_USERS_BY_ROLE, type DemoRole } from '@/lib/demo-users';
import { ensureDemoUsers } from '@/lib/ensure-demo-users';
import { getClientIp, rateLimit } from '@/lib/rate-limit';
import { demoAuthEnabled } from '@/lib/demo-auth';

/** Allow Neon cold-start time without Vercel killing the function early. */
export const maxDuration = 30;
export const dynamic = 'force-dynamic';

function demoDisabled() {
  return NextResponse.json(
    { error: 'Demo login is disabled on this deployment.', code: 'DEMO_DISABLED' },
    { status: 403 },
  );
}

function wakingResponse() {
  return NextResponse.json(
    {
      error: 'The demo database is waking up. Please try again in a few seconds.',
      code: 'DB_WAKING',
    },
    { status: 503 },
  );
}

/** List seeded demo users from the database (login page). */
export async function GET() {
  if (!demoAuthEnabled()) return demoDisabled();
  try {
    const users = await listDemoUsersFromDb();
    return NextResponse.json({
      seeded: users.length > 0,
      // Do not leak the demo password via API — UI already knows the shared demo password.
      users,
    });
  } catch (e) {
    console.error('GET /api/auth/demo error:', e);
    return NextResponse.json({ seeded: false, users: [], code: 'DB_WAKING' });
  }
}

/** DB-backed demo login — looks up seeded demo user by role and issues a real session. */
export async function POST(request: NextRequest) {
  if (!demoAuthEnabled()) return demoDisabled();
  try {
    const ip = getClientIp(request);
    const limited = rateLimit(`demo-login:${ip}`, 20, 15 * 60 * 1000);
    if (!limited.success) {
      return NextResponse.json({ error: 'Too many demo login attempts. Try again later.' }, { status: 429 });
    }

    const body = await request.json().catch(() => ({}));
    const role = ((body?.role ?? '') as string).toUpperCase() as DemoRole;

    if (!DEMO_USERS_BY_ROLE[role]) {
      return NextResponse.json({ error: 'Invalid demo role' }, { status: 400 });
    }

    let user = await findDemoUserByRole(role);
    if (!user?.organizationId) {
      await ensureDemoUsers().catch((e) => console.error('ensureDemoUsers', e));
      user = await findDemoUserByRole(role);
    }
    if (!user?.organizationId) {
      return NextResponse.json(
        {
          error: 'Demo accounts could not be created. Check DATABASE_URL and run npm run prod:setup.',
          code: 'DEMO_NOT_SEEDED',
        },
        { status: 503 },
      );
    }

    const tv = user.tokenVersion ?? 0;
    const token = signSession({
      userId: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      organizationId: user.organizationId,
      tokenVersion: tv,
    });

    await createUserSession(user.id, tv, ip, request.headers.get('user-agent'));

    const isDemo = user.organization?.isDemo ?? false;
    const cookieOpts = sessionCookieOptions();

    const response = NextResponse.json({
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        initials: user.name.slice(0, 2).toUpperCase(),
        isDemo,
      },
    });

    response.cookies.set(SESSION_COOKIE, token, cookieOpts);
    response.cookies.set(DEMO_COOKIE, isDemo ? '1' : '0', cookieOpts);
    return response;
  } catch (e: unknown) {
    const message = e instanceof Error ? e.message : 'Demo login failed';
    console.error('POST /api/auth/demo error:', message);
    return wakingResponse();
  }
}
