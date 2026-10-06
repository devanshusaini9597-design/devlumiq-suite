/**
 * Suite integration hub — catalog + live status from ATS/HRMS + durable mirror.
 * Secrets never leave the product apps; portal only shows connection state.
 */
import { INTEGRATIONS } from '@/lib/integrations-framework';
import type { IntegrationConfig } from '@/lib/integrations-framework';
import { prisma } from '@/lib/blog-db';
import { callAppInternal } from '@/lib/platform-app-client';
import { getAtsInternalUrl, getHrmsInternalUrl } from '@/lib/platform-urls';

export type SuiteApp = 'ATS' | 'HRMS';

/** Map catalog ids → product-app provider keys */
const PROVIDER_ALIASES: Record<string, string> = {
  outlook_calendar: 'outlook',
  google_calendar: 'google_calendar',
};

/** Which apps own / can configure each catalog provider */
export const PROVIDER_APPS: Record<string, SuiteApp[]> = {
  linkedin: ['ATS'],
  indeed: ['ATS'],
  glassdoor: ['ATS'],
  monster: ['ATS'],
  ziprecruiter: ['ATS'],
  google_calendar: ['ATS'],
  outlook_calendar: ['ATS'],
  outlook: ['ATS'],
  slack: ['ATS', 'HRMS'],
  teams: ['ATS', 'HRMS'],
  whatsapp: ['ATS', 'HRMS'],
  checkr: ['ATS'],
  sterling: ['ATS'],
  codility: ['ATS'],
  hackerrank: ['ATS'],
  docusign: ['ATS'],
  gusto: ['HRMS'],
  quickbooks: ['HRMS', 'ATS'],
  xero: ['HRMS', 'ATS'],
  google_drive: ['ATS'],
  dropbox: ['ATS'],
  zapier: ['ATS', 'HRMS'],
};

export function canonicalizeProvider(id: string): string {
  return PROVIDER_ALIASES[id] || id;
}

export function configureUrlFor(app: SuiteApp, provider: string): string {
  const base = app === 'ATS' ? getAtsInternalUrl() : getHrmsInternalUrl();
  if (app === 'ATS') {
    return `${base}/dashboard/settings?tab=integrations&provider=${encodeURIComponent(provider)}&from=portal`;
  }
  return `${base}/hrms/settings/integrations?provider=${encodeURIComponent(provider)}&from=portal`;
}

export interface LiveConnection {
  provider: string;
  app: SuiteApp;
  enabled: boolean;
  hasToken: boolean;
  externalId?: string | null;
  updatedAt?: string | null;
}

export interface HubIntegration extends IntegrationConfig {
  /** Canonical provider key used in ATS/HRMS */
  providerKey: string;
  apps: SuiteApp[];
  connected: boolean;
  connections: Array<{
    app: SuiteApp;
    status: 'connected' | 'disconnected' | 'error';
    enabled: boolean;
    hasToken: boolean;
    updatedAt: string | null;
    configureUrl: string;
  }>;
  primaryConfigureUrl: string | null;
}

interface AppIntegrationRow {
  provider: string;
  enabled: boolean;
  hasToken: boolean;
  externalId?: string | null;
  updatedAt?: string;
}

async function fetchAppConnections(
  app: SuiteApp,
  remoteId: string,
): Promise<LiveConnection[]> {
  const path =
    app === 'ATS'
      ? `/api/platform/internal/integrations?orgId=${encodeURIComponent(remoteId)}`
      : `/api/platform/internal/integrations?companyId=${encodeURIComponent(remoteId)}`;
  const res = await callAppInternal<{ integrations?: AppIntegrationRow[] }>(app, path);
  if (!res.ok || !res.data?.integrations) return [];
  return res.data.integrations.map((row) => ({
    provider: canonicalizeProvider(row.provider),
    app,
    enabled: !!row.enabled,
    hasToken: !!row.hasToken,
    externalId: row.externalId ?? null,
    updatedAt: row.updatedAt ? new Date(row.updatedAt).toISOString() : null,
  }));
}

/** Persist live rows into PlatformIntegrationConnection (status mirror, no secrets). */
export async function mirrorConnections(
  platformTenantId: string,
  live: LiveConnection[],
): Promise<void> {
  const now = new Date();
  await Promise.all(
    live.map((row) =>
      prisma.platformIntegrationConnection.upsert({
        where: {
          platformTenantId_provider_app: {
            platformTenantId,
            provider: row.provider,
            app: row.app,
          },
        },
        create: {
          platformTenantId,
          provider: row.provider,
          app: row.app,
          status: row.enabled || row.hasToken ? 'connected' : 'disconnected',
          enabled: row.enabled,
          hasToken: row.hasToken,
          externalId: row.externalId || null,
          lastSyncedAt: now,
        },
        update: {
          status: row.enabled || row.hasToken ? 'connected' : 'disconnected',
          enabled: row.enabled,
          hasToken: row.hasToken,
          externalId: row.externalId || null,
          lastSyncedAt: now,
          lastError: null,
        },
      }),
    ),
  );
}

