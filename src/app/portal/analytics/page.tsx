'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Activity,
  Briefcase,
  ExternalLink,
  Gauge,
  Puzzle,
  Server,
  ShieldCheck,
  Timer,
  Users,
  Zap,
  AlertTriangle,
  Route,
  Layers,
} from 'lucide-react';
import {
  PortalNoticeModal,
  usePortal,
} from '@/components/portal/PortalShell';
import { EntSkeleton } from '@/components/enterprise/EntKit';
import OpsHRail from '@/components/ops/OpsHRail';
import { formatSeatUsage, prettyPlan, seatEntitlementLabel } from '@/lib/portal-format';
import { usePortalT } from '@/lib/portal-i18n';

interface WorkspaceApp {
  id: string;
  name: string;
  status: string;
  plan: string;
  href: string;
  linked: boolean;
  error: string | null;
}

interface WorkspaceSlice {
  health?: { platform: string; ats: string; hrms: string };
  plan?: { display: string; ats?: string; hrms?: string };
  seats?: { used: number; limit: number | null; unlimited?: boolean };
  metrics?: { openJobs: number; candidates: number; employees: number; users: number };
  integrations?: {
    connectedCount: number;
    total: number;
    liveSynced?: boolean;
    recent?: Array<{ id: string; name: string; connected: boolean; category?: string }>;
  };
  apps?: WorkspaceApp[];
  activity?: Array<{ id: string; label: string; at: string }>;
  members?: Array<{ id: string; name: string; email: string; role: string }>;
}

interface GatewayStats {
  totalRequests?: number;
  successRate?: number;
  avgResponseTime?: number;
  requestsByEndpoint?: Record<string, number>;
  requestsByApp?: Record<string, number>;
  errorsByCode?: Record<string, number>;
  requestsOverTime?: Array<{ timestamp: string | Date; count: number }>;
  hours?: number;
  generatedAt?: string;
}

type WindowHours = 24 | 168;

function healthTone(status: string): 'ok' | 'warn' | 'muted' | 'danger' {
  if (status === 'healthy') return 'ok';
  if (status === 'degraded') return 'warn';
  if (status === 'unlinked') return 'muted';
  return 'danger';
}

function healthLabel(status: string) {
  if (status === 'healthy') return 'Operational';
  if (status === 'degraded') return 'Degraded';
  if (status === 'unlinked') return 'Not linked';
  return status;
}

function badgeClass(tone: 'ok' | 'warn' | 'muted' | 'danger') {
  if (tone === 'ok') return 'ops-badge-ok';
  if (tone === 'warn') return 'ops-badge-warn';
  if (tone === 'danger') return 'ops-badge-danger';
  return 'ops-badge-accent';
}

