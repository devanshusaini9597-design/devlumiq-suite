import { NextRequest, NextResponse } from 'next/server';
import { getBundleRegisterUrl } from '@/lib/platform-urls';
import { rateLimit, getClientIp } from '@/lib/rate-limit';

/** POST /api/auth/register — disabled; use unified suite landing /register */
export async function POST(request: NextRequest) {
  const ip = getClientIp(request);
  const rl = rateLimit(`register:${ip}`, 10, 15 * 60 * 1000);
  if (!rl.success) {
    return NextResponse.json(
      { error: 'Too many attempts. Please try again later.' },
      { status: 429, headers: { 'Retry-After': String(rl.retryAfterSeconds) } },
    );
  }

  const origin =
    request.nextUrl?.origin ||
    request.headers.get('origin') ||
    process.env.NEXT_PUBLIC_APP_URL ||
    'http://localhost:3000';
  const registerUrl = getBundleRegisterUrl(origin);
  return NextResponse.json(
    {
      error: 'Standalone ATS signup is disabled. Create your unified ATS + HRMS workspace from the suite landing page.',
      redirect: registerUrl,
      code: 'BUNDLE_SIGNUP_REQUIRED',
    },
    { status: 403 },
  );
}
