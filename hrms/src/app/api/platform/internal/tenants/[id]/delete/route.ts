/**
 * POST /api/platform/internal/tenants/[id]/delete
 *
 * Soft-delete an HRMS company for Platform Command Center cleanup.
 * Suspends the company, deactivates users, archives the slug, and clears
 * ATS linkage so registry sync will not re-import it.
 */
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { isPlatformServiceRequest } from '@/lib/platform-internal';

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  if (!isPlatformServiceRequest(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { id } = await params;
  const company = await prisma.company.findUnique({ where: { id } });
  if (!company) {
    return NextResponse.json({ error: 'Tenant not found' }, { status: 404 });
  }

  if (company.slug.startsWith('__deleted__')) {
    return NextResponse.json({ ok: true, alreadyDeleted: true, companyId: id });
  }

  const archivedSlug = `__deleted__${Date.now()}_${id.slice(-8)}`.slice(0, 80);

  await prisma.$transaction([
    prisma.authUser.updateMany({
      where: { companyId: id },
      data: { isActive: false },
    }),
    prisma.company.update({
      where: { id },
      data: {
        isSuspended: true,
        suspendedAt: new Date(),
        subscriptionStatus: 'CANCELED',
        atsOrgId: null,
        slug: archivedSlug,
        name: company.name.startsWith('[Deleted]')
          ? company.name
          : `[Deleted] ${company.name}`.slice(0, 120),
      },
    }),
  ]);

  return NextResponse.json({ ok: true, companyId: id, slug: archivedSlug });
}
