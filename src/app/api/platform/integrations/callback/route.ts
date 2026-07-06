/**
 * OAuth Callback Handler for Integrations
 * Handles redirects from LinkedIn, Google, Slack, etc.
 */

import { NextRequest, NextResponse } from 'next/server';
import IntegrationManager from '@/lib/integrations-framework';

const integrationManager = new IntegrationManager();

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const code = searchParams.get('code');
  const state = searchParams.get('state');
  const error = searchParams.get('error');
  const errorDescription = searchParams.get('error_description');

  const baseUrl = process.env.NEXT_PUBLIC_LANDING_URL || 'http://localhost:3000';

  // Handle OAuth errors
  if (error) {
    console.error('OAuth error:', error, errorDescription);
    return NextResponse.redirect(
      `${baseUrl}/portal/integrations?error=${encodeURIComponent(error)}&message=${encodeURIComponent(errorDescription || 'OAuth failed')}`
    );
  }

  if (!code || !state) {
    return NextResponse.redirect(
      `${baseUrl}/portal/integrations?error=missing_params&message=Missing authorization code or state`
    );
  }

  try {
    // Decode state to get integration and tenant info
    const stateData = JSON.parse(Buffer.from(state, 'base64').toString());
    const { integrationId, tenantId } = stateData;

    if (!integrationId || !tenantId) {
      throw new Error('Invalid state data');
    }

    // Complete the OAuth flow
    const redirectUri = `${baseUrl}/api/platform/integrations/callback`;
    const tenantIntegration = await integrationManager.completeOAuth({
      integrationId,
      tenantId,
      code,
      redirectUri,
    });

    // Redirect back to integrations page with success
    return NextResponse.redirect(
      `${baseUrl}/portal/integrations?success=true&integration=${integrationId}`
    );
  } catch (error) {
    console.error('OAuth callback error:', error);
    return NextResponse.redirect(
      `${baseUrl}/portal/integrations?error=callback_failed&message=${encodeURIComponent(
        error instanceof Error ? error.message : 'Failed to complete OAuth'
      )}`
    );
  }
}
