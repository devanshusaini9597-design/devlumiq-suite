import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/lib/server-auth';
import { buildAuthorizeUrl } from '@/lib/integrations/org-oauth';
import { OAUTH_PROVIDERS, type OrgOAuthProvider } from '@/lib/integrations/oauth-providers';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ provider: string }> },
) {
  const auth = await requireAuth(request, ['HR_ADMIN', 'SUPER_ADMIN', 'ADMIN', 'PAYROLL_ADMIN']);
  if (!auth) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { provider: raw } = await params;
  const provider = raw as OrgOAuthProvider;
  if (!OAUTH_PROVIDERS[provider]) {
    return NextResponse.json(
      { error: `Unsupported provider. Use: ${Object.keys(OAUTH_PROVIDERS).join(', ')}` },
      { status: 400 },
    );
  }

  const returnUrl =
    request.nextUrl.searchParams.get('returnUrl') || '/hrms/settings/integrations';

  const result = await buildAuthorizeUrl({
    provider,
    companyId: auth.companyId,
    userId: auth.authUser.id,
    returnUrl,
  });

  if ('error' in result) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }

  return NextResponse.redirect(result.url);
}
