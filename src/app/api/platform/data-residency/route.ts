/**
 * Data Residency API — region catalog + durable PlatformDataResidency prefs.
 */
import { NextRequest, NextResponse } from 'next/server';
import DataResidencyManager, { REGIONS, type DataRegion } from '@/lib/data-residency';
import { getPlatformSession } from '@/lib/platform-auth';
import { prisma } from '@/lib/blog-db';

const residencyManager = new DataResidencyManager();

async function assertTenantAccess(tenantId: string) {
  const user = await getPlatformSession();
  if (!user) return { error: NextResponse.json({ error: 'Unauthorized' }, { status: 401 }) };
  if (user.role === 'SUPER_ADMIN') return { user, tenantId };
  if (user.platformTenantId !== tenantId) {
    return { error: NextResponse.json({ error: 'Forbidden' }, { status: 403 }) };
  }
  return { user, tenantId };
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const action = searchParams.get('action');
  const tenantId = searchParams.get('tenantId');

  switch (action) {
    case 'regions': {
      const regions = residencyManager.getAvailableRegions({
        gdprRequired: searchParams.get('gdpr') === 'true',
        hipaaRequired: searchParams.get('hipaa') === 'true',
        soc2Required: searchParams.get('soc2') === 'true',
      });
      return NextResponse.json({
        regions: regions.map((r) => ({
          id: r.id,
          name: r.name,
          location: r.location,
          country: r.country,
          gdprCompliant: r.gdprCompliant,
          soc2Compliant: r.soc2Compliant,
          hipaaCompliant: r.hipaaCompliant,
          available: r.available,
        })),
      });
    }

    case 'all-regions': {
      return NextResponse.json({
        regions: Object.values(REGIONS).map((r) => ({
          id: r.id,
          name: r.name,
          location: r.location,
          country: r.country,
          gdprCompliant: r.gdprCompliant,
          soc2Compliant: r.soc2Compliant,
          hipaaCompliant: r.hipaaCompliant,
          available: r.available,
        })),
      });
    }

    case 'tenant-config': {
      if (!tenantId) {
        return NextResponse.json({ error: 'tenantId required' }, { status: 400 });
      }
      const access = await assertTenantAccess(tenantId);
      if ('error' in access && access.error) return access.error;

      const row = await prisma.platformDataResidency.findUnique({
        where: { platformTenantId: tenantId },
      });
      if (!row) {
        return NextResponse.json({ configured: false, region: 'us-east' });
      }
      return NextResponse.json({
        configured: true,
        region: row.primaryRegion,
        residency: {
          region: row.primaryRegion,
          availableRegions: Object.values(REGIONS)
            .filter((r) => r.available)
            .map((r) => ({ id: r.id, label: r.name })),
        },
        config: {
          primaryRegion: row.primaryRegion,
          backupRegion: row.backupRegion,
        },
      });
    }

    default:
      return NextResponse.json({
        message: 'Data Residency API',
        actions: ['regions', 'all-regions', 'tenant-config'],
      });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { action, tenantId } = body;
    if (!tenantId) {
      return NextResponse.json({ error: 'tenantId required' }, { status: 400 });
    }

    const access = await assertTenantAccess(tenantId);
    if ('error' in access && access.error) return access.error;

    if (action === 'configure' || !action) {
      const primaryRegion = (body.primaryRegion || body.region) as string;
      if (!primaryRegion || !REGIONS[primaryRegion as DataRegion]) {
        return NextResponse.json({ error: 'Invalid region' }, { status: 400 });
      }

      const row = await prisma.platformDataResidency.upsert({
        where: { platformTenantId: tenantId },
        create: {
          platformTenantId: tenantId,
          primaryRegion,
          backupRegion: body.backupRegion || null,
          complianceJson: body.complianceRequirements
            ? JSON.stringify(body.complianceRequirements)
            : null,
        },
        update: {
          primaryRegion,
          backupRegion: body.backupRegion || null,
          complianceJson: body.complianceRequirements
            ? JSON.stringify(body.complianceRequirements)
            : undefined,
        },
      });

      // Also update in-memory manager for any legacy callers
      try {
        await residencyManager.configureTenant({
          tenantId,
          primaryRegion: primaryRegion as DataRegion,
          backupRegion: body.backupRegion as DataRegion | undefined,
        });
      } catch {
        /* optional */
      }

      return NextResponse.json({
        success: true,
        config: {
          primaryRegion: row.primaryRegion,
          backupRegion: row.backupRegion,
        },
      });
    }

    return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
  } catch (error) {
    console.error('Data residency error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Data residency operation failed' },
      { status: 500 },
    );
  }
}
