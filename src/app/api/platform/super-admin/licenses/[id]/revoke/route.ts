/**
 * POST /api/platform/super-admin/licenses/[id]/revoke
 */
import { NextRequest, NextResponse } from 'next/server';
import { getPlatformSession } from '@/lib/platform-auth';
import { prisma } from '@/lib/blog-db';
import { isVendorHubMode } from '@/lib/vendor-license';
import { recordAudit } from '@/lib/platform-audit';

export async function POST(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const session = await getPlatformSession();
  if (!session || session.role !== 'SUPER_ADMIN') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }
  if (!isVendorHubMode()) {
    return NextResponse.json({ error: 'Vendor mode disabled' }, { status: 400 });
  }

  const { id } = await context.params;
  const license = await prisma.vendorLicense.findUnique({ where: { id } });
  if (!license) {
    return NextResponse.json({ error: 'License not found' }, { status: 404 });
  }
  if (license.status === 'REVOKED') {
    return NextResponse.json({ ok: true, status: 'REVOKED' });
  }

  await prisma.vendorLicense.update({
    where: { id },
    data: { status: 'REVOKED', revokedAt: new Date() },
  });

  await recordAudit({
    action: 'LICENSE_REVOKE',
    actor: session,
    metadata: { licenseId: id, keyPrefix: license.keyPrefix, label: license.label },
  });

  return NextResponse.json({ ok: true, status: 'REVOKED' });
}
