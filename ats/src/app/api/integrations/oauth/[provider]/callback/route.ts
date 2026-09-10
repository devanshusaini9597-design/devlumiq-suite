import { NextRequest, NextResponse } from 'next/server';
import {
  attachQuickBooksRealm,
  completeOAuth,
  decodeOAuthState,
} from '@/lib/integrations/org-oauth';
import { OAUTH_PROVIDERS, type OrgOAuthProvider } from '@/lib/integrations/oauth-providers';

/**
 * GET /api/integrations/oauth/:provider/callback
 * Completes OAuth and redirects back to Settings → Integrations.
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ provider: string }> },
) {
  const appUrl = (process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000').replace(/\/$/, '');
  const { provider: raw } = await params;
  const provider = raw as OrgOAuthProvider;
  const fallback = `${appUrl}/dashboard/settings/integrations`;

  if (!OAUTH_PROVIDERS[provider]) {
    return NextResponse.redirect(`${fallback}?error=unknown_provider`);
  }

  const { searchParams } = request.nextUrl;
  const err = searchParams.get('error');
  if (err) {
    return NextResponse.redirect(
      `${fallback}?error=${encodeURIComponent(err)}&provider=${provider}`,
    );
  }

  const code = searchParams.get('code');
  const state = searchParams.get('state');
  if (!code || !state) {
    return NextResponse.redirect(`${fallback}?error=missing_code&provider=${provider}`);
  }

  let result: Awaited<ReturnType<typeof completeOAuth>>;
  try {
    result = await completeOAuth({ provider, code, state });
  } catch (e) {
    const message = e instanceof Error ? e.message : 'OAuth completion failed';
    return NextResponse.redirect(
      `${fallback}?error=${encodeURIComponent(message)}&provider=${provider}`,
    );
  }

  if (result.ok && provider === 'quickbooks') {
    const realmId = searchParams.get('realmId');
    if (realmId) {
      await attachQuickBooksRealm(result.organizationId, realmId);
    }
  }

  const returnBase = result.ok
    ? `${appUrl}${result.returnUrl.startsWith('/') ? result.returnUrl : `/${result.returnUrl}`}`
    : `${appUrl}${decodeOAuthState(state)?.returnUrl || '/dashboard/settings/integrations'}`;

  if (!result.ok) {
    return NextResponse.redirect(
      `${returnBase}?error=${encodeURIComponent(result.error)}&provider=${provider}`,
    );
  }

  try {
    const { notifyPlatformIntegrationSync } = await import('@/lib/platform-integration-sync');
    notifyPlatformIntegrationSync({
      app: 'ATS',
      orgId: result.organizationId,
      provider,
      enabled: true,
      hasToken: true,
    });
  } catch {
    /* non-blocking */
  }

  return NextResponse.redirect(
    `${returnBase}?connected=${provider}&success=1`,
  );
}
