import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import {
  findDemoAuthUserByRole,
  getDemoWorkforcePreview,
  listDemoUsersFromDb,
} from '@/lib/demo-login';
import { DEMO_PASSWORD, DEMO_USERS_BY_ROLE, type HrmsDemoRole } from '@/lib/demo-users';
import { ensureDemoUsers } from '@/lib/ensure-demo-users';

function getSessionSecret(): string {
  if (!process.env.SESSION_SECRET) {
    throw new Error('SESSION_SECRET environment variable must be set');
  }
  return process.env.SESSION_SECRET;
}

function signHrmsSession(userId: string, role: string): string {
  const sessionData = `${userId}|${role}`;
  const signature = crypto
    .createHmac('sha256', getSessionSecret())
    .update(sessionData)
    .digest('hex')
    .slice(0, 16);
  return encodeURIComponent(`${sessionData}|${signature}`);
}

/** List seeded demo users + workforce stats from the database (login page). */
export async function GET() {
  try {
    const [users, workforce] = await Promise.all([
      listDemoUsersFromDb(),
      getDemoWorkforcePreview(),
    ]);
    return NextResponse.json({
      seeded: users.length > 0,
      password: process.env.DEMO_PASSWORD?.trim() || DEMO_PASSWORD,
      users,
      workforce,
    });
  } catch (e) {
    console.error('GET /api/auth/demo error:', e);
    return NextResponse.json({ seeded: false, users: [], workforce: null });
  }
}

/** DB-backed demo login — looks up seeded demo user by role and issues a real session. */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => ({}));
    const role = ((body?.role ?? 'HR_ADMIN') as string).toUpperCase() as HrmsDemoRole;

    if (!DEMO_USERS_BY_ROLE[role]) {
      return NextResponse.json({ error: 'Invalid demo role' }, { status: 400 });
    }

    let user = await findDemoAuthUserByRole(role);
    if (!user) {
      await ensureDemoUsers().catch((e) => console.error('ensureDemoUsers', e));
      user = await findDemoAuthUserByRole(role);
    }
    if (!user) {
      return NextResponse.json(
        {
          error: 'Demo accounts could not be created. Check DATABASE_URL and run npm run prod:setup.',
          code: 'DEMO_NOT_SEEDED',
        },
        { status: 503 },
      );
    }

    const sessionValue = signHrmsSession(user.id, user.role);
    const isDemo = user.company.isDemo;

    const cookieOpts = {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax' as const,
      path: '/',
      maxAge: 60 * 60 * 24,
    };

    const response = NextResponse.json({
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      companyId: user.companyId,
      companyName: user.company.name,
      companySlug: user.company.slug,
      isDemo,
    });

    response.cookies.set('hrms_session', sessionValue, cookieOpts);
    response.cookies.set('hrms_is_demo', isDemo ? '1' : '0', cookieOpts);
    return response;
  } catch (e: unknown) {
    const message = e instanceof Error ? e.message : 'Demo login failed';
    console.error('POST /api/auth/demo error:', message);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
