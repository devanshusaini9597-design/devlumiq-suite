/**
 * GET /api/platform/scim/status?tenantId=
 * SCIM provisioning status across ATS/HRMS for a platform tenant (no secrets).
 */
import { NextRequest } from 'next/server';
import { getPlatformSession } from '@/lib/platform-auth';
import { prisma } from '@/lib/blog-db';
import { jsonWithRequestId } from '@/lib/request-id';
import { callAppInternal } from '@/lib/platform-app-client';

type SuiteApp = 'ATS' | 'HRMS';

type ScimAppStatus = {
  app: SuiteApp;
  status: string;
  enabled: boolean;
  hasToken: boolean;
  lastSyncedAt: string | null;
  configureHint: string;
};

type Overall = 'active' | 'inactive' | 'partial' | 'unknown';

function computeOverall(apps: ScimAppStatus[]): Overall {
  if (!apps.length) return 'unknown';
  const active = apps.filter((a) => a.enabled || a.hasToken || a.status === 'connected');
  if (active.length === 0) return 'inactive';
  if (active.length === apps.length) return 'active';
  return 'partial';
}

export async function GET(request: NextRequest) {
  const user = await getPlatformSession();
  if (!user) {
    return jsonWithRequestId(request, { error: 'Unauthorized' }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const tenantId = searchParams.get('tenantId') || user.platformTenantId;
  if (!tenantId) {
    return jsonWithRequestId(request, { error: 'tenantId required' }, { status: 400 });
  }

  if (user.role !== 'SUPER_ADMIN' && user.platformTenantId !== tenantId) {
    return jsonWithRequestId(request, { error: 'Forbidden' }, { status: 403 });
  }

  const tenant = await prisma.platformTenant.findUnique({ where: { id: tenantId } });
  if (!tenant) {
    return jsonWithRequestId(request, { error: 'Tenant not found' }, { status: 404 });
  }

  const registryRows = await prisma.platformIntegrationConnection.findMany({
    where: { platformTenantId: tenantId, provider: 'scim' },
  });

  const byApp = new Map<string, (typeof registryRows)[number]>();
  for (const row of registryRows) {
    byApp.set(row.app.toUpperCase(), row);
  }

  // Best-effort live pull from product apps (same internal integrations endpoint as hub sync)
  const liveByApp = new Map<
    SuiteApp,
    { enabled: boolean; hasToken: boolean; updatedAt: string | null; status: string }
  >();

  await Promise.all([
    (async () => {
      if (!tenant.atsOrgId) return;
      try {
        const res = await callAppInternal<{
          integrations?: Array<{
            provider: string;
            enabled: boolean;
            hasToken: boolean;
            updatedAt?: string;
          }>;
        }>('ATS', `/api/platform/internal/integrations?orgId=${encodeURIComponent(tenant.atsOrgId)}`);
        const scim = res.ok
          ? res.data?.integrations?.find((i) => i.provider?.toLowerCase() === 'scim')
          : null;
        if (scim) {
          liveByApp.set('ATS', {
            enabled: !!scim.enabled,
            hasToken: !!scim.hasToken,
            updatedAt: scim.updatedAt || null,
            status: scim.enabled || scim.hasToken ? 'connected' : 'disconnected',
          });
        }
      } catch {
        /* registry-only fallback */
      }
    })(),
    (async () => {
      if (!tenant.hrmsCompanyId) return;
      try {
        const res = await callAppInternal<{
          integrations?: Array<{
            provider: string;
            enabled: boolean;
            hasToken: boolean;
            updatedAt?: string;
          }>;
        }>(
          'HRMS',
          `/api/platform/internal/integrations?companyId=${encodeURIComponent(tenant.hrmsCompanyId)}`,
        );
        const scim = res.ok
          ? res.data?.integrations?.find((i) => i.provider?.toLowerCase() === 'scim')
          : null;
        if (scim) {
          liveByApp.set('HRMS', {
            enabled: !!scim.enabled,
            hasToken: !!scim.hasToken,
            updatedAt: scim.updatedAt || null,
            status: scim.enabled || scim.hasToken ? 'connected' : 'disconnected',
          });
        }
      } catch {
        /* registry-only fallback */
      }
    })(),
  ]);

  const appsToReport: SuiteApp[] = ['ATS', 'HRMS'];
  const apps: ScimAppStatus[] = appsToReport.map((app) => {
    const live = liveByApp.get(app);
    const reg = byApp.get(app);
    const enabled = live?.enabled ?? reg?.enabled ?? false;
    const hasToken = live?.hasToken ?? reg?.hasToken ?? false;
    const status =
      live?.status ||
      reg?.status ||
      (enabled || hasToken ? 'connected' : 'disconnected');
    const lastSyncedAt =
      live?.updatedAt ||
      (reg?.lastSyncedAt ? reg.lastSyncedAt.toISOString() : null) ||
      (reg?.updatedAt ? reg.updatedAt.toISOString() : null);

    return {
      app,
      status,
      enabled,
      hasToken,
      lastSyncedAt,
      configureHint: `Configure in ${app} integrations`,
    };
  });

  const overall = computeOverall(apps);

  return jsonWithRequestId(request, {
    tenantId,
    apps,
    overall,
  });
}
