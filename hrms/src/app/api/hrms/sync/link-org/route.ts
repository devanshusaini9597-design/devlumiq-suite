import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

/**
 * POST /api/hrms/sync/link-org
 *
 * Links an HRMS organization to its corresponding ATS organization.
 * Called by the landing site's /api/register-bundle endpoint after
 * provisioning both ATS and HRMS accounts.
 *
 * This enables the ATS→HRMS hired-to-employee sync to know which HRMS org
 * to create employee records in.
 *
 * Protected by x-sync-secret (HRMS_SYNC_SECRET in .env).
 *
 * Body: { hrmsOrgId, atsOrgId }
 */
export async function POST(request: NextRequest) {
  const secret = process.env.HRMS_SYNC_SECRET;

  if (!secret) {
    return NextResponse.json({ error: 'Org linking is disabled: HRMS_SYNC_SECRET not set.' }, { status: 403 });
  }

  const reqSecret = request.headers.get('x-sync-secret');
  if (!reqSecret || reqSecret !== secret) {
    return NextResponse.json({ error: 'Unauthorized: invalid sync secret.' }, { status: 401 });
  }

  try {
    const { hrmsOrgId, atsOrgId } = await request.json();

    if (!hrmsOrgId || !atsOrgId) {
      return NextResponse.json({ error: 'hrmsOrgId and atsOrgId are required.' }, { status: 400 });
    }

    // Verify the HRMS org exists
    const org = await prisma.organization.findUnique({
      where: { id: hrmsOrgId },
      select: { id: true, name: true, atsOrgId: true },
    });

    if (!org) {
      return NextResponse.json({ error: `HRMS organization ${hrmsOrgId} not found.` }, { status: 404 });
    }

    if (org.atsOrgId && org.atsOrgId !== atsOrgId) {
      return NextResponse.json({
        error: `Organization is already linked to a different ATS org (${org.atsOrgId}).`,
      }, { status: 409 });
    }

    // Set the atsOrgId link
    const updated = await prisma.organization.update({
      where: { id: hrmsOrgId },
      data: { atsOrgId },
      select: { id: true, name: true, atsOrgId: true },
    });

    return NextResponse.json({
      success: true,
      message: `HRMS org "${updated.name}" linked to ATS org ${atsOrgId}.`,
      organization: updated,
    });

  } catch (error: any) {
    console.error('[link-org] Error:', error);
    return NextResponse.json({ error: 'Link failed: ' + error.message }, { status: 500 });
  }
}