export async function syncTenantIntegrationsFromApps(platformTenantId: string): Promise<{
  live: LiveConnection[];
  atsError?: string;
  hrmsError?: string;
}> {
  const tenant = await prisma.platformTenant.findUnique({ where: { id: platformTenantId } });
  if (!tenant) return { live: [] };

  const [atsLive, hrmsLive] = await Promise.all([
    tenant.atsOrgId ? fetchAppConnections('ATS', tenant.atsOrgId) : Promise.resolve([]),
    tenant.hrmsCompanyId
      ? fetchAppConnections('HRMS', tenant.hrmsCompanyId)
      : Promise.resolve([]),
  ]);

  const live = [...atsLive, ...hrmsLive];
  if (live.length > 0) {
    await mirrorConnections(platformTenantId, live).catch(() => undefined);
  }
  return { live };
}

export async function getHubIntegrations(platformTenantId: string | null): Promise<{
  integrations: HubIntegration[];
  connectedCount: number;
  liveSynced: boolean;
}> {
  let live: LiveConnection[] = [];
  let liveSynced = false;

  if (platformTenantId) {
    try {
      const synced = await syncTenantIntegrationsFromApps(platformTenantId);
      live = synced.live;
      liveSynced = true;
    } catch {
      // Fall back to DB mirror
      const rows = await prisma.platformIntegrationConnection.findMany({
        where: { platformTenantId },
      });
      live = rows.map((r) => ({
        provider: r.provider,
        app: r.app as SuiteApp,
        enabled: r.enabled,
        hasToken: r.hasToken,
        externalId: r.externalId,
        updatedAt: r.updatedAt.toISOString(),
      }));
    }
  }

  const byKey = new Map<string, LiveConnection[]>();
  for (const row of live) {
    const list = byKey.get(row.provider) || [];
    list.push(row);
    byKey.set(row.provider, list);
  }

  const integrations: HubIntegration[] = INTEGRATIONS.map((item) => {
    const providerKey = canonicalizeProvider(item.id);
    const apps = PROVIDER_APPS[item.id] || PROVIDER_APPS[providerKey] || (['ATS'] as SuiteApp[]);
    const liveRows = byKey.get(providerKey) || [];

    const connections = apps.map((app) => {
      const match = liveRows.find((r) => r.app === app);
      const connected = !!(match && (match.enabled || match.hasToken));
      return {
        app,
        status: (connected ? 'connected' : 'disconnected') as 'connected' | 'disconnected',
        enabled: match?.enabled ?? false,
        hasToken: match?.hasToken ?? false,
        updatedAt: match?.updatedAt ?? null,
        configureUrl: configureUrlFor(app, providerKey),
      };
    });

    const connected = connections.some((c) => c.status === 'connected');
    const primary =
      connections.find((c) => c.status === 'disconnected') || connections[0] || null;

    return {
      ...item,
      providerKey,
      apps,
      connected,
      connections,
      primaryConfigureUrl:
        item.status === 'coming_soon' ? null : primary?.configureUrl ?? null,
      status: item.status === 'coming_soon' ? 'coming_soon' : connected ? 'connected' : 'available',
    };
  });

  return {
    integrations,
    connectedCount: integrations.filter((i) => i.connected).length,
    liveSynced,
  };
}

/** Upsert one connection pushed from ATS/HRMS after local connect/disconnect. */
export async function upsertPushedConnection(opts: {
  atsOrgId?: string | null;
  hrmsCompanyId?: string | null;
  app: SuiteApp;
  provider: string;
  enabled: boolean;
  hasToken: boolean;
  externalId?: string | null;
  status?: string;
  error?: string | null;
}): Promise<{ ok: boolean; error?: string }> {
  const tenant = await prisma.platformTenant.findFirst({
    where: opts.app === 'ATS'
      ? { atsOrgId: opts.atsOrgId || undefined }
      : { hrmsCompanyId: opts.hrmsCompanyId || undefined },
  });
  if (!tenant) return { ok: false, error: 'Platform tenant not found for this org' };

  const provider = canonicalizeProvider(opts.provider);
  const connected = opts.enabled || opts.hasToken;
  await prisma.platformIntegrationConnection.upsert({
    where: {
      platformTenantId_provider_app: {
        platformTenantId: tenant.id,
        provider,
        app: opts.app,
      },
    },
    create: {
      platformTenantId: tenant.id,
      provider,
      app: opts.app,
      status: opts.status || (connected ? 'connected' : 'disconnected'),
      enabled: opts.enabled,
      hasToken: opts.hasToken,
      externalId: opts.externalId || null,
      lastSyncedAt: new Date(),
      lastError: opts.error || null,
    },
    update: {
      status: opts.status || (connected ? 'connected' : 'disconnected'),
      enabled: opts.enabled,
      hasToken: opts.hasToken,
      externalId: opts.externalId || null,
      lastSyncedAt: new Date(),
      lastError: opts.error || null,
    },
  });
  return { ok: true };
}

export async function recentIntegrationActivity(platformTenantId: string, limit = 8) {
  const rows = await prisma.platformIntegrationConnection.findMany({
    where: { platformTenantId },
    orderBy: { updatedAt: 'desc' },
    take: limit,
  });
  return rows.map((r) => ({
    id: r.id,
    label: `${r.provider.replace(/_/g, ' ')} · ${r.app} · ${r.status}`,
    at: r.updatedAt.toISOString(),
    provider: r.provider,
    app: r.app,
    status: r.status,
  }));
}
