/**
 * POST /api/platform/internal/integrations/sync
 * ATS/HRMS push connection status into the shared PlatformIntegrationConnection store.
 * Auth: x-platform-service-secret
 */
import { NextRequest, NextResponse } from 'next/server';
import { upsertPushedConnection, type SuiteApp } from '@/lib/platform-integration-hub';

function isServiceRequest(request: NextRequest): boolean {
  const secret = process.env.PLATFORM_SERVICE_SECRET;
  if (!secret || secret.length < 16) return false;
  const provided = request.headers.get('x-platform-service-secret') || '';
  if (!provided || provided.length !== secret.length) return false;
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { timingSafeEqual } = require('crypto') as typeof import('crypto');
    return timingSafeEqual(Buffer.from(provided), Buffer.from(secret));
  } catch {
    return provided === secret;
  }
}

export async function POST(request: NextRequest) {
  if (!isServiceRequest(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await request.json();
    const app = String(body.app || '').toUpperCase() as SuiteApp;
    if (app !== 'ATS' && app !== 'HRMS') {
      return NextResponse.json({ error: 'app must be ATS or HRMS' }, { status: 400 });
    }
    const provider = String(body.provider || '').trim();
    if (!provider) {
      return NextResponse.json({ error: 'provider required' }, { status: 400 });
    }

    const result = await upsertPushedConnection({
      app,
      atsOrgId: body.orgId || body.atsOrgId || null,
      hrmsCompanyId: body.companyId || body.hrmsCompanyId || null,
      provider,
      enabled: body.enabled !== false,
      hasToken: !!body.hasToken,
      externalId: body.externalId ?? null,
      status: body.status,
      error: body.error ?? null,
    });

    if (!result.ok) {
      return NextResponse.json({ error: result.error || 'Sync failed' }, { status: 404 });
    }
    return NextResponse.json({ success: true });
  } catch (e) {
    console.error('[internal/integrations/sync]', e);
    return NextResponse.json(
      { error: e instanceof Error ? e.message : 'Sync failed' },
      { status: 500 },
    );
  }
}
