/**
 * Integrations API - Plug and Play Integration Management
 */

import { NextRequest, NextResponse } from 'next/server';
import IntegrationManager, { IntegrationCategory } from '@/lib/integrations-framework';

const integrationManager = new IntegrationManager();

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const category = searchParams.get('category') as IntegrationCategory | null;
  const tenantId = searchParams.get('tenantId');

  // Get all available integrations
  const integrations = integrationManager.getIntegrations(category || undefined);

  // If tenant specified, mark which are connected
  let connectedIds: string[] = [];
  if (tenantId) {
    const tenantIntegrations = integrationManager.getTenantIntegrations(tenantId);
    connectedIds = tenantIntegrations.map(ti => ti.integrationId);
  }

  const result = integrations.map(integration => ({
    ...integration,
    connected: connectedIds.includes(integration.id),
    // Remove sensitive OAuth config
    oauth: integration.oauth ? {
      scopes: integration.oauth.scopes,
    } : undefined,
  }));

  return NextResponse.json({ integrations: result });
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { action, tenantId, integrationId } = body;

    if (!tenantId) {
      return NextResponse.json({ error: 'tenantId required' }, { status: 400 });
    }

    switch (action) {
      case 'connect-oauth': {
        const integration = integrationManager.getIntegration(integrationId);
        if (!integration) {
          return NextResponse.json({ error: 'Integration not found' }, { status: 404 });
        }

        const baseUrl = process.env.NEXT_PUBLIC_LANDING_URL || 'http://localhost:3000';
        const redirectUri = `${baseUrl}/api/platform/integrations/callback`;
        
        const oauthUrl = integrationManager.getOAuthUrl(integrationId, tenantId, redirectUri);
        if (!oauthUrl) {
          return NextResponse.json({ error: 'OAuth not supported for this integration' }, { status: 400 });
        }

        return NextResponse.json({ redirectUrl: oauthUrl });
      }

      case 'connect-api-key': {
        const { apiKey, config } = body;
        if (!apiKey) {
          return NextResponse.json({ error: 'apiKey required' }, { status: 400 });
        }

        const tenantIntegration = await integrationManager.connectApiKey({
          integrationId,
          tenantId,
          apiKey,
          config,
        });

        return NextResponse.json({ 
          success: true, 
          integration: {
            id: tenantIntegration.id,
            integrationId: tenantIntegration.integrationId,
            status: tenantIntegration.status,
          }
        });
      }

      case 'disconnect': {
        const success = await integrationManager.disconnect(tenantId, integrationId);
        return NextResponse.json({ success });
      }

      case 'execute': {
        const { actionName, payload } = body;
        const result = await integrationManager.executeAction({
          tenantId,
          integrationId,
          action: actionName,
          payload,
        });
        return NextResponse.json(result);
      }

      case 'get-connected': {
        const connected = integrationManager.getTenantIntegrations(tenantId);
        return NextResponse.json({ 
          integrations: connected.map(ti => ({
            id: ti.id,
            integrationId: ti.integrationId,
            status: ti.status,
            lastSyncAt: ti.lastSyncAt,
            lastSyncStatus: ti.lastSyncStatus,
          }))
        });
      }

      case 'get-events': {
        const events = integrationManager.getEvents(tenantId);
        return NextResponse.json({ events });
      }

      default:
        return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
    }
  } catch (error) {
    console.error('Integration error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Integration operation failed' },
      { status: 500 }
    );
  }
}
