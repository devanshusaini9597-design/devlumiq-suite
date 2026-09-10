import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/lib/server-auth';
import { buildAuthorizeUrl } from '@/lib/integrations/org-oauth';
import { OAUTH_PROVIDERS, type OrgOAuthProvider } from '@/lib/integrations/oauth-providers';
import { safeInternalPath } from '@/lib/safe-redirect';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ provider: string }> },
) {
  const auth = await requireAuth(request, [
    'HR_ADMIN',
    'SUPER_ADMIN',
    'ADMIN',
    'OWNER',
    'PAYROLL_ADMIN',
  ]);
  const returnUrl = safeInternalPath(
    request.nextUrl.searchParams.get('returnUrl'),
    '/hrms/settings/integrations',
  );
  // Only redirect to a known safe internal path (never user-controlled absolute URL).
  const settingsUrl = new URL(returnUrl, request.nextUrl.origin);

  if (!auth) {
    // URLSearchParams encodes automatically — do not double-encode.
    settingsUrl.searchParams.set('error', 'Sign in required');
    return NextResponse.redirect(settingsUrl);
  }

  const { provider: raw } = await params;
  const provider = raw as OrgOAuthProvider;
  if (!OAUTH_PROVIDERS[provider]) {
    settingsUrl.searchParams.set(
      'error',
      `Unsupported provider. Use: ${Object.keys(OAUTH_PROVIDERS).join(', ')}`,
    );
    return NextResponse.redirect(settingsUrl);
  }

  const result = await buildAuthorizeUrl({
    provider,
    companyId: auth.companyId,
    userId: auth.authUser.id,
    returnUrl,
  });

  if ('error' in result) {
    settingsUrl.searchParams.set('provider', provider);
    settingsUrl.searchParams.set('error', result.error);
    return NextResponse.redirect(settingsUrl);
  }

  return NextResponse.redirect(result.url);
}
