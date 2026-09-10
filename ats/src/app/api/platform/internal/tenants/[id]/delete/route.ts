/**
 * POST /api/platform/internal/tenants/[id]/delete
 *
 * Soft-delete an ATS company for Platform Command Center cleanup.
 * Suspends the org, deactivates users, and archives the slug so registry
 * sync will not re-import it. Data rows are retained (enterprise-safe).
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
    return NextResponse.json({ ok: true, alreadyDeleted: true, orgId: id });
  }

  const archivedSlug = `__deleted__${Date.now()}_${id.slice(-8)}`.slice(0, 80);

  await prisma.$transaction([
    prisma.user.updateMany({
      where: { organizationId: id },
      data: { isActive: false },
    }),
    prisma.company.update({
      where: { id },
      data: {
        isSuspended: true,
        suspendedAt: new Date(),
        isPublished: false,
        slug: archivedSlug,
        name: company.name.startsWith('[Deleted]')
          ? company.name
          : `[Deleted] ${company.name}`.slice(0, 120),
      },
    }),
  ]);

  return NextResponse.json({ ok: true, orgId: id, slug: archivedSlug });
}
