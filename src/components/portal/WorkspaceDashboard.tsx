'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Briefcase,
  Users,
  ExternalLink,
  Shield,
  CreditCard,
  BarChart3,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  Building2,
  X,
  Search,
  Copy,
  Check,
  Puzzle,
  Activity,
  UserRound,
} from 'lucide-react';
import { EntSkeleton } from '@/components/enterprise/EntKit';
import OpsHRail from '@/components/ops/OpsHRail';
import { usePortal } from '@/components/portal/PortalShell';
import { formatSeatUsage, isUnlimitedSeats } from '@/lib/portal-format';
import { usePortalT } from '@/lib/portal-i18n';

interface WorkspacePayload {
  tenant: {
    id: string;
    name: string;
    slug: string;
    isSuspended: boolean;
    atsPlan: string;
    hrmsPlan: string;
    createdAt?: string;
  };
  health: { platform: string; ats: string; hrms: string };
  plan: { display: string; ats: string; hrms: string };
  seats: { used: number; limit: number | null; unlimited?: boolean };
  metrics: { openJobs: number; candidates: number; employees: number; users: number };
  apps: Array<{
    id: string;
    name: string;
    status: string;
    plan: string;
    href: string;
    linked: boolean;
    error: string | null;
  }>;
  integrations: {
    connectedCount: number;
    total: number;
    liveSynced: boolean;
    recent: Array<{ id: string; name: string; connected: boolean }>;
  };
  activity: Array<{ id: string; label: string; at: string }>;
  members: Array<{
    id: string;
    name: string;
    email: string;
    role: string;
    lastLoginAt?: string | null;
  }>;
}

type HomeTab = 'dashboard' | 'applications' | 'users' | 'activity';
type Pt = (key: string, vars?: Record<string, string>) => string;

function healthTone(status: string): 'ok' | 'warn' | 'muted' | 'danger' {
  if (status === 'healthy') return 'ok';
  if (status === 'degraded') return 'warn';
  if (status === 'unlinked') return 'muted';
  return 'danger';
}

function healthLabel(status: string, pt: Pt) {
  if (status === 'healthy') return pt('overview.health.operational');
  if (status === 'degraded') return pt('overview.health.degraded');
  if (status === 'unlinked') return pt('overview.health.notLinked');
  return status;
}

function badgeClass(tone: 'ok' | 'warn' | 'muted' | 'danger') {
  if (tone === 'ok') return 'ops-badge-ok';
  if (tone === 'warn') return 'ops-badge-warn';
  if (tone === 'danger') return 'ops-badge-danger';
  return 'ops-badge-accent';
}

function initials(name: string) {
  return (
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase() ?? '')
      .join('') || 'WS'
  );
}

function fmt(n: number | null | undefined) {
  if (n == null) return '—';
  return n.toLocaleString();
}

function relativeTime(iso: string | null | undefined | Date, pt: Pt) {
  if (!iso) return '—';
  const then = typeof iso === 'string' ? new Date(iso).getTime() : iso.getTime();
  if (Number.isNaN(then)) return '—';
  const delta = Date.now() - then;
  const mins = Math.floor(delta / 60000);
  if (mins < 1) return pt('overview.justNow');
  if (mins < 60) return pt('overview.minsAgo', { n: String(mins) });
  const hours = Math.floor(mins / 60);
  if (hours < 24) return pt('overview.hoursAgo', { n: String(hours) });
  const days = Math.floor(hours / 24);
  if (days < 14) return pt('overview.daysAgo', { n: String(days) });
  return new Date(then).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

function roleLabel(role: string) {
  return role.replace(/_/g, ' ').toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase());
}

