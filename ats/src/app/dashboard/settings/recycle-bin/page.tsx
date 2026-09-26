'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Loader2,
  RotateCcw,
  Trash2,
  Archive,
  Search,
  RefreshCw,
  Shield,
  Users,
  Briefcase,
  MoreVertical,
  Clock,
} from 'lucide-react';
import PageHeader from '@/components/ui/PageHeader';
import PageShell from '@/components/ui/PageShell';
import { PremiumSelect } from '@/components/ui/PremiumSelect';
import { ConfirmModal } from '@/components/ui/ConfirmModal';
import { EmptyState } from '@/components/ui/EmptyState';
import { useToast } from '@/components/ui/Toast';
import { useAuth } from '@/hooks/useAuth';
import { PageTour, type PageTourStep } from '@/components/dashboard/PageTour';

const TOUR_STEPS: PageTourStep[] = [
  {
    id: 'header',
    title: 'Recycle bin',
    body: 'Recover soft-deleted candidates and jobs within the retention window, or permanently purge items that should not return.',
    target: '[data-tour="rb-header"]',
  },
  {
    id: 'stats',
    title: 'Retention overview',
    body: 'Totals for deleted candidates and jobs refresh as records move into or out of the bin.',
    target: '[data-tour="rb-stats"]',
  },
  {
    id: 'table',
    title: 'Deleted items',
    body: 'Search and filter by type. Restore returns the record to active use; delete permanently removes it after confirmation.',
    target: '[data-tour="rb-table"]',
  },
];

type SoftCandidate = { id: string; name: string; email: string; deletedAt: string | null };
type SoftJob = {
  id: string;
  title: string;
  department: string;
  status?: string;
  deletedAt: string | null;
};

type BinItem =
  | { kind: 'candidate'; id: string; title: string; subtitle: string; deletedAt: string | null }
  | { kind: 'job'; id: string; title: string; subtitle: string; deletedAt: string | null };

const thClass =
  'text-left py-3 px-3 text-xs font-bold text-stone-600 uppercase tracking-wider border border-stone-200 bg-stone-50 whitespace-nowrap';
const tdClass = 'py-3 px-3 text-sm border border-stone-200 align-middle';

function daysRemaining(deletedAt: string | null, retentionDays: number): number | null {
  if (!deletedAt) return null;
  const purgedAt = new Date(deletedAt).getTime() + retentionDays * 24 * 60 * 60 * 1000;
  return Math.max(0, Math.ceil((purgedAt - Date.now()) / (24 * 60 * 60 * 1000)));
}

