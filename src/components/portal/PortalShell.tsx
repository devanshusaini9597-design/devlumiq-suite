'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  Layers,
  LogOut,
  LayoutDashboard,
  Puzzle,
  Shield,
  CreditCard,
  BarChart3,
  Menu,
  PanelLeftClose,
  RefreshCw,
  X,
} from 'lucide-react';
import { EntConfirmModal, EntSkeleton } from '@/components/enterprise/EntKit';
import { OpsThemeProvider, OpsThemeToggle } from '@/components/ops/OpsTheme';
import PortalHelpTour from '@/components/portal/PortalHelpTour';
import { usePortalT } from '@/lib/portal-i18n';
import { PRODUCT_NAME } from '@/lib/product';

export interface PortalSession {
  id: string;
  email: string;
  name: string;
  role: string;
  tenantId: string | null;
  tenantName: string | null;
}

const NAV = [
  { href: '/portal', label: 'Overview', hint: 'Apps, users, and status', icon: LayoutDashboard, kind: 'exact' as const, tour: 'portal-overview' },
  { href: '/portal/integrations', label: 'Integrations', hint: 'Connected systems', icon: Puzzle, kind: 'prefix' as const, tour: 'portal-integrations' },
  { href: '/portal/settings/enterprise?tab=team', label: 'Security', hint: 'Team, identity, sessions, audit', icon: Shield, kind: 'settings' as const, tour: 'portal-security' },
  { href: '/portal/billing', label: 'Billing', hint: 'Plan and seats', icon: CreditCard, kind: 'billing' as const, tour: 'portal-billing' },
  { href: '/portal/analytics', label: 'Analytics', hint: 'Usage and health', icon: BarChart3, kind: 'prefix' as const, tour: 'portal-analytics' },
];

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('') || 'WS';
}

let sessionCache: PortalSession | null = null;

type PortalMeta = {
  title: string;
  subtitle?: string;
  actions?: ReactNode;
  healthLabel?: string;
  healthTone?: 'ok' | 'warn' | 'danger' | 'muted';
  refreshing?: boolean;
  onRefresh?: () => void;
};

type PortalCtxValue = {
  session: PortalSession;
  logout: () => Promise<void>;
  navigating: boolean;
  setMeta: (meta: PortalMeta) => void;
};

const PortalCtx = createContext<PortalCtxValue | null>(null);

export function usePortal() {
  const ctx = useContext(PortalCtx);
  if (!ctx) throw new Error('usePortal must be used inside PortalFrame');
  return ctx;
}

export function usePortalPage(title: string, subtitle?: string) {
  const { setMeta } = usePortal();
  useEffect(() => {
    setMeta({
      title,
      subtitle,
      healthLabel: undefined,
      healthTone: undefined,
      refreshing: false,
      onRefresh: undefined,
      actions: undefined,
    });
  }, [title, subtitle, setMeta]);
}

export function usePortalSession() {
  const router = useRouter();
  const [session, setSession] = useState<PortalSession | null>(sessionCache);
  const [loading, setLoading] = useState(!sessionCache);

  useEffect(() => {
    const ctrl = new AbortController();
    const timer = window.setTimeout(() => ctrl.abort(), 12000);
    fetch('/api/platform/session', { cache: 'no-store', signal: ctrl.signal })
      .then((r) => r.json())
      .then((data) => {
        if (!data.authenticated) {
          sessionCache = null;
          router.replace('/login?redirect=/portal');
          return;
        }
        if (data.user.role === 'SUPER_ADMIN' && !data.user.tenantId) {
          router.replace('/super-admin');
          return;
        }
        if (data.user.mustChangePassword) {
          router.replace('/portal/change-password');
          return;
        }
        const next = {
          id: data.user.id,
          email: data.user.email,
          name: data.user.name,
          role: data.user.role,
          tenantId: data.user.tenantId ?? null,
          tenantName: data.user.tenantName ?? null,
        };
        sessionCache = next;
        setSession(next);
      })
      .catch(() => {
        if (!sessionCache) router.replace('/login?redirect=/portal');
      })
      .finally(() => {
        window.clearTimeout(timer);
        setLoading(false);
      });
    return () => {
      window.clearTimeout(timer);
      ctrl.abort();
    };
  }, [router]);

  const logout = useCallback(async () => {
    sessionCache = null;
    await fetch('/api/platform/logout', { method: 'POST' });
    router.replace('/login');
  }, [router]);

  return { session, loading, logout };
}