function appPretty(app: string) {
  if (app === 'ats') return 'ATS';
  if (app === 'hrms') return 'HRMS';
  if (app === 'landing') return 'Platform';
  return app.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

function topEntries(record: Record<string, number> | undefined, limit = 8) {
  if (!record) return [] as Array<{ key: string; count: number }>;
  return Object.entries(record)
    .map(([key, count]) => ({ key, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, limit);
}

export default function PortalAnalyticsPage() {
  const { session, setMeta } = usePortal();
  const pt = usePortalT();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [workspace, setWorkspace] = useState<WorkspaceSlice | null>(null);
  const [stats, setStats] = useState<GatewayStats | null>(null);
  const [hours, setHours] = useState<WindowHours>(24);
  const [wsOk, setWsOk] = useState(true);
  const [statsOk, setStatsOk] = useState(true);
  const [notice, setNotice] = useState<{ title: string; body: string } | null>(null);
  const [syncedAt, setSyncedAt] = useState<Date | null>(null);

  const load = useCallback(async (tenantId: string | null, soft = false, windowHours: WindowHours = hours) => {
    if (soft) setRefreshing(true);
    else setLoading(true);
    try {
      const tid = tenantId ? encodeURIComponent(tenantId) : '';
      const [wsRes, statsRes] = await Promise.all([
        fetch('/api/platform/workspace', { cache: 'no-store' }),
        fetch(
          `/api/platform/gateway?action=stats&hours=${windowHours}${tid ? `&tenantId=${tid}` : ''}`,
          { cache: 'no-store' },
        ),
      ]);
      const wsData = await wsRes.json().catch(() => ({}));
      const statsData = await statsRes.json().catch(() => ({}));

      setWsOk(wsRes.ok);
      setStatsOk(statsRes.ok);
      setWorkspace(wsRes.ok ? wsData.workspace || null : null);
      setStats(statsRes.ok ? statsData : null);
      setSyncedAt(new Date());

      if (!wsRes.ok && !statsRes.ok) {
        setNotice({
          title: pt('analytics.loadErrorTitle'),
          body: wsData.error || statsData.error || pt('analytics.loadErrorBody'),
        });
      }
    } catch {
      setWsOk(false);
      setStatsOk(false);
      setNotice({
        title: pt('analytics.loadErrorTitle'),
        body: pt('analytics.loadErrorBody'),
      });
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [hours, pt]);

  useEffect(() => {
    if (!session) return;
    void load(session.tenantId, false, hours);
    const poll = window.setInterval(() => void load(session.tenantId, true, hours), 30_000);
    return () => window.clearInterval(poll);
  }, [session, load, hours]);

  useEffect(() => {
    const platform = workspace?.health?.platform || 'unknown';
    setMeta({
      title: pt('analytics.title'),
      subtitle: syncedAt
        ? pt('analytics.subtitleUpdated', { time: syncedAt.toLocaleTimeString() })
        : pt('analytics.subtitleLive'),
      refreshing,
      onRefresh: () => session && void load(session.tenantId, true, hours),
      healthLabel: healthLabel(platform),
      healthTone: healthTone(platform),
    });
  }, [setMeta, syncedAt, refreshing, session, load, hours, workspace?.health?.platform, pt]);

  const total = stats?.totalRequests ?? 0;
  const successPct =
    typeof stats?.successRate === 'number'
      ? Math.round(stats.successRate * (stats.successRate <= 1 ? 100 : 1))
      : total === 0
        ? 100
        : 0;
  const avgMs = Math.round(stats?.avgResponseTime ?? 0);
  const errorTotal = Object.values(stats?.errorsByCode || {}).reduce((a, b) => a + b, 0);

  const byApp = useMemo(() => topEntries(stats?.requestsByApp, 6), [stats?.requestsByApp]);
  const byEndpoint = useMemo(() => topEntries(stats?.requestsByEndpoint, 10), [stats?.requestsByEndpoint]);
  const byError = useMemo(() => topEntries(stats?.errorsByCode, 8), [stats?.errorsByCode]);
  const overTime = useMemo(() => {
    const rows = (stats?.requestsOverTime || []).map((r) => ({
      at: new Date(r.timestamp),
      count: r.count,
    }));
    return rows.sort((a, b) => a.at.getTime() - b.at.getTime());
  }, [stats?.requestsOverTime]);
  const maxBucket = Math.max(1, ...overTime.map((r) => r.count));

  const posture = [
    {
      icon: Briefcase,
      value: String(workspace?.metrics?.openJobs ?? 0),
      label: 'Open jobs',
      hint: 'Applicant tracking',
      bar: 'ops-kpi-bar-teal',
    },
    {
      icon: Users,
      value: String(workspace?.metrics?.candidates ?? 0),
      label: 'Candidates',
      hint: 'Pipeline volume',
      bar: 'ops-kpi-bar-sky',
    },
    {
      icon: Activity,
      value: String(workspace?.metrics?.employees ?? 0),
      label: 'Employees',
      hint: 'Human resources',
      bar: 'ops-kpi-bar-indigo',
    },
    {
      icon: Zap,
      value: `${workspace?.integrations?.connectedCount ?? 0} of ${workspace?.integrations?.total ?? 0}`,
      label: 'Integrations',
      hint: workspace?.integrations?.liveSynced ? 'Live sync' : 'Cached status',
      bar: 'ops-kpi-bar-violet',
    },
    {
      icon: Server,
      value: prettyPlan(workspace?.plan?.display || 'FREE'),
      label: 'Workspace plan',
      hint: workspace?.seats
        ? `${formatSeatUsage(workspace.seats.used, workspace.seats.limit)} · ${seatEntitlementLabel(workspace.seats.limit)}`
        : 'Seats unavailable',
      bar: 'ops-kpi-bar-emerald',
    },
    {
      icon: Users,
      value: String(workspace?.metrics?.users ?? workspace?.members?.length ?? 0),
      label: 'Active seats',
      hint: 'Portal users',
      bar: 'ops-kpi-bar-amber',
    },
  ];

  const gatewayCards = [
    {
      icon: Gauge,
      value: String(total),
      label: 'Gateway requests',
      hint: hours === 24 ? 'Last 24 hours' : 'Last 7 days',
      bar: 'ops-kpi-bar-teal',
    },
    {
      icon: ShieldCheck,
      value: `${successPct}%`,
      label: 'Success rate',
      hint: 'Tenant-scoped traffic',
      bar: 'ops-kpi-bar-emerald',
    },
    {
      icon: Timer,
      value: `${avgMs} ms`,
      label: 'Avg response',
      hint: 'Platform gateway',
      bar: 'ops-kpi-bar-sky',
    },
    {
      icon: AlertTriangle,
      value: String(errorTotal),
      label: 'Error events',
      hint: errorTotal ? `${byError.length} distinct codes` : 'No gateway errors',
      bar: 'ops-kpi-bar-amber',
    },
  ];

  return (
    <>
      <PortalNoticeModal
        open={!!notice}
        title={notice?.title || ''}
        body={notice?.body || ''}
        onClose={() => setNotice(null)}
      />

      {loading ? (
        <div className="ops-card p-5">
          <EntSkeleton rows={10} />
        </div>
      ) : (
        <div className="space-y-5">
          <div className="ops-card ops-card-static overflow-hidden" data-tour="portal-analytics-health">
            <div className="ops-dir-toolbar">
              <div className="flex flex-wrap items-center gap-2 min-w-0 flex-1">
                {[
                  { label: 'Platform', status: workspace?.health?.platform || 'unknown' },
                  { label: 'ATS', status: workspace?.health?.ats || 'unknown' },
                  { label: 'HRMS', status: workspace?.health?.hrms || 'unknown' },
                ].map((h) => (
                  <span key={h.label} className={`ops-badge ${badgeClass(healthTone(h.status))}`}>
                    {h.label}: {healthLabel(h.status)}
                  </span>
                ))}
                {!wsOk && <span className="ops-badge ops-badge-warn">Workspace data partial</span>}
                {!statsOk && <span className="ops-badge ops-badge-warn">Gateway stats unavailable</span>}
              </div>
              <div className="ops-seg" role="group" aria-label="Time window">
                <button
                  type="button"
                  className={hours === 24 ? 'is-on' : ''}
                  onClick={() => setHours(24)}
                >
                  24h
                </button>
                <button
                  type="button"
                  className={hours === 168 ? 'is-on' : ''}
                  onClick={() => setHours(168)}
                >
                  7d
                </button>
              </div>
            </div>
          </div>

          <div data-tour="portal-analytics">
            <div className="mb-3">
              <h3 className="text-sm font-semibold" style={{ color: 'var(--ops-fg)' }}>
                Workforce & hiring
              </h3>
              <p className="text-xs mt-1" style={{ color: 'var(--ops-fg-muted)' }}>
                Live metrics from linked Applicant Tracking and Human Resources services.
              </p>
            </div>
            <OpsHRail label="Workforce metric cards">
              {posture.map((s) => (
                <div key={s.label} className={`ops-card ops-posture-item ops-lift ${s.bar}`}>
                  <div className="ops-icon-tile shrink-0">
                    <s.icon className="w-4 h-4" style={{ color: 'var(--ops-accent-strong)' }} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p
                      className="text-base sm:text-lg font-semibold tracking-tight leading-snug"
                      style={{ color: 'var(--ops-fg)', overflowWrap: 'normal', wordBreak: 'normal' }}
                    >
                      {s.value}
                    </p>
                    <p className="text-[12px] font-medium mt-0.5 leading-snug" style={{ color: 'var(--ops-fg)' }}>
                      {s.label}
                    </p>
                    <p className="text-[11px] mt-0.5 leading-snug break-words" style={{ color: 'var(--ops-fg-subtle)' }}>
                      {s.hint}
                    </p>
                  </div>
                </div>
              ))}
            </OpsHRail>
          </div>

          <div data-tour="portal-analytics-apps">
            <div className="mb-3">
              <h3 className="text-sm font-semibold" style={{ color: 'var(--ops-fg)' }}>
                Linked applications
              </h3>
              <p className="text-xs mt-1" style={{ color: 'var(--ops-fg-muted)' }}>
                Connection health for products in this workspace.
              </p>
            </div>
            <div className="grid sm:grid-cols-2 gap-3">
              {(workspace?.apps || []).map((app) => (
                <div key={app.id} className={`ops-card p-5 ops-lift ${app.linked ? 'ops-kpi-bar-teal' : 'ops-kpi-bar-amber'}`}>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0">
                      <div className="ops-icon-tile shrink-0">
                        <Layers className="w-4 h-4" style={{ color: 'var(--ops-accent-strong)' }} />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold" style={{ color: 'var(--ops-fg)' }}>{app.name}</p>
                        <p className="text-xs mt-1" style={{ color: 'var(--ops-fg-muted)' }}>
                          Plan {app.plan}
                        </p>
                        {app.error && (
                          <p className="text-[11px] mt-1" style={{ color: 'var(--ops-danger)' }}>{app.error}</p>
                        )}
                      </div>
                    </div>
                    <span className={`ops-badge ${badgeClass(healthTone(app.status))}`}>
                      {healthLabel(app.status)}
                    </span>
                  </div>
                  <div className="mt-4">
                    <Link href={app.href} className="ops-btn inline-flex items-center gap-1.5 text-xs">
                      Open {app.id.toUpperCase()}
                      <ExternalLink className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              ))}
              {!(workspace?.apps || []).length && (
                <div className="ops-card p-5 sm:col-span-2">
                  <p className="text-sm" style={{ color: 'var(--ops-fg-muted)' }}>
                    No linked applications yet. Finish workspace setup from Overview.
                  </p>
                </div>
              )}
            </div>
          </div>

          <div data-tour="portal-analytics-gateway">
            <div className="mb-3">
              <h3 className="text-sm font-semibold" style={{ color: 'var(--ops-fg)' }}>
                Gateway performance
              </h3>
              <p className="text-xs mt-1" style={{ color: 'var(--ops-fg-muted)' }}>
                API traffic for this organization · {hours === 24 ? 'last 24 hours' : 'last 7 days'}.
              </p>
            </div>
            <OpsHRail className="mb-4" label="Gateway performance cards">
              {gatewayCards.map((s) => (
                <div key={s.label} className={`ops-card ops-posture-item ops-lift ${s.bar}`}>
                  <div className="ops-icon-tile shrink-0">
                    <s.icon className="w-4 h-4" style={{ color: 'var(--ops-accent-strong)' }} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-base sm:text-lg font-semibold tracking-tight leading-snug tabular-nums" style={{ color: 'var(--ops-fg)' }}>
                      {s.value}
                    </p>
                    <p className="text-[12px] font-medium mt-0.5 leading-snug" style={{ color: 'var(--ops-fg)' }}>
                      {s.label}
                    </p>
                    <p className="text-[11px] mt-0.5 leading-snug" style={{ color: 'var(--ops-fg-subtle)' }}>
                      {s.hint}
                    </p>
                  </div>
                </div>
              ))}
            </OpsHRail>

            <div className="ops-card p-5 mb-4">
              <div className="flex items-center gap-2 mb-3">
                <div className="ops-icon-tile shrink-0">
                  <Activity className="w-4 h-4" style={{ color: 'var(--ops-accent-strong)' }} />
                </div>
                <div>
                  <h4 className="text-sm font-semibold" style={{ color: 'var(--ops-fg)' }}>Request volume</h4>
                  <p className="text-[11px]" style={{ color: 'var(--ops-fg-subtle)' }}>Hourly buckets in the selected window</p>
                </div>
              </div>
              {overTime.length === 0 ? (
                <p className="text-sm leading-relaxed" style={{ color: 'var(--ops-fg-muted)' }}>
                  No gateway traffic recorded in this window yet. Volume appears as API requests flow through the platform gateway for this tenant.
                </p>
              ) : (
                <div className="flex items-end gap-1.5 h-28">
                  {overTime.map((b) => (
                    <div
                      key={b.at.toISOString()}
                      className="flex-1 min-w-0 rounded-t-md"
                      title={`${b.at.toLocaleString()} · ${b.count}`}
                      style={{
                        height: `${Math.max(8, Math.round((b.count / maxBucket) * 100))}%`,
                        background: 'color-mix(in srgb, var(--ops-accent) 70%, var(--ops-accent-soft))',
                      }}
                    />
                  ))}
                </div>
              )}
            </div>

            <div className="grid lg:grid-cols-2 gap-4">
              <div className="ops-card ops-card-static overflow-hidden">
                <div className="px-4 py-3 flex items-center justify-between border-b" style={{ borderColor: 'var(--ops-border)' }}>
                  <div className="flex items-center gap-2">
                    <Puzzle className="w-4 h-4" style={{ color: 'var(--ops-accent-strong)' }} />
                    <h4 className="text-sm font-semibold" style={{ color: 'var(--ops-fg)' }}>Traffic by application</h4>
                  </div>
                  <span className="text-[11px]" style={{ color: 'var(--ops-fg-subtle)' }}>{byApp.length} apps</span>
                </div>
                {byApp.length === 0 ? (
                  <div className="p-5 text-sm" style={{ color: 'var(--ops-fg-muted)' }}>
                    No application-level traffic yet for this window.
                  </div>
                ) : (
                  <div className="ops-h-rail is-plain">
                    <table className="ops-table" style={{ minWidth: '22rem' }}>
                      <thead>
                        <tr>
                          <th>Application</th>
                          <th>Requests</th>
                          <th>Share</th>
                        </tr>
                      </thead>
                      <tbody>
                        {byApp.map((row) => (
                          <tr key={row.key}>
                            <td>{appPretty(row.key)}</td>
                            <td className="tabular-nums">{row.count}</td>
                            <td className="tabular-nums">
                              {total ? `${Math.round((row.count / total) * 100)}%` : '—'}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              <div className="ops-card ops-card-static overflow-hidden">
                <div className="px-4 py-3 flex items-center justify-between border-b" style={{ borderColor: 'var(--ops-border)' }}>
                  <div className="flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4" style={{ color: 'var(--ops-accent-strong)' }} />
                    <h4 className="text-sm font-semibold" style={{ color: 'var(--ops-fg)' }}>Error codes</h4>
                  </div>
                  <span className="text-[11px]" style={{ color: 'var(--ops-fg-subtle)' }}>{errorTotal} total</span>
                </div>
                {byError.length === 0 ? (
                  <div className="p-5 text-sm" style={{ color: 'var(--ops-fg-muted)' }}>
                    No gateway errors in this window.
                  </div>
                ) : (
                  <div className="ops-h-rail is-plain">
                    <table className="ops-table" style={{ minWidth: '22rem' }}>
                      <thead>
                        <tr>
                          <th>Code</th>
                          <th>Count</th>
                        </tr>
                      </thead>
                      <tbody>
                        {byError.map((row) => (
                          <tr key={row.key}>
                            <td className="font-mono text-xs">{row.key}</td>
                            <td className="tabular-nums">{row.count}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="ops-card ops-card-static overflow-hidden" data-tour="portal-analytics-endpoints">
            <div className="px-4 py-3 flex items-center justify-between border-b" style={{ borderColor: 'var(--ops-border)' }}>
              <div className="flex items-center gap-2">
                <Route className="w-4 h-4" style={{ color: 'var(--ops-accent-strong)' }} />
                <h3 className="text-sm font-semibold" style={{ color: 'var(--ops-fg)' }}>Top endpoints</h3>
              </div>
              <span className="text-xs" style={{ color: 'var(--ops-fg-subtle)' }}>Tenant-scoped</span>
            </div>
            {byEndpoint.length === 0 ? (
              <div className="p-5">
                <p className="text-sm leading-relaxed" style={{ color: 'var(--ops-fg-muted)' }}>
                  Endpoint breakdown appears when this workspace generates gateway traffic.
                </p>
              </div>
            ) : (
              <div className="ops-h-rail is-plain">
                <table className="ops-table" style={{ minWidth: '36rem' }}>
                  <thead>
                    <tr>
                      <th>Endpoint</th>
                      <th>Requests</th>
                      <th>Share</th>
                    </tr>
                  </thead>
                  <tbody>
                    {byEndpoint.map((row) => (
                      <tr key={row.key}>
                        <td className="font-mono text-xs break-all">{row.key}</td>
                        <td className="tabular-nums whitespace-nowrap">{row.count}</td>
                        <td className="tabular-nums whitespace-nowrap">
                          {total ? `${Math.round((row.count / total) * 100)}%` : '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="grid lg:grid-cols-2 gap-4">
            <div className="ops-card ops-card-static overflow-hidden" data-tour="portal-analytics-integrations">
              <div className="px-4 py-3 flex items-center justify-between border-b" style={{ borderColor: 'var(--ops-border)' }}>
                <div className="flex items-center gap-2">
                  <Puzzle className="w-4 h-4" style={{ color: 'var(--ops-accent-strong)' }} />
                  <h3 className="text-sm font-semibold" style={{ color: 'var(--ops-fg)' }}>Connected integrations</h3>
                </div>
                <Link href="/portal/integrations" className="text-xs font-semibold underline underline-offset-2" style={{ color: 'var(--ops-accent-strong)' }}>
                  Manage
                </Link>
              </div>
              {(workspace?.integrations?.recent || []).length === 0 ? (
                <div className="p-5 text-sm" style={{ color: 'var(--ops-fg-muted)' }}>
                  No connected integrations yet. Configure providers from the Integrations hub.
                </div>
              ) : (
                <ul className="divide-y" style={{ borderColor: 'var(--ops-border)' }}>
                  {(workspace?.integrations?.recent || []).map((item) => (
                    <li key={item.id} className="px-4 py-3 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-sm font-medium truncate" style={{ color: 'var(--ops-fg)' }}>{item.name}</p>
                        {item.category && (
                          <p className="text-[11px]" style={{ color: 'var(--ops-fg-subtle)' }}>{item.category.replace(/_/g, ' ')}</p>
                        )}
                      </div>
                      <span className={`ops-badge ${item.connected ? 'ops-badge-ok' : 'ops-badge-accent'}`}>
                        {item.connected ? 'Connected' : 'Available'}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="ops-card ops-card-static overflow-hidden" data-tour="portal-analytics-activity">
              <div className="px-4 py-3 flex items-center justify-between border-b" style={{ borderColor: 'var(--ops-border)' }}>
                <div className="flex items-center gap-2">
                  <Activity className="w-4 h-4" style={{ color: 'var(--ops-accent-strong)' }} />
                  <h3 className="text-sm font-semibold" style={{ color: 'var(--ops-fg)' }}>Recent activity</h3>
                </div>
                <span className="text-xs" style={{ color: 'var(--ops-fg-subtle)' }}>Tenant-scoped</span>
              </div>
              {(workspace?.activity || []).length === 0 ? (
                <div className="p-5">
                  <p className="text-sm leading-relaxed" style={{ color: 'var(--ops-fg-muted)' }}>
                    No integration sync events yet. Connect systems from ATS or HRMS — activity appears here automatically.
                  </p>
                </div>
              ) : (
                <div className="ops-h-rail is-plain">
                  <table className="ops-table" style={{ minWidth: '28rem' }}>
                    <thead>
                      <tr>
                        <th>Event</th>
                        <th>When</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(workspace?.activity || []).slice(0, 12).map((item) => (
                        <tr key={item.id}>
                          <td className="capitalize">{item.label}</td>
                          <td className="tabular-nums whitespace-nowrap">
                            {new Date(item.at).toLocaleString()}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>

          <p className="text-[11px] text-center" style={{ color: 'var(--ops-fg-subtle)' }}>
            Analytics refresh every 30 seconds · workforce metrics are live from linked apps · gateway stats are tenant-scoped
          </p>
        </div>
      )}
    </>
  );
}
