'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState, type ReactNode } from 'react';
import {
  Layers,
  LogOut,
  ChevronLeft,
  LayoutDashboard,
  Puzzle,
  Shield,
  CreditCard,
  BarChart3,
  Menu,
  X,
} from 'lucide-react';
import { EntEnvBadge, EntSkeleton } from '@/components/enterprise/EntKit';
import { usePortalT } from '@/lib/portal-i18n';

export interface PortalSession {
  id: string;
  email: string;
  name: string;
  role: string;
  tenantId: string | null;
  tenantName: string | null;
}

const NAV = [
  { href: '/portal', labelKey: 'nav.overview', icon: LayoutDashboard, kind: 'exact' as const },
  { href: '/portal/integrations', labelKey: 'nav.integrations', icon: Puzzle, kind: 'prefix' as const },
  { href: '/portal/settings/enterprise?tab=team', labelKey: 'nav.security', icon: Shield, kind: 'settings' as const },
  { href: '/portal/settings/enterprise?tab=billing', labelKey: 'nav.billing', icon: CreditCard, kind: 'billing' as const },
  { href: '/portal/analytics', labelKey: 'nav.analytics', icon: BarChart3, kind: 'prefix' as const },
];

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('') || 'WS';
}

export function usePortalSession() {
  const router = useRouter();
  const [session, setSession] = useState<PortalSession | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/platform/session')
      .then((r) => r.json())
      .then((data) => {
        if (!data.authenticated) {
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
        setSession({
          id: data.user.id,
          email: data.user.email,
          name: data.user.name,
          role: data.user.role,
          tenantId: data.user.tenantId ?? null,
          tenantName: data.user.tenantName ?? null,
        });
      })
      .catch(() => router.replace('/login?redirect=/portal'))
      .finally(() => setLoading(false));
  }, [router]);

  const logout = async () => {
    await fetch('/api/platform/logout', { method: 'POST' });
    router.replace('/login');
  };

  return { session, loading, logout };
}

function navActive(pathname: string, search: string, item: (typeof NAV)[number]) {
  if (item.kind === 'exact') return pathname === '/portal';
  if (item.kind === 'prefix') {
    const base = item.href.split('?')[0];
    return pathname === base || pathname.startsWith(base + '/');
  }
  if (item.kind === 'billing') {
    return pathname.startsWith('/portal/settings') && search.includes('tab=billing');
  }
  if (item.kind === 'settings') {
    if (!pathname.startsWith('/portal/settings')) return false;
    return !search.includes('tab=billing');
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
}: {
  title: string;
  subtitle?: string;
  children: ReactNode;
  session: PortalSession;
  onLogout: () => void;
  actions?: ReactNode;
}) {
  const pathname = usePathname() || '/portal';
  const [search, setSearch] = useState('');
  const [navOpen, setNavOpen] = useState(false);
  const [host, setHost] = useState<string | null>(null);
  const pt = usePortalT();

  useEffect(() => {
    if (typeof window !== 'undefined') {
      setSearch(window.location.search || '');
      setHost(window.location.hostname || null);
    }
  }, [pathname]);

  return (
    <div className="ws-shell" data-ws-theme="dark">
      {navOpen && (
        <button
          type="button"
          className="ws-nav-backdrop lg:hidden"
          aria-label="Close menu"
          onClick={() => setNavOpen(false)}
        />
      )}

      <aside className={`ws-sidebar ${navOpen ? 'is-open' : ''}`} aria-label="Workspace navigation">
        <div className="ws-sidebar-brand">
          <Link href="/portal" className="ws-brand-mark shrink-0" aria-label={pt('shell.home')}>
            <Layers className="w-4 h-4" style={{ color: 'var(--ws-accent)' }} />
          </Link>
          <div className="min-w-0">
            <p className="text-sm font-semibold tracking-tight truncate" style={{ color: 'var(--ws-fg)' }}>
              {pt('shell.workspace')}
            </p>
            <p className="text-[11px] truncate" style={{ color: 'var(--ws-fg-subtle)' }}>
              {session.tenantName || 'DevLumiq Suite'}
            </p>
            <div className="mt-1.5">
              <EntEnvBadge variant="ws" host={host} />
            </div>
          </div>
        </div>

        <nav className="ws-sidebar-nav">
          {NAV.map((item) => {
            const Icon = item.icon;
            const active = navActive(pathname, search, item);
            return (
              <Link
                key={item.labelKey}
                href={item.href}
                className={`ws-nav-item ${active ? 'is-active' : ''}`}
                onClick={() => setNavOpen(false)}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="text-sm font-semibold">{pt(item.labelKey)}</span>
              </Link>
            );
          })}
        </nav>

        <div className="ws-sidebar-footer">
          <div className="ws-user-card">
            <div className="ws-avatar">{initials(session.name || session.email)}</div>
            <div className="min-w-0">
              <p className="text-xs font-semibold truncate" style={{ color: 'var(--ws-fg)' }}>
                {session.name || pt('shell.member')}
              </p>
              <p className="text-[10px] truncate" style={{ color: 'var(--ws-fg-subtle)' }}>
                {session.email}
              </p>
            </div>
          </div>
          <button type="button" onClick={onLogout} className="ws-btn w-full justify-center">
            <LogOut className="w-3.5 h-3.5" /> {pt('shell.signOut')}
          </button>
        </div>
      </aside>

      <div className="ws-main">
        <header className="ws-topbar">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              className="ws-icon-btn lg:hidden"
              onClick={() => setNavOpen(true)}
              aria-label="Open navigation"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="min-w-0">
              <h1 className="text-sm sm:text-base font-semibold tracking-tight" style={{ color: 'var(--ws-fg)' }}>
                {title}
              </h1>
              <p className="text-xs truncate mt-0.5" style={{ color: 'var(--ws-fg-subtle)' }}>
                {subtitle || `${session.tenantName || 'Workspace'} · ${session.email}`}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            {actions}
            <Link href="/portal" className="ws-btn hidden sm:inline-flex">
              <ChevronLeft className="w-3.5 h-3.5" /> {pt('nav.overview')}
            </Link>
            <button type="button" onClick={onLogout} className="ws-btn">
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Sign out</span>
            </button>
          </div>
        </header>

        <main className="ws-content">
          <div className="mb-6">
            <Link
              href="/portal"
              className="inline-flex items-center gap-1 text-xs font-semibold mb-3 hover:opacity-90"
              style={{ color: 'var(--ws-fg-subtle)' }}
            >
              <ChevronLeft className="w-3.5 h-3.5" /> Workspace overview
            </Link>
            <h2 className="text-xl sm:text-2xl font-semibold tracking-tight" style={{ color: 'var(--ws-fg)' }}>
              {title}
            </h2>
            {subtitle && (
              <p className="mt-1.5 text-sm max-w-2xl leading-relaxed" style={{ color: 'var(--ws-fg-muted)' }}>
                {subtitle}
              </p>
            )}
          </div>
          {children}
        </main>
      </div>
    </div>
  );
}

