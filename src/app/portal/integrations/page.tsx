'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { ExternalLink, Plug, RefreshCw, Search } from 'lucide-react';
import {
  PortalLoading,
  PortalNoticeModal,
  PortalShell,
  usePortalSession,
} from '@/components/portal/PortalShell';
import { EntEmpty, EntSkeleton } from '@/components/enterprise/EntKit';
import { usePortalT } from '@/lib/portal-i18n';

interface AppConnection {
  app: 'ATS' | 'HRMS';
  status: 'connected' | 'disconnected' | 'error';
  enabled: boolean;
  hasToken: boolean;
  updatedAt: string | null;
  configureUrl: string;
}

interface HubItem {
  id: string;
  name: string;
  description: string;
  category: string;
  website?: string;
  status: string;
  connected: boolean;
  providerKey: string;
  apps: Array<'ATS' | 'HRMS'>;
  connections: AppConnection[];
  primaryConfigureUrl: string | null;
}

const CATEGORY_LABELS: Record<string, string> = {
  job_board: 'Job boards',
  calendar: 'Calendar',
  communication: 'Communication',
  background_check: 'Background checks',
  assessment: 'Assessments',
  payroll: 'Payroll',
  accounting: 'Accounting',
  storage: 'Storage',
  analytics: 'Analytics & automation',
};

export default function IntegrationsPage() {
  const { session, loading: sessionLoading, logout } = usePortalSession();
  const pt = usePortalT();
  const [integrations, setIntegrations] = useState<HubItem[]>([]);
  const [connectedCount, setConnectedCount] = useState(0);
  const [liveSynced, setLiveSynced] = useState(false);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [category, setCategory] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'all' | 'connected' | 'available'>('all');
  const [notice, setNotice] = useState<{ title: string; body: string } | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/platform/integrations');
      const data = await res.json();
      if (!res.ok) {
        setNotice({
          title: 'Unable to load integrations',
          body: data.error || 'Please refresh and try again.',
        });
        return;
      }
      setIntegrations(data.integrations || []);
      setConnectedCount(data.connectedCount || 0);
      setLiveSynced(!!data.liveSynced);
    } catch {
      setNotice({
        title: 'Unable to load integrations',
        body: 'The integrations hub could not be reached.',
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (session) void load();
  }, [session, load]);

  const refresh = async () => {
    setSyncing(true);
    try {
      await fetch('/api/platform/integrations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'refresh' }),
      });
      await load();
    } finally {
      setSyncing(false);
    }
  };

  const categories = useMemo(() => {
    const set = new Set(integrations.map((i) => i.category));
    return Array.from(set);
  }, [integrations]);

  const filtered = integrations.filter((i) => {
    if (category && i.category !== category) return false;
    if (filter === 'connected' && !i.connected) return false;
    if (filter === 'available' && i.connected) return false;
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return i.name.toLowerCase().includes(q) || i.description.toLowerCase().includes(q);
  });

  if (sessionLoading || !session) return <PortalLoading />;

  const chip = (active: boolean) => (active ? 'ws-btn ws-btn-primary' : 'ws-btn');

  return (
    <PortalShell
      title={pt('integrations.title')}
      subtitle={pt('integrations.subtitle')}
      session={session}
      onLogout={logout}
      actions={
        <button type="button" onClick={() => void refresh()} disabled={syncing} className="ws-btn">
          <RefreshCw className={`w-3.5 h-3.5 ${syncing ? 'animate-spin' : ''}`} />
          Sync status
        </button>
      }
    >
      <PortalNoticeModal
        open={!!notice}
        title={notice?.title || ''}
        body={notice?.body || ''}
        onClose={() => setNotice(null)}
      />

      <div className="mb-5 flex flex-wrap items-center gap-3 text-xs" style={{ color: 'var(--ws-fg-subtle)' }}>
        <span className={`ws-status-pill ${liveSynced ? 'ws-status-ok' : 'ws-status-muted'}`}>
          {liveSynced ? 'Live from ATS / HRMS' : 'Cached status'}
        </span>
        <span>{connectedCount} connected</span>
      </div>

      <div className="flex flex-col lg:flex-row gap-3 mb-6">
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -trany-1/2" style={{ color: 'var(--ws-fg-subtle)' }} />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search integrations…"
            className="ws-input !pl-10"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          {(['all', 'connected', 'available'] as const).map((f) => (
            <button key={f} type="button" onClick={() => setFilter(f)} className={`${chip(filter === f)} capitalize`}>
              {f}
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap gap-2 mb-6">
        <button type="button" onClick={() => setCategory(null)} className={chip(!category)}>
          All categories
        </button>
        {categories.map((c) => (
          <button key={c} type="button" onClick={() => setCategory(c)} className={chip(category === c)}>
            {CATEGORY_LABELS[c] || c}
          </button>
        ))}
      </div>

      {loading ? (
        <EntSkeleton rows={8} />
      ) : filtered.length === 0 ? (
        <div className="ws-card px-6 py-8">
          <EntEmpty
            icon={<Plug className="w-5 h-5" />}
            title="No integrations match"
            body="Try another category or clear filters. Connect systems from ATS or HRMS to populate this hub."
            action={
              <button type="button" className="ws-btn" onClick={() => setCategory(null)}>
                Clear filters
              </button>
            }
          />
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {filtered.map((item) => (
            <div key={item.id} className="ws-card p-4 flex flex-col">
              <div className="flex items-start justify-between gap-2 mb-3">
                <div>
                  <h3 className="text-sm font-semibold" style={{ color: 'var(--ws-fg)' }}>{item.name}</h3>
                  <p className="text-[11px] mt-0.5" style={{ color: 'var(--ws-fg-subtle)' }}>
                    {CATEGORY_LABELS[item.category] || item.category}
                    {' · '}
                    {item.apps.join(' + ')}
                  </p>
                </div>
                <span className={`ws-badge ${item.connected ? 'ws-badge-ok' : 'ws-badge-muted'}`}>
                  {item.connected ? 'Connected' : item.status === 'coming_soon' ? 'Soon' : 'Not connected'}
                </span>
              </div>
              <p className="text-xs leading-relaxed flex-1" style={{ color: 'var(--ws-fg-muted)' }}>
                {item.description}
              </p>

              <div className="mt-3 space-y-1.5">
                {item.connections.map((c) => (
                  <div key={c.app} className="ws-list-row text-[11px] !py-1.5">
                    <span style={{ color: 'var(--ws-fg-subtle)' }}>{c.app}</span>
                    <span
                      className="ml-auto font-semibold"
                      style={{ color: c.status === 'connected' ? 'var(--ws-ok)' : 'var(--ws-fg-subtle)' }}
                    >
                      {c.status === 'connected' ? 'Connected' : 'Not connected'}
                    </span>
                  </div>
                ))}
              </div>

              <div className="mt-4 flex items-center gap-2">
                {item.status === 'coming_soon' ? (
                  <button type="button" disabled className="ws-btn flex-1 justify-center opacity-60">
                    Coming soon
                  </button>
                ) : item.primaryConfigureUrl ? (
                  <a href={item.primaryConfigureUrl} className="ws-btn ws-btn-primary flex-1 justify-center">
                    {item.connected ? 'Manage in app' : 'Configure in app'}
                  </a>
                ) : null}
                {item.website && (
                  <a href={item.website} target="_blank" rel="noreferrer" className="ws-icon-btn" aria-label="Open website">
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </PortalShell>
  );
}
