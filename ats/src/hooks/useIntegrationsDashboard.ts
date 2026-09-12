'use client';

import { useState, useEffect, useCallback, useRef } from 'react';

/* ------------------------------------------------------------------ */
/*  useIntegrationsDashboard                                           */
/*  Central hook for the enterprise integrations dashboard.             */
/*  Fetches, caches, auto-refreshes, and provides mutation methods.     */
/* ------------------------------------------------------------------ */

export interface IntegrationItem {
  id: string;
  provider: string;
  name: string;
  description: string;
  category: 'hr' | 'jobboards' | 'productivity' | 'communication' | 'developer';
  features: string[];
  setupTime: string;
  popular?: boolean;
  premium?: boolean;
  status: 'connected' | 'disconnected' | 'error' | 'pending' | 'syncing';
  isBuiltin: boolean;
  health: 'healthy' | 'degraded' | 'down' | 'unknown';
  lastSyncAt: string | null;
  lastError: string | null;
  eventsToday: number;
  dataFlowIn: number;
  dataFlowOut: number;
  connectedAt: string | null;
  connectedBy: string | null;
  tokenExpiresAt: string | null;
  uptime: number;
}

export interface DashboardStats {
  totalIntegrations: number;
  connected: number;
  errors: number;
  pending: number;
  byCategory: Record<string, number>;
  lastSyncAt: string | null;
  totalEventsToday: number;
  totalDataFlowIn: number;
  totalDataFlowOut: number;
}

export interface ActivityEntry {
  id: string;
  integration: string;
  integrationId: string;
  event: string;
  status: 'success' | 'failed' | 'warning';
  details: string;
  timestamp: string;
}

export interface WebhookStats {
  totalEndpoints: number;
  activeEndpoints: number;
  deliveriesLast24h: number;
  failureRate: number;
}

export interface HealthCheckResult {
  provider: string;
  overall: 'healthy' | 'degraded' | 'down' | 'unknown';
  steps: {
    step: string;
    status: 'success' | 'failed' | 'skipped';
    message: string;
    durationMs: number;
  }[];
  durationMs: number;
  checkedAt: string;
}

interface DashboardData {
  stats: DashboardStats;
  integrations: IntegrationItem[];
  recentActivity: ActivityEntry[];
  webhookStats: WebhookStats;
}

const CACHE_KEY = 'ats-integrations-dashboard';
const CACHE_TTL = 120_000; // 2 min

function loadCache(): DashboardData | null {
  try {
    const raw = sessionStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (Date.now() - parsed._cachedAt > CACHE_TTL) return null;
    return parsed.data;
  } catch {
    return null;
  }
}

function saveCache(data: DashboardData) {
  try {
    sessionStorage.setItem(CACHE_KEY, JSON.stringify({ data, _cachedAt: Date.now() }));
  } catch { /* ignore */ }
}

export function useIntegrationsDashboard(autoRefreshMs = 30_000) {
  const [data, setData] = useState<DashboardData | null>(() => loadCache());
  const [loading, setLoading] = useState(!data);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const mountedRef = useRef(true);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const fetchDashboard = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    else setRefreshing(true);
    setError(null);

    try {
      const res = await fetch('/api/integrations/dashboard', {
        credentials: 'include',
        cache: 'no-store',
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json: DashboardData = await res.json();

      if (mountedRef.current) {
        setData(json);
        saveCache(json);
      }
    } catch (e) {
      if (mountedRef.current) {
        setError(e instanceof Error ? e.message : 'Failed to load integrations data');
      }
    } finally {
      if (mountedRef.current) {
        setLoading(false);
        setRefreshing(false);
      }
    }
  }, []);

  // Initial fetch
  useEffect(() => {
    mountedRef.current = true;
    fetchDashboard(!data); // silent if we have cached data
    return () => { mountedRef.current = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Auto-refresh
  useEffect(() => {
    if (autoRefreshMs <= 0) return;
    intervalRef.current = setInterval(() => {
      if (mountedRef.current) fetchDashboard(true);
    }, autoRefreshMs);
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [autoRefreshMs, fetchDashboard]);

  // Refresh on window focus
  useEffect(() => {
    const onFocus = () => {
      if (mountedRef.current) fetchDashboard(true);
    };
    window.addEventListener('focus', onFocus);
    return () => window.removeEventListener('focus', onFocus);
  }, [fetchDashboard]);

  const refreshAll = useCallback(() => fetchDashboard(true), [fetchDashboard]);

  const testConnection = useCallback(async (providerId: string): Promise<HealthCheckResult> => {
    const res = await fetch('/api/integrations/health', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ provider: providerId }),
    });
    if (!res.ok) throw new Error(`Health check failed: HTTP ${res.status}`);
    return res.json();
  }, []);

  const disconnectIntegration = useCallback(async (integrationId: string) => {
    const providerMap: Record<string, string> = {
      'google-calendar': 'google_calendar',
      checkr: 'checkr',
      docusign: 'docusign',
      linkedin: 'linkedin',
      indeed: 'indeed',
      naukri: 'naukri',
      slack: 'slack',
      outlook: 'outlook',
      teams: 'teams',
      whatsapp: 'whatsapp',
    };
    const provider = providerMap[integrationId] || integrationId.replace(/-/g, '_');

    const res = await fetch(`/api/integrations/oauth/${provider}/disconnect`, {
      method: 'POST',
      credentials: 'include',
    });
    if (!res.ok) throw new Error('Disconnect failed');

    // Optimistic update
    setData((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        integrations: prev.integrations.map((i) =>
          i.id === integrationId
            ? { ...i, status: 'disconnected' as const, health: 'unknown' as const, lastSyncAt: null, eventsToday: 0, dataFlowIn: 0, dataFlowOut: 0, connectedAt: null, connectedBy: null, uptime: 0 }
            : i,
        ),
        stats: {
          ...prev.stats,
          connected: prev.stats.connected - 1,
        },
      };
    });

    // Persist to localStorage for the legacy code path
    try {
      const saved = localStorage.getItem('ats-integrations');
      if (saved) {
        const ids = JSON.parse(saved) as string[];
        localStorage.setItem('ats-integrations', JSON.stringify(ids.filter((id) => id !== integrationId)));
      }
    } catch { /* ignore */ }
  }, []);

  /** Deep-link for configure/connect actions */
  const getSettingsHref = useCallback((id: string) => {
    const settings = (provider: string) =>
      `/dashboard/settings?tab=integrations&provider=${encodeURIComponent(provider)}`;
    switch (id) {
      case 'docusign': return '/dashboard/esignature';
      case 'checkr': return '/dashboard/background-checks';
      case 'webhooks':
      case 'zapier': return '/dashboard/settings/webhooks';
      case 'api': return '/dashboard/settings?tab=api-keys';
      case 'careers-page': return '/dashboard/company';
      case 'google-calendar': return settings('google_calendar');
      case 'outlook': return settings('outlook');
      case 'slack': return settings('slack');
      case 'teams': return settings('teams');
      case 'whatsapp': return settings('whatsapp');
      case 'linkedin': return settings('linkedin');
      case 'indeed': return settings('indeed');
      case 'naukri': return settings('naukri');
      default: return '/dashboard/settings?tab=integrations';
    }
  }, []);

  return {
    // Data
    stats: data?.stats ?? null,
    integrations: data?.integrations ?? [],
    recentActivity: data?.recentActivity ?? [],
    webhookStats: data?.webhookStats ?? null,
    // State
    loading,
    refreshing,
    error,
    // Actions
    refreshAll,
    testConnection,
    disconnectIntegration,
    getSettingsHref,
  };
}
