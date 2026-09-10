/**
 * GET /api/platform/internal/integrations?companyId=
 * Service-secret: list IntegrationConfig rows for an HRMS company (no secrets).
 */
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { isPlatformServiceRequest } from '@/lib/platform-internal';

export async function GET(request: NextRequest) {
  if (!isPlatformServiceRequest(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const companyId = request.nextUrl.searchParams.get('companyId');
  if (!companyId) {
    return NextResponse.json({ error: 'companyId required' }, { status: 400 });
  }

  try {
    const rows = await prisma.integrationConfig.findMany({
      where: { companyId },
      select: {
        provider: true,
        enabled: true,
        accessToken: true,
        externalId: true,
        updatedAt: true,
      },
    });

    return NextResponse.json({
      app: 'HRMS',
      companyId,
      integrations: rows.map((r) => ({
        provider: r.provider,
        enabled: r.enabled,
        hasToken: !!r.accessToken,
        externalId: r.externalId,
        updatedAt: r.updatedAt.toISOString(),
      })),
    });
  } catch (e) {
    console.error('[internal/integrations]', e);
    return NextResponse.json({ app: 'HRMS', companyId, integrations: [] });
  }
}
