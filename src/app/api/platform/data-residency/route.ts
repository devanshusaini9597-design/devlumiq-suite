/**
 * Data Residency API - Multi-Region Configuration
 */

import { NextRequest, NextResponse } from 'next/server';
import DataResidencyManager, { REGIONS, DataRegion } from '@/lib/data-residency';

const residencyManager = new DataResidencyManager();

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const action = searchParams.get('action');
  const tenantId = searchParams.get('tenantId');

  switch (action) {
    case 'regions': {
      const gdprRequired = searchParams.get('gdpr') === 'true';
      const hipaaRequired = searchParams.get('hipaa') === 'true';
      const soc2Required = searchParams.get('soc2') === 'true';

      const regions = residencyManager.getAvailableRegions({
        gdprRequired,
        hipaaRequired,
        soc2Required,
      });

      return NextResponse.json({
        regions: regions.map(r => ({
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
        regions: Object.values(REGIONS).map(r => ({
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

    case 'recommend': {
      const country = searchParams.get('country');
      if (!country) {
        return NextResponse.json({ error: 'country required' }, { status: 400 });
      }

      const recommended = residencyManager.getRecommendedRegion(country);
      const region = REGIONS[recommended];

      return NextResponse.json({
        recommendedRegion: {
          id: region.id,
          name: region.name,
          location: region.location,
          gdprCompliant: region.gdprCompliant,
        },
      });
    }

    case 'tenant-config': {
      if (!tenantId) {
        return NextResponse.json({ error: 'tenantId required' }, { status: 400 });
      }

      const config = residencyManager.getTenantConfig(tenantId);
      if (!config) {
        return NextResponse.json({ configured: false });
      }

      return NextResponse.json({
        configured: true,
        config: {
          primaryRegion: config.primaryRegion,
          backupRegion: config.backupRegion,
          dataTypes: config.dataTypes,
          retentionPolicy: config.retentionPolicy,
          encryptionConfig: {
            atRest: config.encryptionConfig.atRest,
            inTransit: config.encryptionConfig.inTransit,
            keyManagement: config.encryptionConfig.keyManagement,
          },
          complianceFlags: config.complianceFlags,
        },
      });
    }

    case 'compliance-report': {
      if (!tenantId) {
        return NextResponse.json({ error: 'tenantId required' }, { status: 400 });
      }

      const report = residencyManager.getDataLocationReport(tenantId);
      if (!report) {
        return NextResponse.json({ error: 'Tenant not configured' }, { status: 404 });
      }

      return NextResponse.json(report);
    }

    default:
      return NextResponse.json({
        message: 'Data Residency API',
        actions: ['regions', 'all-regions', 'recommend', 'tenant-config', 'compliance-report'],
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

    switch (action) {
      case 'configure': {
        const { 
          primaryRegion, 
          backupRegion, 
          complianceRequirements, 
          retentionDays,
          encryption,
          customerKeyId,
        } = body;

        if (!primaryRegion) {
          return NextResponse.json({ error: 'primaryRegion required' }, { status: 400 });
        }

        // Validate region
        if (!REGIONS[primaryRegion as DataRegion]) {
          return NextResponse.json({ error: 'Invalid region' }, { status: 400 });
        }

        const config = await residencyManager.configureTenant({
          tenantId,
          primaryRegion: primaryRegion as DataRegion,
          backupRegion: backupRegion as DataRegion | undefined,
          complianceRequirements,
          retentionDays,
          encryption,
          customerKeyId,
        });

        return NextResponse.json({
          success: true,
          config: {
            primaryRegion: config.primaryRegion,
            backupRegion: config.backupRegion,
            complianceFlags: config.complianceFlags,
          },
        });
      }

      case 'check-transfer': {
        const { sourceRegion, targetRegion, dataType } = body;
        
        if (!sourceRegion || !targetRegion || !dataType) {
          return NextResponse.json(
            { error: 'sourceRegion, targetRegion, and dataType required' },
            { status: 400 }
          );
        }

        const allowed = residencyManager.isTransferAllowed(
          sourceRegion as DataRegion,
          targetRegion as DataRegion,
          dataType
        );

        return NextResponse.json({
          allowed,
          reason: allowed 
            ? 'Transfer permitted' 
            : 'Transfer may violate data residency requirements (e.g., GDPR)',
        });
      }

      case 'get-database-url': {
        const url = residencyManager.getDatabaseUrl(tenantId);
        // Don't return the actual URL, just confirm it's configured
        return NextResponse.json({
          configured: !!url,
          region: residencyManager.getTenantConfig(tenantId)?.primaryRegion || 'default',
        });
      }

      case 'get-storage-config': {
        const storage = residencyManager.getStorageConfig(tenantId);
        return NextResponse.json({
          region: storage.region,
          provider: storage.provider,
          bucket: storage.bucket,
        });
      }

      default:
        return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
    }
  } catch (error) {
    console.error('Data residency error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Data residency operation failed' },
      { status: 500 }
    );
  }
}