function navActive(pathname: string, search: string, item: (typeof NAV)[number]) {
  if (item.kind === 'exact') return pathname === '/portal';
  if (item.kind === 'prefix') {
    const base = item.href.split('?')[0];
    return pathname === base || pathname.startsWith(base + '/');
  }
  if (item.kind === 'billing') {
    return pathname === '/portal/billing' || pathname.startsWith('/portal/billing/');
  }
  if (item.kind === 'settings') {
    return pathname.startsWith('/portal/settings');
  }
  return false;
}

export function PortalShell({
  title,
  subtitle,
  children,
  session,
  onLogout,
  actions,
  navigating = false,
  healthLabel,
  healthTone = 'ok',
  refreshing = false,
  onRefresh,
}: {
  title: string;
  subtitle?: string;
  children: ReactNode;
  session: PortalSession;
  onLogout: () => void;
  actions?: ReactNode;
  navigating?: boolean;
  healthLabel?: string;
  healthTone?: 'ok' | 'warn' | 'danger' | 'muted';
  refreshing?: boolean;
  onRefresh?: () => void;
}) {
  const pathname = usePathname() || '/portal';
  const bare = pathname === '/portal';
  const [search, setSearch] = useState('');
  const [navOpen, setNavOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [logoutOpen, setLogoutOpen] = useState(false);
  const [logoutBusy, setLogoutBusy] = useState(false);
  const pt = usePortalT();

  useEffect(() => {
    if (typeof window !== 'undefined') {
      setSearch(window.location.search || '');
    }
  }, [pathname]);

  const active = NAV.find((item) => navActive(pathname, search, item));

  const requestLogout = () => setLogoutOpen(true);
  const confirmLogout = async () => {
    setLogoutBusy(true);
    try {
      await Promise.resolve(onLogout());
    } finally {
      setLogoutBusy(false);
      setLogoutOpen(false);
    }
  };

  return (
    <div className={`ops-layout ws-ops ${sidebarCollapsed ? 'is-collapsed' : ''}`}>
      <EntConfirmModal
        open={logoutOpen}
        title="Sign out"
        body="End your workspace session and return to the sign-in page?"
        confirmLabel="Sign out"
        cancelLabel="Stay signed in"
        tone="default"
        busy={logoutBusy}
        variant="ops"
        onCancel={() => !logoutBusy && setLogoutOpen(false)}
        onConfirm={() => void confirmLogout()}
      />
      {navOpen && (
        <button
          type="button"
          className="ops-sidebar-backdrop lg:hidden"
          aria-label="Close navigation"
          onClick={() => setNavOpen(false)}
        />
      )}

      <aside className={`ops-sidebar ${navOpen ? 'is-open' : ''}`} aria-label="Workspace navigation">
        <div className="ops-sidebar-brand">
          <Link href="/portal" className="ops-brand-mark shrink-0" aria-label={pt('shell.home')}>
            <Layers className="w-4 h-4" style={{ color: 'var(--ops-accent)' }} />
          </Link>
          {!sidebarCollapsed && (
            <div className="min-w-0">
              <p className="text-sm font-semibold tracking-tight" style={{ color: 'var(--ops-fg)' }}>
                {PRODUCT_NAME}
              </p>
              <p className="text-[11px] truncate" style={{ color: 'var(--ops-fg-subtle)' }}>
                {session.tenantName || 'Workspace'}
              </p>
            </div>
          )}
          <button
            type="button"
            className="ops-icon-btn hidden lg:inline-flex ml-auto"
            onClick={() => setSidebarCollapsed((v) => !v)}
            aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            <PanelLeftClose className={`w-3.5 h-3.5 transition-transform ${sidebarCollapsed ? 'rotate-180' : ''}`} />
          </button>
        </div>

        <nav className="ops-sidebar-nav">
          {NAV.map((item) => {
            const Icon = item.icon;
            const isActive = navActive(pathname, search, item);
            return (
              <Link
                key={item.href}
                href={item.href}
                title={sidebarCollapsed ? item.label : undefined}
                data-tour={item.tour}
                className={`ops-nav-item ${isActive ? 'is-active' : ''}`}
                onClick={() => setNavOpen(false)}
              >
                <span className="ops-icon-tile" style={{ width: '1.9rem', height: '1.9rem' }}>
                  <Icon
                    className="w-3.5 h-3.5"
                    style={{ color: isActive ? 'var(--ops-accent-strong)' : 'var(--ops-fg-muted)' }}
                  />
                </span>
                {!sidebarCollapsed && (
                  <span className="ops-nav-copy">
                    <strong>{item.label}</strong>
                    <em>{item.hint}</em>
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        <div className="ops-sidebar-footer">
          {!sidebarCollapsed && (
            <div className="ops-operator-card">
              <div className="ops-avatar">{initials(session.name || session.email)}</div>
              <div className="min-w-0">
                <p className="text-xs font-semibold truncate" style={{ color: 'var(--ops-fg)' }}>
                  {session.name || 'Member'}
                </p>
                <p className="text-[10px] truncate" style={{ color: 'var(--ops-fg-subtle)' }}>
                  {session.email}
                </p>
              </div>
            </div>
          )}
          <div className={`flex items-center gap-1.5 ${sidebarCollapsed ? 'flex-col' : ''}`}>
            <OpsThemeToggle />
            {onRefresh && (
              <button type="button" onClick={onRefresh} className="ops-icon-btn" aria-label="Refresh data">
                <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
              </button>
            )}
            <button type="button" onClick={requestLogout} className="ops-icon-btn" aria-label="Sign out">
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </aside>

      <div className="ops-main">
        <header className="ops-topbar">
          <div className={`ws-ajax-bar ${navigating ? 'is-on' : ''}`} aria-hidden>
            <span />
          </div>
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              className="ops-icon-btn lg:hidden"
              onClick={() => setNavOpen(true)}
              aria-label="Open navigation"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="text-sm sm:text-base font-semibold tracking-tight" style={{ color: 'var(--ops-fg)' }}>
                  {title || active?.label || 'Workspace'}
                </h1>
                {healthLabel && (
                  <span className={`ops-badge ${healthTone === 'ok' ? 'ops-badge-ok' : healthTone === 'warn' ? 'ops-badge-warn' : healthTone === 'danger' ? 'ops-badge-danger' : 'ops-badge-accent'} hidden sm:inline-flex`}>
                    <span className={`ops-live-dot ${healthTone === 'warn' ? 'is-warn' : healthTone === 'danger' ? 'is-danger' : ''}`} />
                    {healthLabel}
                  </span>
                )}
              </div>
              <p className="text-xs mt-0.5 leading-snug break-words" style={{ color: 'var(--ops-fg-subtle)' }}>
                {refreshing ? 'Refreshing…' : subtitle || `${session.tenantName || 'Workspace'} · ${session.email}`}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            {actions}
            {onRefresh && (
              <button type="button" onClick={onRefresh} className="ops-icon-btn" aria-label="Refresh">
                <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
              </button>
            )}
            <button type="button" onClick={requestLogout} className="ops-btn hidden sm:inline-flex">
              <LogOut className="w-3.5 h-3.5" /> Sign out
            </button>
          </div>
        </header>

        <main className={`ops-content ${bare ? '' : ''}`}>
          {!bare && (
            <div className="mb-6">
              <h2 className="text-xl sm:text-2xl font-semibold tracking-tight" style={{ color: 'var(--ops-fg)' }}>
                {title}
              </h2>
              {subtitle && (
                <p className="mt-1.5 text-sm max-w-2xl leading-relaxed" style={{ color: 'var(--ops-fg-muted)' }}>
                  {subtitle}
                </p>
              )}
            </div>
          )}
          {children}
        </main>
      </div>
    </div>
  );
}

export function PortalLoading() {
  return <PortalChromeLoading />;
}

function PortalChromeLoading() {
  return (
    <OpsThemeProvider>
      <div className="ops-layout">
        <aside className="ops-sidebar is-open" aria-hidden>
          <div className="ops-sidebar-brand">
            <div className="ops-brand-mark">
              <Layers className="w-4 h-4" style={{ color: 'var(--ops-accent)' }} />
            </div>
            <div>
              <p className="text-sm font-semibold" style={{ color: 'var(--ops-fg)' }}>{PRODUCT_NAME}</p>
              <p className="text-[11px]" style={{ color: 'var(--ops-fg-subtle)' }}>Workspace</p>
            </div>
          </div>
        </aside>
        <div className="ops-main">
          <header className="ops-topbar">
            <div>
              <h1 className="text-sm font-semibold" style={{ color: 'var(--ops-fg)' }}>Workspace</h1>
              <p className="text-xs" style={{ color: 'var(--ops-fg-subtle)' }}>Loading…</p>
            </div>
          </header>
          <main className="ops-content">
            <div className="ops-card p-5">
              <EntSkeleton rows={8} />
            </div>
          </main>
        </div>
      </div>
    </OpsThemeProvider>
  );
}

export function PortalFrame({ children }: { children: ReactNode }) {
  const { session, loading, logout } = usePortalSession();
  const pathname = usePathname() || '/portal';
  const [meta, setMeta] = useState<PortalMeta>({ title: 'Workspace' });
  const [navigating, setNavigating] = useState(false);
  const setMetaStable = useCallback((next: PortalMeta) => {
    setMeta((prev) => ({ ...prev, ...next }));
  }, []);

  useEffect(() => {
    setNavigating(false);
  }, [pathname]);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const a = (e.target as HTMLElement | null)?.closest?.('a');
      if (!a) return;
      const href = a.getAttribute('href');
      if (!href || href.startsWith('#') || a.getAttribute('target') === '_blank') return;
      if (
        href.startsWith('/portal') &&
        !href.startsWith('/portal/open') &&
        !href.startsWith('/portal/change-password')
      ) {
        setNavigating(true);
      }
    };
    document.addEventListener('click', onClick, true);
    return () => document.removeEventListener('click', onClick, true);
  }, []);

  const value = useMemo(
    () =>
      session
        ? { session, logout, navigating, setMeta: setMetaStable }
        : null,
    [session, logout, navigating, setMetaStable],
  );

  if (loading && !session) return <PortalChromeLoading />;
  if (!session || !value) return <PortalChromeLoading />;

  return (
    <OpsThemeProvider>
      <PortalCtx.Provider value={value}>
        <PortalShell
          title={meta.title}
          subtitle={meta.subtitle}
          session={session}
          onLogout={logout}
          actions={meta.actions}
          navigating={navigating}
          healthLabel={meta.healthLabel}
          healthTone={meta.healthTone}
          refreshing={meta.refreshing}
          onRefresh={meta.onRefresh}
        >
          {children}
        </PortalShell>
        <PortalHelpTour />
      </PortalCtx.Provider>
    </OpsThemeProvider>
  );
}

export function PortalNoticeModal({
  open,
  title,
  body,
  onClose,
  link,
  linkHint,
}: {
  open: boolean;
  title: string;
  body: string;
  onClose: () => void;
  link?: string;
  linkHint?: string;
}) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center p-4">
      <div className="absolute inset-0" style={{ background: 'var(--ops-overlay)' }} onClick={onClose} />
      <div className="ops-card relative w-full max-w-md p-5" style={{ background: 'var(--ops-bg-solid)' }}>
        <div className="flex items-start justify-between gap-3 mb-2">
          <h3 className="text-base font-semibold" style={{ color: 'var(--ops-fg)' }}>{title}</h3>
          <button type="button" className="ops-icon-btn" onClick={onClose} aria-label="Close">
            <X className="w-4 h-4" />
          </button>
        </div>
        <p className="text-sm leading-relaxed" style={{ color: 'var(--ops-fg-muted)' }}>{body}</p>
        {link && (
          <div
            className="mt-4 rounded-xl border p-3"
            style={{ borderColor: 'var(--ops-border)', background: 'var(--ops-bg-muted)' }}
          >
            {linkHint && (
              <p className="text-[11px] mb-2" style={{ color: 'var(--ops-fg-subtle)' }}>{linkHint}</p>
            )}
            <p className="text-xs break-all font-mono leading-relaxed" style={{ color: 'var(--ops-accent)' }}>
              {link}
            </p>
            <button
              type="button"
              className="mt-3 text-xs font-semibold underline"
              style={{ color: 'var(--ops-fg)' }}
              onClick={() => {
                void navigator.clipboard?.writeText(link).catch(() => undefined);
              }}
            >
              Copy activation link
            </button>
          </div>
        )}
        <div className="mt-5 flex justify-end">
          <button type="button" onClick={onClose} className="ops-btn ops-btn-primary">
            Continue
          </button>
        </div>
      </div>
    </div>
  );
}

export function PortalApiKeyModal({
  open,
  integrationName,
  value,
  onChange,
  onCancel,
  onSubmit,
  busy,
}: {
  open: boolean;
  integrationName: string;
  value: string;
  onChange: (v: string) => void;
  onCancel: () => void;
  onSubmit: () => void;
  busy?: boolean;
}) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center p-4">
      <div className="absolute inset-0" style={{ background: 'var(--ops-overlay)' }} onClick={onCancel} />
      <div className="ops-card relative w-full max-w-md p-5" style={{ background: 'var(--ops-bg-solid)' }}>
        <h3 className="text-base font-semibold" style={{ color: 'var(--ops-fg)' }}>
          Connect {integrationName}
        </h3>
        <p className="mt-2 text-sm leading-relaxed" style={{ color: 'var(--ops-fg-muted)' }}>
          Paste the API key from your {integrationName} account. Keys are stored for this workspace only.
        </p>
        <input
          type="password"
          autoFocus
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="API key"
          className="ops-field w-full mt-4"
        />
        <div className="mt-5 flex justify-end gap-2">
          <button type="button" onClick={onCancel} className="ops-btn">
            Cancel
          </button>
          <button
            type="button"
            disabled={busy || !value.trim()}
            onClick={onSubmit}
            className="ops-btn ops-btn-primary"
          >
            {busy ? 'Connecting…' : 'Connect'}
          </button>
        </div>
      </div>
    </div>
  );
}
