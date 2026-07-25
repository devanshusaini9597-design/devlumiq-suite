import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { buildAuthorizeUrl } from '@/lib/integrations/org-oauth';
import { OAUTH_PROVIDERS, type OrgOAuthProvider } from '@/lib/integrations/oauth-providers';

/**
 * GET /api/integrations/oauth/:provider/start
 * Starts org-scoped OAuth; redirects to the IdP.
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ provider: string }> },
) {
  const session = await getSession();
  if (!session?.organizationId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  if (!['ADMIN', 'SUPER_ADMIN', 'OWNER'].includes(session.role)) {
    return NextResponse.json({ error: 'Admin required' }, { status: 403 });
  }

  const { provider: raw } = await params;
  const provider = raw as OrgOAuthProvider;
  if (!OAUTH_PROVIDERS[provider]) {
    return NextResponse.json(
      { error: `Unsupported OAuth provider. Use: ${Object.keys(OAUTH_PROVIDERS).join(', ')}` },
      { status: 400 },
    );
  }

  const requestedReturn = request.nextUrl.searchParams.get('returnUrl');
  const returnUrl =
    requestedReturn?.startsWith('/dashboard/')
      ? requestedReturn
      : '/dashboard/settings/integrations';

  const result = await buildAuthorizeUrl({
    provider,
    organizationId: session.organizationId,
    userId: session.id,
    returnUrl,
  });

  if ('error' in result) {
    const setupUrl = new URL('/dashboard/settings/integrations', request.nextUrl.origin);
    setupUrl.searchParams.set('provider', provider);
    setupUrl.searchParams.set('setup', '1');
    setupUrl.searchParams.set('error', result.error);
    return NextResponse.redirect(setupUrl);
  }

  return NextResponse.redirect(result.url);
}
