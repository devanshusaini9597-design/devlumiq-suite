/**
 * Enterprise SSO API
 * Manages SAML/OIDC federation for tenants
 */

import { NextRequest, NextResponse } from 'next/server';
import EnterpriseSSOManager, { SSOConfig, SSOProvider, OIDC_PROVIDER_TEMPLATES } from '@/lib/enterprise-sso';

const ssoManager = new EnterpriseSSOManager(process.env.NEXT_PUBLIC_LANDING_URL || 'http://localhost:3000');

// In-memory store for demo (use database in production)
const ssoConfigs: Map<string, SSOConfig> = new Map();

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const tenantId = searchParams.get('tenantId');
  
  if (!tenantId) {
    return NextResponse.json({ error: 'tenantId required' }, { status: 400 });
  }

  const config = ssoConfigs.get(tenantId);
  if (!config) {
    return NextResponse.json({ configured: false });
  }

  // Don't return sensitive data
  return NextResponse.json({
    configured: true,
    provider: config.provider,
    enabled: config.enabled,
    autoProvision: config.autoProvision,
  });
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { action } = body;

    switch (action) {
      case 'configure': {
        const { tenantId, provider, saml, oidc, attributeMapping, autoProvision } = body;
        
        if (!tenantId || !provider) {
          return NextResponse.json({ error: 'tenantId and provider required' }, { status: 400 });
        }

        // Apply OIDC template if using a known provider
        let oidcConfig = oidc;
        if (['google', 'microsoft', 'okta'].includes(provider) && !oidc) {
          oidcConfig = { ...OIDC_PROVIDER_TEMPLATES[provider], ...oidc };
        }

        const config: SSOConfig = {
          id: crypto.randomUUID(),
          tenantId,
          provider: provider as SSOProvider,
          enabled: false, // Disabled until tested
          saml,
          oidc: oidcConfig,
          attributeMapping: attributeMapping || {
            email: 'email',
            firstName: 'given_name',
            lastName: 'family_name',
          },
          autoProvision: autoProvision ?? true,
          defaultRole: 'member',
          createdAt: new Date(),
          updatedAt: new Date(),
        };

        ssoConfigs.set(tenantId, config);

        return NextResponse.json({ 
          success: true, 
          configId: config.id,
          setupInstructions: ssoManager.generateSSOSetupInstructions(provider as SSOProvider, tenantId),
        });
      }

      case 'initiate': {
        const { tenantId } = body;
        const config = ssoConfigs.get(tenantId);
        
        if (!config || !config.enabled) {
          return NextResponse.json({ error: 'SSO not configured or disabled' }, { status: 400 });
        }

        const baseUrl = process.env.NEXT_PUBLIC_LANDING_URL || 'http://localhost:3000';
        const callbackUrl = `${baseUrl}/api/platform/sso/callback`;
        
        const { redirectUrl, state } = await ssoManager.initiateSSOLogin(config, callbackUrl);
        
        return NextResponse.json({ redirectUrl, state });
      }

      case 'enable': {
        const { tenantId } = body;
        const config = ssoConfigs.get(tenantId);
        
        if (!config) {
          return NextResponse.json({ error: 'SSO not configured' }, { status: 400 });
        }

        config.enabled = true;
        config.updatedAt = new Date();
        
        return NextResponse.json({ success: true });
      }

      case 'disable': {
        const { tenantId } = body;
        const config = ssoConfigs.get(tenantId);
        
        if (!config) {
          return NextResponse.json({ error: 'SSO not configured' }, { status: 400 });
        }

        config.enabled = false;
        config.updatedAt = new Date();
        
        return NextResponse.json({ success: true });
      }

      case 'test': {
        const { tenantId } = body;
        const config = ssoConfigs.get(tenantId);
        
        if (!config) {
          return NextResponse.json({ error: 'SSO not configured' }, { status: 400 });
        }

        // Return test login URL
        const baseUrl = process.env.NEXT_PUBLIC_LANDING_URL || 'http://localhost:3000';
        const callbackUrl = `${baseUrl}/api/platform/sso/callback?test=true`;
        
        const { redirectUrl, state } = await ssoManager.initiateSSOLogin(config, callbackUrl);
        
        return NextResponse.json({ testUrl: redirectUrl, state });
      }

      default:
        return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
    }
  } catch (error) {
    console.error('SSO error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'SSO operation failed' },
      { status: 500 }
    );
  }
}