export function PortalLoading() {
  const pt = usePortalT();
  return (
    <div className="ws-shell" data-ws-theme="dark">
      <div className="ws-loading w-full max-w-md px-4">
        <EntSkeleton rows={6} />
        <p className="text-sm mt-3 text-center" style={{ color: 'var(--ws-fg-subtle)' }}>
          {pt('shell.loading')}
        </p>
      </div>
    </div>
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
      <div className="absolute inset-0" style={{ background: 'var(--ws-overlay)' }} onClick={onClose} />
      <div className="ws-modal relative w-full max-w-md p-5">
        <div className="flex items-start justify-between gap-3 mb-2">
          <h3 className="text-base font-semibold" style={{ color: 'var(--ws-fg)' }}>{title}</h3>
          <button type="button" className="ws-icon-btn" onClick={onClose} aria-label="Close">
            <X className="w-4 h-4" />
          </button>
        </div>
        <p className="text-sm leading-relaxed" style={{ color: 'var(--ws-fg-muted)' }}>{body}</p>
        {link && (
          <div
            className="mt-4 rounded-xl border p-3"
            style={{ borderColor: 'var(--ws-border)', background: 'var(--ws-bg-muted)' }}
          >
            {linkHint && (
              <p className="text-[11px] mb-2" style={{ color: 'var(--ws-fg-subtle)' }}>{linkHint}</p>
            )}
            <p className="text-xs break-all font-mono leading-relaxed" style={{ color: 'var(--ws-accent)' }}>
              {link}
            </p>
            <button
              type="button"
              className="mt-3 text-xs font-semibold underline"
              style={{ color: 'var(--ws-fg)' }}
              onClick={() => {
                void navigator.clipboard?.writeText(link).catch(() => undefined);
              }}
            >
              Copy activation link
            </button>
          </div>
        )}
        <div className="mt-5 flex justify-end">
          <button type="button" onClick={onClose} className="ws-btn ws-btn-primary">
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
      <div className="absolute inset-0" style={{ background: 'var(--ws-overlay)' }} onClick={onCancel} />
      <div className="ws-modal relative w-full max-w-md p-5">
        <h3 className="text-base font-semibold" style={{ color: 'var(--ws-fg)' }}>
          Connect {integrationName}
        </h3>
        <p className="mt-2 text-sm leading-relaxed" style={{ color: 'var(--ws-fg-muted)' }}>
          Paste the API key from your {integrationName} account. Keys are stored for this workspace only.
        </p>
        <input
          type="password"
          autoFocus
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="API key"
          className="ws-input w-full mt-4"
        />
        <div className="mt-5 flex justify-end gap-2">
          <button type="button" onClick={onCancel} className="ws-btn">
            Cancel
          </button>
          <button
            type="button"
            disabled={busy || !value.trim()}
            onClick={onSubmit}
            className="ws-btn ws-btn-primary"
          >
            {busy ? 'Connecting…' : 'Connect'}
          </button>
        </div>
      </div>
    </div>
  );
}