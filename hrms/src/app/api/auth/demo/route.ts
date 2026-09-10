import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import {
  findDemoAuthUserByRole,
  getDemoWorkforcePreview,
  listDemoUsersFromDb,
} from '@/lib/demo-login';
import { DEMO_PASSWORD, DEMO_USERS_BY_ROLE, type HrmsDemoRole } from '@/lib/demo-users';
import { ensureDemoUsers } from '@/lib/ensure-demo-users';
import { checkRateLimit, getRateLimitKey } from '@/lib/rate-limit';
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

function wakingResponse() {
  return NextResponse.json(
    {
      error: 'The demo database is waking up. Please try again in a few seconds.',
      code: 'DB_WAKING',
    },
    { status: 503 },
  );
}

/** List seeded demo users + workforce stats from the database (login page). */
export async function GET() {
  if (!demoAuthEnabled()) return demoDisabled();
  try {
    // One attempt only — long in-function retries burn Vercel's time budget
    // and turn a cold DB into a hard platform 500. Client retries instead.
    const [users, workforce] = await Promise.all([
      listDemoUsersFromDb(),
      getDemoWorkforcePreview(),
    ]);
    return NextResponse.json({
      seeded: users.length > 0,
      users,
      workforce,
    });
  } catch (e) {
    console.error('GET /api/auth/demo error:', e);
    // Soft-fail so the login UI still paints with fallback demo cards.
    return NextResponse.json({ seeded: false, users: [], workforce: null, code: 'DB_WAKING' });
  }
}

/** DB-backed demo login — looks up seeded demo user by role and issues a real session. */
export async function POST(request: NextRequest) {
  if (!demoAuthEnabled()) return demoDisabled();
  try {
    const limited = await checkRateLimit(getRateLimitKey(request, 'hrms-demo-login'), {
      maxAttempts: 20,
      windowMs: 15 * 60 * 1000,
    });
    if (!limited.allowed) {
      return NextResponse.json({ error: 'Too many demo login attempts. Try again later.' }, { status: 429 });
    }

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
    return wakingResponse();
  }
}