export default function RecycleBinPage() {
  const { hasPermission, loading: authLoading } = useAuth();
  const canManage = hasPermission('MANAGE_USERS');
  const toast = useToast();

  const [candidates, setCandidates] = useState<SoftCandidate[]>([]);
  const [jobs, setJobs] = useState<SoftJob[]>([]);
  const [retentionDays, setRetentionDays] = useState(30);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [purgeTarget, setPurgeTarget] = useState<BinItem | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const res = await fetch('/api/recycle-bin', { credentials: 'include' });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Failed to load recycle bin');
      setCandidates(data.candidates || []);
      setJobs(data.jobs || []);
      setRetentionDays(data.retentionDays || 30);
    } catch (e) {
      setLoadError(e instanceof Error ? e.message : 'Could not load recycle bin');
      setCandidates([]);
      setJobs([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (canManage) void load();
    else setLoading(false);
  }, [load, canManage]);

  const items = useMemo<BinItem[]>(() => {
    const cand: BinItem[] = candidates.map((c) => ({
      kind: 'candidate',
      id: c.id,
      title: c.name,
      subtitle: c.email,
      deletedAt: c.deletedAt,
    }));
    const jobItems: BinItem[] = jobs.map((j) => ({
      kind: 'job',
      id: j.id,
      title: j.title,
      subtitle: [j.department, j.status].filter(Boolean).join(' · ') || 'Job posting',
      deletedAt: j.deletedAt,
    }));
    return [...cand, ...jobItems].sort((a, b) => {
      const ta = a.deletedAt ? new Date(a.deletedAt).getTime() : 0;
      const tb = b.deletedAt ? new Date(b.deletedAt).getTime() : 0;
      return tb - ta;
    });
  }, [candidates, jobs]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((row) => {
      const matchesType = typeFilter === 'ALL' || row.kind === typeFilter;
      const matchesSearch =
        !q ||
        row.title.toLowerCase().includes(q) ||
        row.subtitle.toLowerCase().includes(q) ||
        row.kind.includes(q);
      return matchesType && matchesSearch;
    });
  }, [items, search, typeFilter]);

  const typeOptions = useMemo(
    () => [
      { value: 'ALL', label: 'All types' },
      { value: 'candidate', label: 'Candidates', icon: <Users className="w-3.5 h-3.5" /> },
      { value: 'job', label: 'Jobs', icon: <Briefcase className="w-3.5 h-3.5" /> },
    ],
    [],
  );

  const restore = async (row: BinItem) => {
    const key = `restore-${row.kind}-${row.id}`;
    setBusyKey(key);
    try {
      const res = await fetch('/api/recycle-bin', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'restore', type: row.kind, id: row.id }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Restore failed');
      toast.success('Restored', `${row.title} is available again.`);
      await load();
    } catch (e) {
      toast.error('Restore failed', e instanceof Error ? e.message : 'Could not restore item');
    } finally {
      setBusyKey(null);
    }
  };

  const purge = async () => {
    if (!purgeTarget) return;
    const row = purgeTarget;
    const key = `purge-${row.kind}-${row.id}`;
    setBusyKey(key);
    try {
      const res = await fetch('/api/recycle-bin', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'purge', type: row.kind, id: row.id }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Purge failed');
      toast.success('Permanently deleted', `${row.title} has been removed.`);
      setPurgeTarget(null);
      await load();
    } catch (e) {
      toast.error('Delete failed', e instanceof Error ? e.message : 'Could not purge item');
    } finally {
      setBusyKey(null);
    }
  };

  if (authLoading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh] text-stone-500 gap-2">
        <Loader2 className="w-5 h-5 animate-spin" />
        <span className="text-sm">Loading…</span>
      </div>
    );
  }

  if (!canManage) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4 text-center px-4">
        <div className="p-4 bg-red-50 rounded-2xl border border-red-100">
          <Shield className="w-8 h-8 text-red-400" />
        </div>
        <h2 className="text-lg font-bold text-stone-900">Access restricted</h2>
        <p className="text-stone-500 text-sm max-w-sm">
          The recycle bin requires organisation admin permission. Contact your owner if you need
          access.
        </p>
      </div>
    );
  }

  return (
    <PageShell>
      <PageTour steps={TOUR_STEPS} storageKey="ats-recycle-bin-tour-seen-v1" buttonLabel="Recycle bin guide" />

      <div data-tour="rb-header">
        <PageHeader
          icon={Archive}
          title="Recycle bin"
          subtitle={`Soft-deleted candidates and jobs are retained for ${retentionDays} days, then permanently removed.`}
        >
          <button
            type="button"
            onClick={() => void load()}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border-2 border-stone-200 text-stone-700 text-sm font-semibold hover:border-brand-300 hover:bg-brand-50/50"
          >
            <RefreshCw className="w-4 h-4" />
            Refresh
          </button>
        </PageHeader>
      </div>

      <div data-tour="rb-stats" className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        {[
          {
            label: 'Total items',
            value: items.length,
            icon: Archive,
            color: 'text-brand-600 bg-brand-50 border-brand-100',
          },
          {
            label: 'Candidates',
            value: candidates.length,
            icon: Users,
            color: 'text-teal-700 bg-teal-50 border-teal-100',
          },
          {
            label: 'Jobs',
            value: jobs.length,
            icon: Briefcase,
            color: 'text-violet-600 bg-violet-50 border-violet-100',
          },
        ].map((s) => (
          <div
            key={s.label}
            className="bg-white rounded-2xl border border-stone-200 p-4 flex items-center gap-3 shadow-[var(--shadow-card)]"
          >
            <div className={`p-2.5 rounded-xl border ${s.color}`}>
              <s.icon className="w-4 h-4" />
            </div>
            <div>
              <p className="text-2xl font-bold text-stone-900 tabular-nums">{s.value}</p>
              <p className="text-xs text-stone-500 font-medium">{s.label}</p>
            </div>
          </div>
        ))}
      </div>

      {loadError && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          {loadError}
        </div>
      )}

      <div data-tour="rb-table" className="rounded-2xl border border-stone-200 bg-white overflow-hidden shadow-[var(--shadow-card)] min-h-[280px]">
        <div className="p-4 sm:p-5 border-b border-stone-100 flex flex-col lg:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400 pointer-events-none" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, email, or job title…"
              className="input-ats w-full !pl-10"
            />
          </div>
          <div className="w-full lg:w-48">
            <PremiumSelect
              value={typeFilter}
              onChange={setTypeFilter}
              options={typeOptions}
              placeholder="All types"
            />
          </div>
          <button
            type="button"
            onClick={() => void load()}
            className="w-11 h-11 rounded-xl border-2 border-stone-200 hover:border-brand-300 hover:bg-brand-50/50 text-stone-600 flex items-center justify-center"
            title="Refresh"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>

        <div className="hidden md:block overflow-x-auto p-3 sm:p-4">
          <table className="w-full border-collapse" style={{ minWidth: '820px' }}>
            <thead>
              <tr>
                <th className={thClass}>
                  <span className="flex items-center gap-2">
                    <Archive className="w-3.5 h-3.5 text-brand-600" />
                    Item
                  </span>
                </th>
                <th className={thClass}>Type</th>
                <th className={thClass}>Deleted</th>
                <th className={thClass}>
                  <span className="flex items-center gap-2">
                    <Clock className="w-3.5 h-3.5 text-brand-600" />
                    Retention
                  </span>
                </th>
                <th className={thClass}>
                  <span className="flex items-center gap-2">
                    <MoreVertical className="w-3.5 h-3.5 text-brand-600" />
                    Actions
                  </span>
                </th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i}>
                    {Array.from({ length: 5 }).map((__, j) => (
                      <td key={j} className={tdClass}>
                        <div className="h-10 rounded-lg bg-stone-50 animate-pulse" />
                      </td>
                    ))}
                  </tr>
                ))
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={5} className={`${tdClass} !border-0`}>
                    <EmptyState
                      icon={Archive}
                      message={
                        items.length === 0
                          ? 'Recycle bin is empty'
                          : 'No matching deleted items'
                      }
                      subMessage={
                        items.length === 0
                          ? `Deleted candidates and jobs appear here for ${retentionDays} days before permanent removal.`
                          : 'Try a different search or type filter.'
                      }
                    />
                  </td>
                </tr>
              ) : (
                filtered.map((row) => {
                  const remaining = daysRemaining(row.deletedAt, retentionDays);
                  const restoreBusy = busyKey === `restore-${row.kind}-${row.id}`;
                  return (
                    <tr key={`${row.kind}-${row.id}`} className="hover:bg-stone-50/80 transition-colors">
                      <td className={tdClass}>
                        <div className="min-w-0">
                          <p className="font-semibold text-stone-900 truncate">{row.title}</p>
                          <p className="text-xs text-stone-400 truncate max-w-[280px]">{row.subtitle}</p>
                        </div>
                      </td>
                      <td className={tdClass}>
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold border capitalize ${
                            row.kind === 'candidate'
                              ? 'bg-teal-50 text-teal-800 border-teal-100'
                              : 'bg-violet-50 text-violet-800 border-violet-100'
                          }`}
                        >
                          {row.kind === 'candidate' ? (
                            <Users className="w-3 h-3" />
                          ) : (
                            <Briefcase className="w-3 h-3" />
                          )}
                          {row.kind}
                        </span>
                      </td>
                      <td className={`${tdClass} text-xs text-stone-500 whitespace-nowrap`}>
                        {row.deletedAt
                          ? new Date(row.deletedAt).toLocaleString(undefined, {
                              month: 'short',
                              day: 'numeric',
                              year: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit',
                            })
                          : '—'}
                      </td>
                      <td className={tdClass}>
                        {remaining === null ? (
                          <span className="text-xs text-stone-400">—</span>
                        ) : (
                          <span
                            className={`inline-flex px-2.5 py-1 rounded-lg text-xs font-semibold border tabular-nums ${
                              remaining <= 7
                                ? 'bg-amber-50 text-amber-800 border-amber-100'
                                : 'bg-stone-50 text-stone-600 border-stone-200'
                            }`}
                          >
                            {remaining} day{remaining === 1 ? '' : 's'} left
                          </span>
                        )}
                      </td>
                      <td className={tdClass}>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={!!busyKey}
                            onClick={() => void restore(row)}
                            className="w-9 h-9 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 flex items-center justify-center transition-all hover:scale-105 disabled:opacity-40"
                            title="Restore"
                          >
                            {restoreBusy ? (
                              <Loader2 className="w-4 h-4 animate-spin" />
                            ) : (
                              <RotateCcw className="w-4 h-4" />
                            )}
                          </button>
                          <button
                            type="button"
                            disabled={!!busyKey}
                            onClick={() => setPurgeTarget(row)}
                            className="w-9 h-9 rounded-lg bg-red-50 hover:bg-red-100 text-red-600 flex items-center justify-center transition-all hover:scale-105 disabled:opacity-40"
                            title="Delete permanently"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <div className="md:hidden p-4 space-y-3">
          {loading ? (
            Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="h-28 rounded-xl bg-stone-50 animate-pulse border border-stone-100" />
            ))
          ) : filtered.length === 0 ? (
            <EmptyState
              icon={Archive}
              message={items.length === 0 ? 'Recycle bin is empty' : 'No matching deleted items'}
              subMessage={
                items.length === 0
                  ? `Deleted items are kept for ${retentionDays} days before permanent removal.`
                  : 'Try a different search or type filter.'
              }
            />
          ) : (
            filtered.map((row) => {
              const remaining = daysRemaining(row.deletedAt, retentionDays);
              const restoreBusy = busyKey === `restore-${row.kind}-${row.id}`;
              return (
                <div
                  key={`${row.kind}-${row.id}`}
                  className="rounded-xl border border-stone-200 p-4 space-y-3 bg-white"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-semibold text-stone-900 truncate">{row.title}</p>
                      <p className="text-xs text-stone-400 truncate">{row.subtitle}</p>
                    </div>
                    <span className="shrink-0 text-xs font-semibold px-2 py-0.5 rounded-lg bg-stone-100 text-stone-600 capitalize">
                      {row.kind}
                    </span>
                  </div>
                  <p className="text-xs text-stone-500">
                    {row.deletedAt ? new Date(row.deletedAt).toLocaleString() : '—'}
                    {remaining !== null && ` · ${remaining}d left`}
                  </p>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      disabled={!!busyKey}
                      onClick={() => void restore(row)}
                      className="flex-1 inline-flex items-center justify-center gap-2 py-2 rounded-xl bg-emerald-50 text-emerald-700 text-sm font-semibold disabled:opacity-40"
                    >
                      {restoreBusy ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <RotateCcw className="w-4 h-4" />
                      )}
                      Restore
                    </button>
                    <button
                      type="button"
                      disabled={!!busyKey}
                      onClick={() => setPurgeTarget(row)}
                      className="flex-1 inline-flex items-center justify-center gap-2 py-2 rounded-xl bg-red-50 text-red-600 text-sm font-semibold disabled:opacity-40"
                    >
                      <Trash2 className="w-4 h-4" />
                      Delete
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {!loading && filtered.length > 0 && (
          <div className="px-4 sm:px-6 py-3 border-t border-stone-100 bg-stone-50/50 text-xs text-stone-500">
            Showing {filtered.length} of {items.length} deleted item{items.length === 1 ? '' : 's'} ·{' '}
            {retentionDays}-day retention
          </div>
        )}
      </div>

      <ConfirmModal
        open={!!purgeTarget}
        onClose={() => {
          if (!busyKey?.startsWith('purge-')) setPurgeTarget(null);
        }}
        onConfirm={() => void purge()}
        title="Delete permanently?"
        description={
          purgeTarget
            ? `"${purgeTarget.title}" will be permanently removed and cannot be recovered.`
            : ''
        }
        confirmLabel="Delete forever"
        variant="danger"
        loading={!!busyKey?.startsWith('purge-')}
      />
    </PageShell>
  );
}
