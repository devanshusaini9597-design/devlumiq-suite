'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { ExternalLink, Plug, RefreshCw, Search } from 'lucide-react';
import {
  PortalNoticeModal,
  usePortal,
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

function prettyCategory(value: string) {
  return value.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

export default function IntegrationsPage() {
  const { setMeta } = usePortal();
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
  const [syncedAt, setSyncedAt] = useState<Date | null>(null);

  const categoryLabel = useCallback(
    (c: string) => pt(`integrations.cat.${c}`) !== `integrations.cat.${c}`
      ? pt(`integrations.cat.${c}`)
      : prettyCategory(c),
    [pt],
  );

  const load = useCallback(async (soft = false) => {
    if (!soft) setLoading(true);
    else setSyncing(true);
    try {
      const res = await fetch('/api/platform/integrations', { cache: 'no-store' });
      const data = await res.json();
      if (!res.ok) {
        setNotice({
          title: pt('integrations.loadErrorTitle'),
          body: data.error || pt('integrations.loadErrorBody'),
        });
        return;
      }
      setIntegrations(data.integrations || []);
      setConnectedCount(data.connectedCount || 0);
      setLiveSynced(!!data.liveSynced);
      setSyncedAt(new Date());
    } catch {
      setNotice({
        title: pt('integrations.loadErrorTitle'),
        body: pt('integrations.unreachableBody'),
      });
    } finally {
      setLoading(false);
      setSyncing(false);
    }
  }, [pt]);

  useEffect(() => {
    void load(false);
    const poll = window.setInterval(() => void load(true), 45_000);
    return () => window.clearInterval(poll);
  }, [load]);

  const refresh = useCallback(async () => {
    setSyncing(true);
    try {
      await fetch('/api/platform/integrations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'refresh' }),
      });
      await load(true);
    } finally {
      setSyncing(false);
    }
  }, [load]);

  useEffect(() => {
    setMeta({
      title: pt('integrations.title'),
      subtitle: syncedAt
        ? pt('integrations.subtitleUpdated', { time: syncedAt.toLocaleTimeString() })
        : pt('integrations.subtitleDefault'),
      healthLabel: liveSynced ? pt('integrations.live') : pt('integrations.cached'),
      healthTone: liveSynced ? 'ok' : 'warn',
      refreshing: syncing,
      onRefresh: () => void refresh(),
      actions: (
        <button type="button" onClick={() => void refresh()} disabled={syncing} className="ops-btn">
          <RefreshCw className={`w-3.5 h-3.5 ${syncing ? 'animate-spin' : ''}`} />
          <span className="hidden sm:inline">{pt('integrations.refresh')}</span>
        </button>
      ),
    });
  }, [setMeta, syncing, liveSynced, syncedAt, pt, refresh]);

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

  return (
    <>
      <PortalNoticeModal
        open={!!notice}
        title={notice?.title || ''}
        body={notice?.body || ''}
        onClose={() => setNotice(null)}
      />

      <div className="ops-card ops-card-static overflow-hidden mb-5" data-tour="portal-integrations">
        <div className="ops-dir-toolbar">
          <label className="relative flex-1 min-w-[12rem]">
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2" style={{ color: 'var(--ops-fg-subtle)' }} />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={pt('integrations.searchPlaceholder')}
              aria-label={pt('integrations.searchAria')}
              className="ops-search !pl-9"
            />
          </label>
          <div className="ops-seg">
            {(['all', 'connected', 'available'] as const).map((f) => (
              <button
                key={f}
                type="button"
                className={filter === f ? 'is-on' : ''}
                onClick={() => setFilter(f)}
              >
                {f === 'all'
                  ? pt('integrations.filterAll')
                  : f === 'connected'
                    ? pt('integrations.filterConnected')
                    : pt('integrations.filterAvailable')}
              </button>
            ))}
          </div>
        </div>
        <div className="px-4 py-3 flex flex-wrap items-center gap-2 border-t" style={{ borderColor: 'var(--ops-border)' }}>
          <span className={`ops-badge ${liveSynced ? 'ops-badge-ok' : 'ops-badge-accent'}`}>
            {liveSynced ? pt('integrations.liveFromApps') : pt('integrations.cachedStatus')}
          </span>
          <span className="text-xs break-words" style={{ color: 'var(--ops-fg-subtle)' }}>
            {pt('integrations.countLine', {
              connected: String(connectedCount),
              shown: String(filtered.length),
            })}
          </span>
          <div className="flex flex-wrap gap-1.5 w-full mt-1">
            <button type="button" onClick={() => setCategory(null)} className={`ops-btn ${!category ? 'ops-btn-primary' : ''}`}>
              {pt('integrations.allCategories')}
            </button>
            {categories.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setCategory(c)}
                className={`ops-btn ${category === c ? 'ops-btn-primary' : ''}`}
              >
                {categoryLabel(c)}
              </button>
            ))}
          </div>
        </div>
      </div>

      {loading ? (
        <div className="ops-card p-5">
          <EntSkeleton rows={8} />
        </div>
      ) : filtered.length === 0 ? (
        <div className="ops-card p-6">
          <EntEmpty
            icon={<Plug className="w-5 h-5" />}
            title={pt('integrations.emptyTitle')}
            body={pt('integrations.emptyBody')}
            action={
              <button type="button" className="ops-btn" onClick={() => setCategory(null)}>
                {pt('integrations.clearFilters')}
              </button>
            }
          />
        </div>
      ) : (
        <div className="ops-card ops-card-static overflow-hidden">
          <div className="ops-h-rail is-plain">
            <table className="ops-table" style={{ minWidth: '56rem' }}>
              <thead>
                <tr>
                  <th>{pt('integrations.col.integration')}</th>
                  <th>{pt('integrations.col.category')}</th>
                  <th>{pt('integrations.col.apps')}</th>
                  <th>{pt('integrations.col.ats')}</th>
                  <th>{pt('integrations.col.hrms')}</th>
                  <th>{pt('integrations.col.status')}</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {filtered.map((item) => {
                  const ats = item.connections.find((c) => c.app === 'ATS');
                  const hrms = item.connections.find((c) => c.app === 'HRMS');
                  const statusLabel = item.connected
                    ? pt('integrations.status.connected')
                    : item.status === 'coming_soon'
                      ? pt('integrations.status.comingSoon')
                      : pt('integrations.status.notConnected');
                  return (
                    <tr key={item.id}>
                      <td>
                        <p className="font-semibold break-words" style={{ color: 'var(--ops-fg)' }}>{item.name}</p>
                        <p className="text-[11px] mt-0.5 leading-snug break-words" style={{ color: 'var(--ops-fg-subtle)' }}>
                          {item.description}
                        </p>
                      </td>
                      <td>{categoryLabel(item.category)}</td>
                      <td>{item.apps.join(' · ')}</td>
                      <td>
                        <span className={`ops-badge ${ats?.status === 'connected' ? 'ops-badge-ok' : 'ops-badge-accent'}`}>
                          {ats?.status === 'connected' ? pt('integrations.on') : pt('integrations.off')}
                        </span>
                      </td>
                      <td>
                        <span className={`ops-badge ${hrms?.status === 'connected' ? 'ops-badge-ok' : 'ops-badge-accent'}`}>
                          {hrms?.status === 'connected' ? pt('integrations.on') : pt('integrations.off')}
                        </span>
                      </td>
                      <td>
                        <span className={`ops-badge ${item.connected ? 'ops-badge-ok' : 'ops-badge-accent'}`}>
                          {statusLabel}
                        </span>
                      </td>
                      <td className="text-right">
                        <div className="inline-flex items-center gap-1.5">
                          {item.status === 'coming_soon' ? (
                            <span className="text-xs" style={{ color: 'var(--ops-fg-subtle)' }}>{pt('integrations.soon')}</span>
                          ) : item.primaryConfigureUrl ? (
                            <a href={item.primaryConfigureUrl} className="ops-btn">
                              {item.connected ? pt('integrations.manage') : pt('integrations.configure')}
                            </a>
                          ) : null}
                          {item.website && (
                            <a href={item.website} target="_blank" rel="noreferrer" className="ops-icon-btn" aria-label={pt('integrations.openWebsite')}>
                              <ExternalLink className="w-3.5 h-3.5" />
                            </a>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </>
  );
}
