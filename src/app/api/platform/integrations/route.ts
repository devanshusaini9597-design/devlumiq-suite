/**
 * Platform integrations hub API.
 * GET — catalog + live ATS/HRMS connection status (no secrets).
 * POST — sync/refresh only (connect happens inside ATS/HRMS).
 */
import { NextRequest, NextResponse } from 'next/server';
import { getPlatformSession } from '@/lib/platform-auth';
import {
  getHubIntegrations,
  syncTenantIntegrationsFromApps,
} from '@/lib/platform-integration-hub';

export async function GET(request: NextRequest) {
  const user = await getPlatformSession();
  const { searchParams } = new URL(request.url);
  const tenantId =
    searchParams.get('tenantId') || user?.platformTenantId || null;

  // Prefer session tenant; ignore mismatched tenantId from client unless super-admin
  const effectiveTenantId =
    user?.role === 'SUPER_ADMIN'
      ? tenantId
      : user?.platformTenantId || null;

  try {
    const hub = await getHubIntegrations(effectiveTenantId);
    return NextResponse.json({
      integrations: hub.integrations.map((i) => ({
        id: i.id,
        name: i.name,
        description: i.description,
        category: i.category,
        website: i.website,
        authType: i.authType,
        status: i.status,
        connected: i.connected,
        providerKey: i.providerKey,
        apps: i.apps,
        connections: i.connections,
        primaryConfigureUrl: i.primaryConfigureUrl,
        capabilities: i.capabilities,
      })),
      connectedCount: hub.connectedCount,
      liveSynced: hub.liveSynced,
      mode: 'live-hub',
    });
  } catch (e) {
    console.error('[platform/integrations GET]', e);
    return NextResponse.json(
      { error: e instanceof Error ? e.message : 'Failed to load integrations' },
      { status: 500 },
    );
  }
}

export async function POST(request: NextRequest) {
  const user = await getPlatformSession();
  if (!user?.platformTenantId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await request.json().catch(() => ({}));
    const action = body.action || 'refresh';

    if (action === 'refresh' || action === 'sync') {
      const synced = await syncTenantIntegrationsFromApps(user.platformTenantId);
      const hub = await getHubIntegrations(user.platformTenantId);
      return NextResponse.json({
        success: true,
        liveCount: synced.live.length,
        connectedCount: hub.connectedCount,
      });
    }

    // Connect/disconnect is intentionally not done on the landing portal —
    // credentials must be stored in the product app that uses them.
    return NextResponse.json(
      {
        error:
          'Connect integrations from ATS or HRMS. Use refresh to sync status here.',
        configureHint: true,
      },
      { status: 400 },
    );
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : 'Sync failed' },
      { status: 500 },
    );
  }
}