export default function WorkspaceDashboard() {
  const { session, setMeta } = usePortal();
  const pt = usePortalT();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [workspace, setWorkspace] = useState<WorkspacePayload | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [copied, setCopied] = useState(false);
  const [syncedAt, setSyncedAt] = useState<Date | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [tab, setTab] = useState<HomeTab>('dashboard');
  const [selectedApp, setSelectedApp] = useState<string | null>(null);

  const load = useCallback(async (mode: 'full' | 'soft' = 'full') => {
    if (mode === 'soft') setRefreshing(true);
    try {
      const res = await fetch('/api/platform/workspace', { cache: 'no-store' });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || pt('overview.loadError'));
        if (mode === 'full') setWorkspace(null);
        return;
      }
      setWorkspace(data.workspace);
      setError(null);
      setSyncedAt(new Date());
      if (mode === 'soft') {
        setToast(pt('overview.refreshed'));
        window.setTimeout(() => setToast(null), 2000);
      }
    } catch {
      setError(pt('overview.loadError'));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [pt]);

  useEffect(() => {
    void load('full');
  }, [load]);

  useEffect(() => {
    const poll = window.setInterval(() => void load('soft'), 30_000);
    return () => window.clearInterval(poll);
  }, [load]);

  const overallHealth = useMemo(() => {
    if (!workspace) return { label: pt('overview.health.checking'), tone: 'muted' as const };
    const statuses = [workspace.health.platform, workspace.health.ats, workspace.health.hrms];
    if (workspace.tenant.isSuspended) return { label: pt('overview.health.suspended'), tone: 'danger' as const };
    if (statuses.every((s) => s === 'healthy')) return { label: pt('overview.health.operational'), tone: 'ok' as const };
    if (statuses.some((s) => s === 'degraded')) return { label: pt('overview.health.attention'), tone: 'warn' as const };
    if (statuses.every((s) => s === 'unlinked')) return { label: pt('overview.health.notLinked'), tone: 'muted' as const };
    return { label: pt('overview.health.partial'), tone: 'warn' as const };
  }, [workspace, pt]);

  const seatPct = useMemo(() => {
    if (!workspace?.seats.limit || workspace.seats.unlimited) return null;
    return Math.min(100, Math.round((workspace.seats.used / workspace.seats.limit) * 100));
  }, [workspace]);

  useEffect(() => {
    setMeta({
      title: pt('overview.title'),
      subtitle: syncedAt
        ? pt('overview.subtitleUpdated', { time: relativeTime(syncedAt, pt) })
        : session.tenantName || pt('overview.subtitleHome'),
      healthLabel: overallHealth.label,
      healthTone: overallHealth.tone === 'muted' ? 'ok' : overallHealth.tone,
      refreshing,
      onRefresh: () => void load('soft'),
      actions: (
        <button type="button" disabled={refreshing} onClick={() => void load('soft')} className="ops-btn">
          <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
          <span className="hidden sm:inline">{pt('overview.refresh')}</span>
        </button>
      ),
    });
  }, [setMeta, syncedAt, refreshing, load, session.tenantName, overallHealth, pt]);

  const q = query.trim().toLowerCase();
  const match = (value: string) => !q || value.toLowerCase().includes(q);

  const copySlug = async () => {
    if (!workspace?.tenant.slug) return;
    try {
      await navigator.clipboard.writeText(workspace.tenant.slug);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1400);
    } catch {
      setCopied(false);
    }
  };

  if (loading) {
    return (
      <div className="ops-card p-5">
        <EntSkeleton rows={10} />
      </div>
    );
  }

  if (!workspace) {
    return (
      <div className="ops-card p-8">
        <h2 className="text-base font-semibold mb-2" style={{ color: 'var(--ops-fg)' }}>
          {pt('overview.notLinkedTitle')}
        </h2>
        <p className="text-sm" style={{ color: 'var(--ops-fg-muted)' }}>
          {pt('overview.notLinkedBody')}
        </p>
        {error && <p className="text-sm mt-3" style={{ color: 'var(--ops-danger)' }}>{error}</p>}
      </div>
    );
  }

  const apps = workspace.apps.filter((a) => match(`${a.name} ${a.id} ${a.plan} ${a.status}`));
  const members = workspace.members.filter((m) => match(`${m.name} ${m.email} ${m.role}`));
  const activity = workspace.activity.filter((a) => match(a.label));
  const integrations = workspace.integrations.recent.filter((i) => match(i.name));
  const activeApp = workspace.apps.find((a) => a.id === (selectedApp || apps[0]?.id)) || null;

  const tabs: Array<{ id: HomeTab; label: string; count?: number }> = [
    { id: 'dashboard', label: pt('overview.tab.dashboard') },
    { id: 'applications', label: pt('overview.tab.applications'), count: workspace.apps.length },
    { id: 'users', label: pt('overview.tab.users'), count: workspace.members.length },
    { id: 'activity', label: pt('overview.tab.activity'), count: workspace.activity.length },
  ];

  return (
    <div className={refreshing ? 'is-syncing' : ''} aria-busy={refreshing}>
      {error && (
        <div className="ops-alert ops-alert-warn mb-4">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <span className="flex-1">{error}</span>
          <button type="button" className="ops-icon-btn" onClick={() => setError(null)} aria-label={pt('overview.dismiss')}>
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {workspace.tenant.isSuspended && (
        <div className="ops-alert ops-alert-danger mb-4">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{pt('overview.suspendedAlert')}</span>
        </div>
      )}

      <div className="ops-metric-grid mb-5" data-tour="portal-metrics">
        {[
          { label: pt('overview.metric.openJobs'), source: 'ATS', value: fmt(workspace.metrics.openJobs), icon: Briefcase, offline: workspace.health.ats !== 'healthy', bar: 'ops-kpi-bar-teal' },
          { label: pt('overview.metric.candidates'), source: 'ATS', value: fmt(workspace.metrics.candidates), icon: Users, offline: workspace.health.ats !== 'healthy', bar: 'ops-kpi-bar-sky' },
          { label: pt('overview.metric.employees'), source: 'HRMS', value: fmt(workspace.metrics.employees), icon: UserRound, offline: workspace.health.hrms !== 'healthy', bar: 'ops-kpi-bar-indigo' },
          {
            label: pt('overview.metric.activeSeats'),
            source: isUnlimitedSeats(workspace.seats.limit)
              ? pt('overview.seatsNotCapped')
              : pt('overview.seatsAllocated'),
            value: formatSeatUsage(workspace.seats.used, workspace.seats.limit),
            icon: Shield,
            bar: 'ops-kpi-bar-violet',
          },
        ].map((s) => (
          <div key={s.label} className={`ops-card ops-kpi ops-metric-card ops-lift ${s.bar}`}>
            <div className="flex items-center justify-between mb-4 gap-2">
              <div className="ops-icon-tile shrink-0">
                <s.icon className="w-4 h-4" style={{ color: 'var(--ops-accent-strong)' }} />
              </div>
              <span className={`ops-badge shrink-0 ${s.offline ? 'ops-badge-warn' : 'ops-badge-accent'}`}>
                {s.offline ? pt('overview.unavailable') : s.source}
              </span>
            </div>
            <p className="ops-kpi-value break-words">{s.value}</p>
            <p className="text-xs mt-2 font-medium leading-snug" style={{ color: 'var(--ops-fg-subtle)' }}>{s.label}</p>
          </div>
        ))}
      </div>

      <OpsHRail className="mb-5" label={pt('overview.statusCards')}>
        {[
          {
            icon: Building2,
            value: workspace.plan.display,
            label: pt('overview.workspacePlan'),
            hint: pt('overview.planHint', { ats: workspace.plan.ats, hrms: workspace.plan.hrms }),
            bar: 'ops-kpi-bar-teal',
          },
          {
            icon: Puzzle,
            value: pt('overview.integrationsOf', {
              connected: fmt(workspace.integrations.connectedCount),
              total: fmt(workspace.integrations.total),
            }),
            label: pt('overview.integrations'),
            hint: workspace.integrations.liveSynced ? pt('overview.liveSync') : pt('overview.cachedStatus'),
            bar: 'ops-kpi-bar-sky',
          },
          { icon: Activity, value: healthLabel(workspace.health.platform, pt), label: pt('overview.platform'), hint: pt('overview.controlPlane'), bar: 'ops-kpi-bar-emerald' },
          { icon: Briefcase, value: healthLabel(workspace.health.ats, pt), label: pt('overview.ats'), hint: pt('overview.applicantTracking'), bar: 'ops-kpi-bar-indigo' },
          { icon: Users, value: healthLabel(workspace.health.hrms, pt), label: pt('overview.hrms'), hint: pt('overview.humanResources'), bar: 'ops-kpi-bar-violet' },
          { icon: UserRound, value: fmt(workspace.members.length), label: pt('overview.teamMembers'), hint: roleLabel(session.role), bar: 'ops-kpi-bar-amber' },
        ].map((s) => (
          <div key={s.label} className={`ops-card ops-posture-item ops-lift ${s.bar}`}>
            <div className="ops-icon-tile shrink-0">
              <s.icon className="w-4 h-4" style={{ color: 'var(--ops-accent-strong)' }} />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-base sm:text-lg font-semibold tracking-tight break-words leading-snug" style={{ color: 'var(--ops-fg)' }}>
                {s.value}
              </p>
              <p className="text-[12px] font-medium mt-0.5 leading-snug" style={{ color: 'var(--ops-fg)' }}>{s.label}</p>
              <p className="text-[11px] mt-0.5 leading-snug break-words" style={{ color: 'var(--ops-fg-subtle)' }}>{s.hint}</p>
            </div>
          </div>
        ))}
      </OpsHRail>

      <div className="ops-card ops-card-static overflow-hidden mb-5">
        <div className="ops-dir-toolbar">
          <div className="ops-seg" role="tablist">
            {tabs.map((t) => (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={tab === t.id}
                className={tab === t.id ? 'is-on' : ''}
                onClick={() => setTab(t.id)}
              >
                {t.label}
                {typeof t.count === 'number' ? ` · ${t.count}` : ''}
              </button>
            ))}
          </div>
          <label className="relative flex-1 min-w-[12rem] max-w-sm">
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2" style={{ color: 'var(--ops-fg-subtle)' }} />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={pt('overview.searchPlaceholder')}
              aria-label={pt('overview.filterAria')}
              className="ops-search !pl-9"
            />
          </label>
          <button type="button" onClick={copySlug} className="ops-btn" title={pt('overview.copyAccountId')}>
            {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            <span className="hidden md:inline truncate max-w-[10rem]">{workspace.tenant.slug}</span>
          </button>
        </div>

        {tab === 'dashboard' && typeof seatPct === 'number' && (
          <div className="px-4 py-3 border-b flex items-center gap-3" style={{ borderColor: 'var(--ops-border)' }}>
            <span className="text-xs font-semibold uppercase tracking-wide" style={{ color: 'var(--ops-fg-subtle)' }}>
              {pt('overview.seatUtilization')}
            </span>
            <div className="flex-1 h-2 rounded-full overflow-hidden" style={{ background: 'var(--ops-bg-muted)' }}>
              <span className="block h-full rounded-full" style={{ width: `${seatPct}%`, background: 'var(--ops-accent)' }} />
            </div>
            <em className="text-xs tabular-nums not-italic" style={{ color: 'var(--ops-fg-muted)' }}>{seatPct}%</em>
          </div>
        )}

        {tab === 'dashboard' && (
          <div className="grid lg:grid-cols-[1.4fr_0.9fr] gap-0">
            <section className="border-b lg:border-b-0 lg:border-r" style={{ borderColor: 'var(--ops-border)' }}>
              <div className="px-4 py-3 flex items-center justify-between border-b" style={{ borderColor: 'var(--ops-border)' }}>
                <h3 className="text-sm font-semibold" style={{ color: 'var(--ops-fg)' }}>{pt('overview.applications')}</h3>
                <button type="button" className="ops-btn" onClick={() => setTab('applications')}>{pt('overview.viewAll')}</button>
              </div>
              <div className="ops-h-rail is-plain">
                <table className="ops-table" style={{ minWidth: '36rem' }}>
                  <thead>
                    <tr>
                      <th>{pt('overview.col.name')}</th>
                      <th>{pt('overview.col.status')}</th>
                      <th>{pt('overview.col.plan')}</th>
                      <th />
                    </tr>
                  </thead>
                  <tbody>
                    {apps.slice(0, 4).map((app) => {
                      const open = app.linked && app.status !== 'unlinked';
                      return (
                        <tr key={app.id}>
                          <td>
                            <div className="flex items-center gap-2 font-semibold">
                              {app.id === 'ats' ? <Briefcase className="w-3.5 h-3.5" /> : <Users className="w-3.5 h-3.5" />}
                              {app.name}
                            </div>
                          </td>
                          <td>
                            <span className={`ops-badge ${badgeClass(healthTone(app.status))}`}>
                              {healthLabel(app.status, pt)}
                            </span>
                          </td>
                          <td>{app.plan}</td>
                          <td className="text-right">
                            {open ? (
                              <Link href={app.href.startsWith('/') ? app.href : `/portal/open/${app.id}`} className="ops-btn">
                                {pt('overview.open')} <ExternalLink className="w-3 h-3" />
                              </Link>
                            ) : (
                              <span style={{ color: 'var(--ops-fg-subtle)' }}>{pt('overview.unavailable')}</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>

            <section>
              <div className="px-4 py-3 flex items-center justify-between border-b" style={{ borderColor: 'var(--ops-border)' }}>
                <h3 className="text-sm font-semibold" style={{ color: 'var(--ops-fg)' }}>{pt('overview.systemStatus')}</h3>
                <span className="ops-badge ops-badge-accent">
                  {workspace.integrations.liveSynced ? pt('overview.live') : pt('overview.cached')}
                </span>
              </div>
              <div className="p-4 space-y-2">
                {[
                  { label: pt('overview.platform'), status: workspace.health.platform },
                  { label: pt('overview.ats'), status: workspace.health.ats },
                  { label: pt('overview.hrms'), status: workspace.health.hrms },
                ].map((h) => (
                  <div key={h.label} className="flex items-center justify-between gap-3 py-2 border-b last:border-0" style={{ borderColor: 'var(--ops-border)' }}>
                    <span className="text-sm" style={{ color: 'var(--ops-fg-muted)' }}>{h.label}</span>
                    <span className={`ops-badge ${badgeClass(healthTone(h.status))}`}>{healthLabel(h.status, pt)}</span>
                  </div>
                ))}
                <p className="text-[11px] font-semibold uppercase tracking-wide pt-2" style={{ color: 'var(--ops-fg-subtle)' }}>
                  {pt('overview.integrations')}
                </p>
                {integrations.length === 0 ? (
                  <p className="text-sm" style={{ color: 'var(--ops-fg-muted)' }}>{pt('overview.noConnected')}</p>
                ) : (
                  integrations.slice(0, 5).map((item) => (
                    <div key={item.id} className="flex items-center justify-between gap-3 py-1.5">
                      <span className="text-sm truncate" style={{ color: 'var(--ops-fg-muted)' }}>{item.name}</span>
                      <CheckCircle2 className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--ops-ok)' }} />
                    </div>
                  ))
                )}
                <div className="flex flex-wrap gap-2 pt-3">
                  <Link href="/portal/integrations" className="ops-btn">{pt('overview.integrations')}</Link>
                  <Link href="/portal/settings/enterprise?tab=team" className="ops-btn">
                    <Shield className="w-3.5 h-3.5" /> {pt('overview.security')}
                  </Link>
                  <Link href="/portal/billing" className="ops-btn">
                    <CreditCard className="w-3.5 h-3.5" /> {pt('overview.billing')}
                  </Link>
                  <Link href="/portal/analytics" className="ops-btn">
                    <BarChart3 className="w-3.5 h-3.5" /> {pt('overview.analytics')}
                  </Link>
                </div>
              </div>
            </section>
          </div>
        )}

        {tab === 'applications' && (
          <div className="ops-h-rail is-plain">
            <table className="ops-table" style={{ minWidth: '44rem' }}>
              <thead>
                <tr>
                  <th>{pt('overview.col.name')}</th>
                  <th>{pt('overview.col.linked')}</th>
                  <th>{pt('overview.col.status')}</th>
                  <th>{pt('overview.col.plan')}</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {apps.length === 0 ? (
                  <tr><td colSpan={5} style={{ color: 'var(--ops-fg-muted)' }}>{pt('overview.noApps')}</td></tr>
                ) : (
                  apps.map((app) => {
                    const open = app.linked && app.status !== 'unlinked';
                    return (
                      <tr
                        key={app.id}
                        className={activeApp?.id === app.id ? 'is-selected' : ''}
                        onClick={() => setSelectedApp(app.id)}
                      >
                        <td>
                          <div className="flex items-center gap-2 font-semibold">
                            {app.id === 'ats' ? <Briefcase className="w-3.5 h-3.5" /> : <Users className="w-3.5 h-3.5" />}
                            {app.name}
                          </div>
                        </td>
                        <td>{app.linked ? pt('overview.yes') : pt('overview.no')}</td>
                        <td>
                          <span className={`ops-badge ${badgeClass(healthTone(app.status))}`}>
                            {healthLabel(app.status, pt)}
                          </span>
                        </td>
                        <td>{app.plan}</td>
                        <td className="text-right">
                          {open ? (
                            <Link
                              href={app.href.startsWith('/') ? app.href : `/portal/open/${app.id}`}
                              className="ops-btn ops-btn-primary"
                              onClick={(e) => e.stopPropagation()}
                            >
                              {pt('overview.open')} <ExternalLink className="w-3 h-3" />
                            </Link>
                          ) : (
                            <span style={{ color: 'var(--ops-fg-subtle)' }}>{pt('overview.unavailable')}</span>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        )}

        {tab === 'users' && (
          <div className="ops-h-rail is-plain">
            <table className="ops-table" style={{ minWidth: '40rem' }}>
              <thead>
                <tr>
                  <th>{pt('overview.col.name')}</th>
                  <th>{pt('overview.col.email')}</th>
                  <th>{pt('overview.col.role')}</th>
                  <th>{pt('overview.col.lastAccess')}</th>
                </tr>
              </thead>
              <tbody>
                {members.length === 0 ? (
                  <tr><td colSpan={4} style={{ color: 'var(--ops-fg-muted)' }}>{pt('overview.noUsers')}</td></tr>
                ) : (
                  members.map((m) => (
                    <tr key={m.id}>
                      <td>
                        <div className="flex items-center gap-2">
                          <span className="ops-avatar" style={{ width: '1.75rem', height: '1.75rem', fontSize: '0.65rem' }}>
                            {initials(m.name || m.email)}
                          </span>
                          <span className="font-semibold">{m.name || pt('overview.userFallback')}</span>
                        </div>
                      </td>
                      <td className="truncate max-w-[14rem]">{m.email}</td>
                      <td>{roleLabel(m.role)}</td>
                      <td>{relativeTime(m.lastLoginAt, pt)}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}

        {tab === 'activity' && (
          <div className="ops-h-rail is-plain">
            <table className="ops-table" style={{ minWidth: '32rem' }}>
              <thead>
                <tr>
                  <th>{pt('overview.col.event')}</th>
                  <th>{pt('overview.col.when')}</th>
                </tr>
              </thead>
              <tbody>
                {activity.length === 0 ? (
                  <tr><td colSpan={2} style={{ color: 'var(--ops-fg-muted)' }}>{pt('overview.noActivity')}</td></tr>
                ) : (
                  activity.map((item) => (
                    <tr key={item.id}>
                      <td className="capitalize">{item.label}</td>
                      <td>
                        {relativeTime(item.at, pt)} · {new Date(item.at).toLocaleString()}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <p className="mt-6 text-[11px] text-center pb-2" style={{ color: 'var(--ops-fg-subtle)' }}>
        {workspace.tenant.name} · {workspace.plan.display}
        {' · '}{workspace.tenant.isSuspended ? pt('overview.footerSuspended') : pt('overview.footerActive')}
        {workspace.integrations.liveSynced ? ` · ${pt('overview.footerLiveSync')}` : ''}
        {' · '}{pt('overview.footerRefresh')}
      </p>

      {toast && (
        <div className="ops-toast fixed bottom-6 right-6 z-50" role="status">
          <CheckCircle2 className="w-4 h-4 shrink-0" style={{ color: 'var(--ops-ok)' }} />
          <p className="text-sm" style={{ color: 'var(--ops-fg)' }}>{toast}</p>
        </div>
      )}
    </div>
  );
}
