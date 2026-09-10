'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import {
  Layers,
  Briefcase,
  Users,
  LogOut,
  Loader2,
  ExternalLink,
  Puzzle,
  Shield,
  CreditCard,
  BarChart3,
  Activity,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  LayoutDashboard,
  CircleDot,
  Sparkles,
  Building2,
  ChevronRight,
  Menu,
  X,
} from 'lucide-react';

interface WorkspacePayload {
  tenant: {
    id: string;
    name: string;
    slug: string;
    isSuspended: boolean;
    atsPlan: string;
    hrmsPlan: string;
  };
  health: { platform: string; ats: string; hrms: string };
  plan: { display: string; ats: string; hrms: string };
  seats: { used: number; limit: number | null };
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
  members: Array<{ id: string; name: string; email: string; role: string }>;
}

const NAV = [
  { href: '/portal', label: 'Overview', icon: LayoutDashboard, match: (p: string) => p === '/portal' },
  { href: '/portal/integrations', label: 'Integrations', icon: Puzzle, match: (p: string) => p.startsWith('/portal/integrations') },
  { href: '/portal/settings/enterprise?tab=team', label: 'Security', icon: Shield, match: (p: string) => p.includes('/settings') && !p.includes('tab=billing') },
  { href: '/portal/settings/enterprise?tab=billing', label: 'Billing', icon: CreditCard, match: (p: string) => p.includes('/settings') && p.includes('tab=billing') },
  { href: '/portal/analytics', label: 'Analytics', icon: BarChart3, match: (p: string) => p.startsWith('/portal/analytics') },
] as const;

function healthTone(status: string): 'ok' | 'warn' | 'muted' | 'danger' {
  if (status === 'healthy') return 'ok';
  if (status === 'degraded') return 'warn';
  if (status === 'unlinked') return 'muted';
  return 'danger';
}

function healthLabel(status: string) {
  if (status === 'healthy') return 'Healthy';
  if (status === 'degraded') return 'Degraded';
  if (status === 'unlinked') return 'Not linked';
  return status;
}

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('') || 'WS';
}

function fmt(n: number | null | undefined) {
  if (n == null) return '—';
  return n.toLocaleString();
}

