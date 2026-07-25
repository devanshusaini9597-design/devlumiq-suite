import { NextResponse } from 'next/server';
import { getBundleRegisterUrl } from '@/lib/platform-urls';
import { checkRateLimit, getRateLimitKey } from '@/lib/rate-limit';

/** POST /api/auth/signup — disabled; use unified suite landing /register */
export async function POST(request: Request) {
  const rateLimit = await checkRateLimit(getRateLimitKey(request, 'signup'));
  if (!rateLimit.allowed) {
    return NextResponse.json(
      { error: 'Too many attempts. Please try again later.', retryAfter: rateLimit.retryAfter },
      { status: 429, headers: { 'Retry-After': String(rateLimit.retryAfter) } },
    );
  }

  const registerUrl = getBundleRegisterUrl(new URL(request.url).origin);
  return NextResponse.json(
    {
      error: 'Standalone HRMS signup is disabled. Create your unified ATS + HRMS workspace from the suite landing page.',
      redirect: registerUrl,
      code: 'BUNDLE_SIGNUP_REQUIRED',
    },
    { status: 403 },
  );
}
