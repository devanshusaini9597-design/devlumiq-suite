import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

/**
 * GET /api/auth/sso/start?org=<slug|id>
 * Auto-routes to SAML or OIDC based on the tenant's enabled IdP config.
 */
export async function GET(request: NextRequest) {
  const orgKey = new URL(request.url).searchParams.get('org');
  if (!orgKey) {
    return NextResponse.json({ error: 'org query param required' }, { status: 400 });
  }

  const company = await prisma.company.findFirst({
    where: { OR: [{ id: orgKey }, { slug: orgKey }] },
    select: { id: true },
  });
  if (!company) {
    return NextResponse.json({ error: 'Organization not found' }, { status: 404 });
  }

  const provider = await prisma.ssoProvider.findFirst({
    where: { organizationId: company.id, enabled: true },
    orderBy: { updatedAt: 'desc' },
  });

  if (!provider) {
    return NextResponse.json({ error: 'SSO is not configured for this organization' }, { status: 404 });
  }

  const isSaml = Boolean(provider.entityId && provider.ssoUrl && provider.certificate);
  const path = isSaml
    ? `/api/auth/sso/saml/start?org=${encodeURIComponent(company.id)}`
    : `/api/auth/sso/oidc/start?org=${encodeURIComponent(company.id)}&provider=${encodeURIComponent(provider.provider)}`;

  return NextResponse.redirect(new URL(path, request.url));
}
