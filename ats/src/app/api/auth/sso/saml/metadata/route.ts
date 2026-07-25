import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { buildSaml } from '@/lib/saml';

/**
 * GET /api/auth/sso/saml/metadata?org=<slug|id>
 * Returns SP metadata XML for IdP configuration.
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
    where: {
      organizationId: company.id,
      enabled: true,
      entityId: { not: null },
      ssoUrl: { not: null },
      certificate: { not: null },
    },
  });

  if (!provider?.entityId || !provider.ssoUrl || !provider.certificate) {
    return NextResponse.json({ error: 'SAML not configured' }, { status: 404 });
  }

  const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3001';
  const callbackUrl = `${appUrl.replace(/\/$/, '')}/api/auth/sso/saml/acs`;
  const saml = buildSaml(provider, callbackUrl);
  const xml = saml.generateServiceProviderMetadata(null, null);

  return new NextResponse(xml, {
    headers: {
      'Content-Type': 'application/samlmetadata+xml',
      'Content-Disposition': 'inline; filename="sp-metadata.xml"',
    },
  });
}
