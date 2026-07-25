import { NextRequest, NextResponse } from 'next/server';
import {
  attachQuickBooksRealm,
  completeOAuth,
  decodeOAuthState,
} from '@/lib/integrations/org-oauth';
import { OAUTH_PROVIDERS, type OrgOAuthProvider } from '@/lib/integrations/oauth-providers';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ provider: string }> },
) {
  const appUrl = (process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3002').replace(/\/$/, '');
  const { provider: raw } = await params;
  const provider = raw as OrgOAuthProvider;
  const fallback = `${appUrl}/hrms/settings/integrations`;

  if (!OAUTH_PROVIDERS[provider]) {
    return NextResponse.redirect(`${fallback}?error=unknown_provider`);
  }

  const { searchParams } = request.nextUrl;
  if (searchParams.get('error')) {
    return NextResponse.redirect(
      `${fallback}?error=${encodeURIComponent(searchParams.get('error')!)}&provider=${provider}`,
    );
  }

  const code = searchParams.get('code');
  const state = searchParams.get('state');
  if (!code || !state) {
    return NextResponse.redirect(`${fallback}?error=missing_code&provider=${provider}`);
  }

  const result = await completeOAuth({ provider, code, state });

  if (result.ok && provider === 'quickbooks') {
    const realmId = searchParams.get('realmId');
    if (realmId) await attachQuickBooksRealm(result.companyId, realmId);
  }

  const returnPath = result.ok
    ? result.returnUrl
    : decodeOAuthState(state)?.returnUrl || '/hrms/settings/integrations';
  const returnBase = `${appUrl}${returnPath.startsWith('/') ? returnPath : `/${returnPath}`}`;

  if (!result.ok) {
    return NextResponse.redirect(
      `${returnBase}?error=${encodeURIComponent(result.error)}&provider=${provider}`,
    );
  }

  return NextResponse.redirect(`${returnBase}?connected=${provider}&success=1`);
}