export default function WorkspaceDashboard() {
  const router = useRouter();
  const pathname = usePathname() || '/portal';
  const searchParams = useSearchParams();
  const qs = searchParams?.toString() || '';
  const pathKey = qs ? `${pathname}?${qs}` : pathname;
  const [email, setEmail] = useState('');
  const [userName, setUserName] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [workspace, setWorkspace] = useState<WorkspacePayload | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [navOpen, setNavOpen] = useState(false);

  const load = useCallback(async () => {
    try {
      const sessionRes = await fetch('/api/platform/session');
      const sessionData = await sessionRes.json();
      if (!sessionData.authenticated) {
        router.replace('/login?redirect=/portal');
        return;
      }
      if (sessionData.user.role === 'SUPER_ADMIN' && !sessionData.user.tenantId) {
        router.replace('/super-admin');
        return;
      }
      if (sessionData.user.mustChangePassword) {
        router.replace('/portal/change-password');
        return;
      }
      setEmail(sessionData.user.email);
      setUserName(sessionData.user.name || sessionData.user.email);

      const res = await fetch('/api/platform/workspace');
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Could not load workspace');
        setWorkspace(null);
        return;
      }
      setWorkspace(data.workspace);
      setError(null);
    } catch {
      setError('Could not load workspace dashboard');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [router]);

  useEffect(() => {
    void load();
  }, [load]);

  const logout = async () => {
    await fetch('/api/platform/logout', { method: 'POST' });
    router.replace('/login');
  };

  const overallHealth = useMemo(() => {
    if (!workspace) return { label: 'Checkingâ€¦', tone: 'muted' as const };
    const statuses = [workspace.health.platform, workspace.health.ats, workspace.health.hrms];
    if (statuses.every((s) => s === 'healthy')) return { label: 'All systems healthy', tone: 'ok' as const };
    if (statuses.some((s) => s === 'degraded')) return { label: 'Attention needed', tone: 'warn' as const };
    if (statuses.every((s) => s === 'unlinked')) return { label: 'Apps not linked', tone: 'muted' as const };
    return { label: 'Partial availability', tone: 'warn' as const };
  }, [workspace]);

  if (loading) {
    return (
      <div className="ws-shell" data-ws-theme="dark">
        <div className="ws-loading">
          <Loader2 className="w-7 h-7 animate-spin" style={{ color: 'var(--ws-accent)' }} />
          <p className="text-sm mt-3" style={{ color: 'var(--ws-fg-subtle)' }}>Loading workspaceâ€¦</p>
        </div>
      </div>
    );
  }

  const firstName = userName.split(' ')[0] || 'there';
  const adminLinks = [
    { href: '/portal/integrations', icon: Puzzle, label: 'Integrations', desc: 'Live suite connections' },
    { href: '/portal/settings/enterprise?tab=team', icon: Shield, label: 'Security & team', desc: 'SSO, roles & access' },
    { href: '/portal/settings/enterprise?tab=billing', icon: CreditCard, label: 'Billing', desc: 'Plan, seats & invoices' },
    { href: '/portal/analytics', icon: BarChart3, label: 'Analytics', desc: 'Gateway & usage insights' },
  ];

  return (
    <div className="ws-shell" data-ws-theme="dark">
      {navOpen && (
        <button type="button" className="ws-nav-backdrop lg:hidden" aria-label="Close menu" onClick={() => setNavOpen(false)} />
      )}

      <aside className={`ws-sidebar ${navOpen ? 'is-open' : ''}`} aria-label="Workspace navigation">
        <div className="ws-sidebar-brand">
          <div className="ws-brand-mark">
            <Layers className="w-4 h-4" style={{ color: 'var(--ws-accent)' }} />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold tracking-tight truncate" style={{ color: 'var(--ws-fg)' }}>
              Workspace
            </p>
            <p className="text-[11px] truncate" style={{ color: 'var(--ws-fg-subtle)' }}>
              {workspace?.tenant.name || 'DevLumiq Suite'}
            </p>
          </div>
        </div>

        <nav className="ws-sidebar-nav">
          {NAV.map((item) => {
            const Icon = item.icon;
            const active = item.match(pathKey);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`ws-nav-item ${active ? 'is-active' : ''}`}
                onClick={() => setNavOpen(false)}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="text-sm font-semibold">{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="ws-sidebar-footer">
          <div className="ws-user-card">
            <div className="ws-avatar">{initials(userName || email)}</div>
            <div className="min-w-0">
              <p className="text-xs font-semibold truncate" style={{ color: 'var(--ws-fg)' }}>{userName || 'Member'}</p>
              <p className="text-[10px] truncate" style={{ color: 'var(--ws-fg-subtle)' }}>{email}</p>
            </div>
          </div>
          <button type="button" onClick={logout} className="ws-btn w-full justify-center">
            <LogOut className="w-3.5 h-3.5" /> Sign out
          </button>
        </div>
      </aside>

      <div className="ws-main">
        <header className="ws-topbar">
          <div className="flex items-center gap-3 min-w-0">
            <button type="button" className="ws-icon-btn lg:hidden" onClick={() => setNavOpen(true)} aria-label="Open navigation">
              <Menu className="w-4 h-4" />
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-sm sm:text-base font-semibold tracking-tight" style={{ color: 'var(--ws-fg)' }}>
                  Overview
                </h1>
                <span className={`ws-badge ws-badge-${overallHealth.tone}`}>{overallHealth.label}</span>
              </div>
              <p className="text-xs truncate mt-0.5" style={{ color: 'var(--ws-fg-subtle)' }}>
                ATS + HRMS control plane for your organization
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                setRefreshing(true);
                void load();
              }}
              className="ws-btn"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">Refresh</span>
            </button>
            <button type="button" onClick={logout} className="ws-btn hidden sm:inline-flex">
              <LogOut className="w-3.5 h-3.5" /> Sign out
            </button>
          </div>
        </header>

        <main className="ws-content">
          {error && (
            <div className="ws-alert ws-alert-warn mb-5">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
              <button type="button" className="ws-icon-btn ml-auto" onClick={() => setError(null)} aria-label="Dismiss">
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {!workspace ? (
            <div className="ws-card p-10 text-center max-w-lg mx-auto">
              <div className="ws-empty-icon mx-auto mb-4">
                <Building2 className="w-6 h-6" style={{ color: 'var(--ws-accent)' }} />
              </div>
              <h2 className="text-base font-semibold mb-2" style={{ color: 'var(--ws-fg)' }}>No workspace linked</h2>
              <p className="text-sm leading-relaxed" style={{ color: 'var(--ws-fg-muted)' }}>
                This account is not attached to an organization yet. Complete registration or ask your workspace owner for an invite.
              </p>
            </div>
          ) : (
            <div className="space-y-5">
              {/* Hero */}
              <div className="ws-hero">
                <div className="relative z-10 flex flex-col lg:flex-row lg:items-end lg:justify-between gap-5">
                  <div className="min-w-0">
                    <p className="ws-kicker">Enterprise workspace</p>
                    <h2 className="ws-hero-title">
                      Welcome back, {firstName}
                    </h2>
                    <p className="ws-hero-sub">
                      <span className="font-semibold" style={{ color: 'var(--ws-fg)' }}>{workspace.tenant.name}</span>
                      {' Â· '}
                      Live health, entitlements, and app launchers for ATS and HRMS â€” one premium control surface for your team.
                    </p>
                    {workspace.tenant.isSuspended && (
                      <div className="mt-3 inline-flex items-center gap-2 ws-badge ws-badge-danger">
                        <AlertTriangle className="w-3 h-3" /> Workspace suspended
                      </div>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {[
                      { label: 'Platform', status: workspace.health.platform },
                      { label: 'ATS', status: workspace.health.ats },
                      { label: 'HRMS', status: workspace.health.hrms },
                    ].map((h) => (
                      <span key={h.label} className={`ws-status-pill ws-status-${healthTone(h.status)}`}>
                        <CircleDot className="w-3 h-3" />
                        {h.label}: {healthLabel(h.status)}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              {/* KPI strip */}
              <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
                {[
                  {
                    label: 'Plan',
                    value: workspace.plan.display,
                    hint: `ATS ${workspace.plan.ats} Â· HRMS ${workspace.plan.hrms}`,
                    icon: CreditCard,
                  },
                  {
                    label: 'Seats',
                    value:
                      workspace.seats.limit != null
                        ? `${workspace.seats.used} / ${workspace.seats.limit}`
                        : `${workspace.seats.used}`,
                    hint: 'Active workspace users',
                    icon: Users,
                  },
                  {
                    label: 'Open jobs',
                    value: fmt(workspace.metrics.openJobs),
                    hint: 'Live from ATS',
                    icon: Briefcase,
                  },
                  {
                    label: 'Integrations',
                    value: fmt(workspace.integrations.connectedCount),
                    hint: `${workspace.integrations.total} in catalog`,
                    icon: Puzzle,
                  },
                ].map(({ label, value, hint, icon: Icon }) => (
                  <div key={label} className="ws-card ws-kpi">
                    <div className="flex items-center justify-between mb-3">
                      <div className="ws-icon-tile">
                        <Icon className="w-4 h-4" style={{ color: 'var(--ws-accent-strong)' }} />
                      </div>
                      <span className="ws-badge ws-badge-accent">{label}</span>
                    </div>
                    <p className="ws-kpi-value">{value}</p>
                    <p className="text-xs mt-1.5" style={{ color: 'var(--ws-fg-subtle)' }}>{hint}</p>
                  </div>
                ))}
              </div>

              {/* Secondary metrics */}
              <div className="grid sm:grid-cols-3 gap-3">
                {[
                  { icon: Sparkles, value: fmt(workspace.metrics.candidates), label: 'Candidates Â· ATS' },
                  { icon: Users, value: fmt(workspace.metrics.employees), label: 'Employees Â· HRMS' },
                  { icon: Building2, value: fmt(workspace.metrics.users), label: 'App users' },
                ].map((s) => (
                  <div key={s.label} className="ws-card ws-stat-row">
                    <div className="ws-icon-tile ws-icon-tile-muted">
                      <s.icon className="w-4 h-4" style={{ color: 'var(--ws-fg-subtle)' }} />
                    </div>
                    <div>
                      <p className="text-xl font-semibold tabular-nums tracking-tight" style={{ color: 'var(--ws-fg)' }}>
                        {s.value}
                      </p>
                      <p className="text-[11px]" style={{ color: 'var(--ws-fg-subtle)' }}>{s.label}</p>
                    </div>
                  </div>
                ))}
              </div>

              {/* Applications */}
              <section>
                <div className="flex items-end justify-between gap-3 mb-3">
                  <div>
                    <p className="ws-kicker">Applications</p>
                    <h3 className="text-lg font-semibold tracking-tight" style={{ color: 'var(--ws-fg)' }}>
                      Launch suite apps
                    </h3>
                  </div>
                </div>
                <div className="grid sm:grid-cols-2 gap-3">
                  {workspace.apps.map((app) => {
                    const canOpen = app.linked && app.status !== 'unlinked';
                    const tone = healthTone(app.status);
                    const content = (
                      <>
                        <div className="flex items-start justify-between gap-3 mb-4">
                          <div className="ws-icon-tile ws-icon-tile-lg">
                            {app.id === 'ats' ? (
                              <Briefcase className="w-5 h-5" style={{ color: 'var(--ws-accent-strong)' }} />
                            ) : (
                              <Users className="w-5 h-5" style={{ color: 'var(--ws-accent-strong)' }} />
                            )}
                          </div>
                          <span className={`ws-badge ws-badge-${tone}`}>{healthLabel(app.status)}</span>
                        </div>
                        <h4 className="text-base font-semibold" style={{ color: 'var(--ws-fg)' }}>{app.name}</h4>
                        <p className="text-xs mt-1" style={{ color: 'var(--ws-fg-subtle)' }}>
                          Plan Â· <span className="font-semibold" style={{ color: 'var(--ws-fg-muted)' }}>{app.plan}</span>
                        </p>
                        {app.error && (
                          <p className="text-xs mt-2 flex items-center gap-1.5" style={{ color: 'var(--ws-warn)' }}>
                            <AlertTriangle className="w-3.5 h-3.5 shrink-0" /> {app.error}
                          </p>
                        )}
                        <div className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold" style={{ color: canOpen ? 'var(--ws-accent)' : 'var(--ws-fg-subtle)' }}>
                          {canOpen ? (
                            <>Open application <ExternalLink className="w-3.5 h-3.5" /></>
                          ) : (
                            <>Unavailable <AlertTriangle className="w-3.5 h-3.5" /></>
                          )}
                        </div>
                      </>
                    );

                    if (!canOpen) {
                      return (
                        <div key={app.id} className="ws-card p-5 opacity-75">
                          {content}
                        </div>
                      );
                    }

                    return (
                      <Link
                        key={app.id}
                        href={app.href.startsWith('/') ? app.href : `/portal/open/${app.id}`}
                        className="ws-card ws-app-card p-5 block"
                      >
                        {content}
                      </Link>
                    );
                  })}
                </div>
              </section>

              {/* Integrations + activity */}
              <div className="grid lg:grid-cols-2 gap-4">
                <section className="ws-card p-5">
                  <div className="flex items-center justify-between mb-4">
                    <div>
                      <h3 className="text-sm font-semibold" style={{ color: 'var(--ws-fg)' }}>Connected systems</h3>
                      <p className="text-xs mt-0.5" style={{ color: 'var(--ws-fg-subtle)' }}>
                        {workspace.integrations.liveSynced ? 'Live-synced from ATS & HRMS' : 'Status mirror'}
                      </p>
                    </div>
                    <Link href="/portal/integrations" className="ws-btn">
                      Manage <ChevronRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                  {workspace.integrations.recent.length === 0 ? (
                    <div className="py-6 text-center">
                      <Puzzle className="w-8 h-8 mx-auto mb-2" style={{ color: 'var(--ws-fg-subtle)' }} />
                      <p className="text-xs leading-relaxed max-w-xs mx-auto" style={{ color: 'var(--ws-fg-muted)' }}>
                        No live connections yet. Configure providers inside ATS or HRMS â€” status syncs here automatically.
                      </p>
                    </div>
                  ) : (
                    <ul className="space-y-2">
                      {workspace.integrations.recent.map((item) => (
                        <li key={item.id} className="ws-list-row">
                          <span className="text-sm font-medium" style={{ color: 'var(--ws-fg)' }}>{item.name}</span>
                          <CheckCircle2 className="w-4 h-4" style={{ color: 'var(--ws-ok)' }} />
                        </li>
                      ))}
                    </ul>
                  )}
                  <p className="mt-4 text-[11px]" style={{ color: 'var(--ws-fg-subtle)' }}>
                    Candidates {fmt(workspace.metrics.candidates)} Â· Employees {fmt(workspace.metrics.employees)}
                  </p>
                </section>

                <section className="ws-card p-5">
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-2">
                      <Activity className="w-4 h-4" style={{ color: 'var(--ws-accent)' }} />
                      <div>
                        <h3 className="text-sm font-semibold" style={{ color: 'var(--ws-fg)' }}>Recent activity</h3>
                        <p className="text-xs mt-0.5" style={{ color: 'var(--ws-fg-subtle)' }}>Integration & workspace events</p>
                      </div>
                    </div>
                  </div>
                  {workspace.activity.length === 0 ? (
                    <p className="text-xs leading-relaxed py-6 text-center" style={{ color: 'var(--ws-fg-muted)' }}>
                      Activity appears after you connect systems or change workspace settings.
                    </p>
                  ) : (
                    <ul className="space-y-2">
                      {workspace.activity.map((item) => (
                        <li key={item.id} className="ws-list-row items-start">
                          <span className="text-sm capitalize flex-1 min-w-0" style={{ color: 'var(--ws-fg-muted)' }}>
                            {item.label}
                          </span>
                          <span className="text-[11px] whitespace-nowrap" style={{ color: 'var(--ws-fg-subtle)' }}>
                            {new Date(item.at).toLocaleString()}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
              </div>

              {/* Team snapshot */}
              {workspace.members?.length > 0 && (
                <section className="ws-card overflow-hidden">
                  <div className="ws-panel-head">
                    <div>
                      <h3 className="text-sm font-semibold" style={{ color: 'var(--ws-fg)' }}>Team snapshot</h3>
                      <p className="text-xs mt-0.5" style={{ color: 'var(--ws-fg-subtle)' }}>
                        Members on this workspace portal
                      </p>
                    </div>
                    <Link href="/portal/settings/enterprise?tab=team" className="ws-btn">
                      Manage team <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                  <div className="divide-y" style={{ borderColor: 'var(--ws-border)' }}>
                    {workspace.members.slice(0, 6).map((m) => (
                      <div key={m.id} className="ws-list-row px-5">
                        <div className="ws-avatar">{initials(m.name || m.email)}</div>
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-medium truncate" style={{ color: 'var(--ws-fg)' }}>{m.name || 'Member'}</p>
                          <p className="text-xs truncate" style={{ color: 'var(--ws-fg-subtle)' }}>{m.email}</p>
                        </div>
                        <span className="ws-badge">{m.role}</span>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* Administration */}
              <section>
                <div className="mb-3">
                  <p className="ws-kicker">Administration</p>
                  <h3 className="text-lg font-semibold tracking-tight" style={{ color: 'var(--ws-fg)' }}>
                    Workspace controls
                  </h3>
                </div>
                <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  {adminLinks.map((item) => (
                    <Link key={item.label} href={item.href} className="ws-quick-action">
                      <div className="ws-icon-tile">
                        <item.icon className="w-4 h-4" style={{ color: 'var(--ws-accent-strong)' }} />
                      </div>
                      <div className="min-w-0 text-left">
                        <p className="text-sm font-semibold" style={{ color: 'var(--ws-fg)' }}>{item.label}</p>
                        <p className="text-[11px]" style={{ color: 'var(--ws-fg-subtle)' }}>{item.desc}</p>
                      </div>
                      <ChevronRight className="w-4 h-4 shrink-0 ml-auto" style={{ color: 'var(--ws-fg-subtle)' }} />
                    </Link>
                  ))}
                </div>
              </section>

              <p className="text-[11px] text-center pt-2 pb-2" style={{ color: 'var(--ws-fg-subtle)' }}>
                {workspace.tenant.slug} Â· Plan {workspace.plan.display}
                {workspace.tenant.isSuspended ? ' Â· Suspended' : ' Â· Active'}
              </p>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
