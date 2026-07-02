'use client';

/**
 * Audit Logs — chronological record of sensitive actions taken in the HRMS.
 * Wired to /api/hrms/audit-logs (real DB).
 */

import { useCallback, useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Shield, UserCheck, Lock, FileEdit, LogIn, Settings2, KeyRound,
  RefreshCw, ChevronLeft, ChevronRight, GraduationCap, Boxes, ClipboardCheck, Briefcase,
  AlertTriangle, Info, AlertCircle, Download, Activity,
} from 'lucide-react';
import {
  PageHeader, SectionCard, StatCard, Toolbar, Pill, Avatar, EmptyState, Skeleton,
  Button, cx, type PillTone,
} from '@/components/hrms/ui';
import { api, toastError, toastSuccess } from '@/lib/hrms-api';
import { useLocale } from '@/components/providers/LocaleProvider';

type Severity = 'info' | 'warn' | 'critical';

interface LogEntry {
  id: string;
  action: string;
  entityType: string;
  entityId: string | null;
  module: string;
  description: string;
  performedAt: string;
  ipAddress: string | null;
  severity: Severity;
  actor: { id: string; name: string; email: string; employeeCode: string } | null;
}

interface AuditStats {
  total: number;
  last24h: number;
  last7d: number;
  signIns24h: number;
  criticals7d: number;
  uniqueActors7d: number;
  actionBreakdown: { action: string; count: number }[];
  moduleBreakdown:  { module: string; count: number }[];
}

interface AuditResponse {
  data: LogEntry[];
  pagination: { total: number; page: number; limit: number; totalPages: number };
  filters: { actions: string[]; modules: string[] };
  stats?: AuditStats;
}

const SEV_META: Record<Severity, { label: string; tone: PillTone; border: string; icon: typeof AlertCircle }> = {
  info:     { label: 'Info',     tone: 'sky',   border: 'border-l-4 border-l-sky-400',   icon: Info          },
  warn:     { label: 'Warning',  tone: 'amber', border: 'border-l-4 border-l-amber-400', icon: AlertTriangle },
  critical: { label: 'Critical', tone: 'rose',  border: 'border-l-4 border-l-rose-500',  icon: AlertCircle   },
};

const MODULE_COLORS: Record<string, { bg: string; text: string; icon: typeof LogIn }> = {
  Auth:        { bg: 'bg-violet-100', text: 'text-violet-600', icon: LogIn        },
  People:      { bg: 'bg-brand-100',  text: 'text-brand-600',  icon: UserCheck    },
  Payroll:     { bg: 'bg-emerald-100',text: 'text-emerald-600',icon: KeyRound     },
  Leave:       { bg: 'bg-amber-100',  text: 'text-amber-600',  icon: FileEdit     },
  Settings:    { bg: 'bg-stone-100',  text: 'text-stone-600',  icon: Settings2    },
  Documents:   { bg: 'bg-sky-100',    text: 'text-sky-600',    icon: Lock         },
  Performance: { bg: 'bg-rose-100',   text: 'text-rose-600',   icon: ClipboardCheck },
  Onboarding:  { bg: 'bg-teal-100',   text: 'text-teal-600',   icon: Briefcase    },
  Assets:      { bg: 'bg-orange-100', text: 'text-orange-600', icon: Boxes        },
  Training:    { bg: 'bg-indigo-100', text: 'text-indigo-600', icon: GraduationCap},
};

const ALL_MODULES   = ['Auth', 'People', 'Payroll', 'Leave', 'Settings', 'Documents', 'Performance', 'Onboarding', 'Assets', 'Training'];
const ALL_SEVS: Array<'All' | Severity> = ['All', 'info', 'warn', 'critical'];
const PER_PAGE_OPTIONS = [10, 25, 50, 100];

export default function AuditLogsPage() {
  const { t } = useLocale();
  const [query, setQuery]         = useState('');
  const [mod, setMod]             = useState<'All' | string>('All');
  const [sev, setSev]             = useState<'All' | Severity>('All');
  const [page, setPage]           = useState(1);
  const [perPage, setPerPage]     = useState(25);
  const [logs, setLogs]           = useState<LogEntry[]>([]);
  const [stats, setStats]         = useState<AuditStats | null>(null);
  const [pagination, setPagination] = useState<AuditResponse['pagination'] | null>(null);
  const [loading, setLoading]     = useState(true);
  const [error, setError]         = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [exporting, setExporting] = useState(false);

  const fetchLogs = useCallback(async () => {
    setRefreshing(true);
    setError(null);
    try {
      const res = await api.get<AuditResponse>('/api/hrms/audit-logs', {
        page,
        limit: perPage,
        search: query || undefined,
        module: mod !== 'All' ? mod : undefined,
        severity: sev !== 'All' ? sev : undefined,
        includeStats: 'true',
      });
      setLogs(res.data ?? []);
      setPagination(res.pagination);
      if (res.stats) setStats(res.stats);
    } catch (e) {
      const msg = (e as Error).message || 'Failed to load audit logs';
      setError(msg);
      toastError('Audit logs', msg);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [page, perPage, query, mod, sev]);

  useEffect(() => { fetchLogs(); }, [fetchLogs]);
  useEffect(() => { setPage(1); }, [query, mod, sev, perPage]);

  const handleExportCSV = async () => {
    setExporting(true);
    try {
      const res = await api.get<AuditResponse>('/api/hrms/audit-logs', {
        page: 1, limit: 1000,
        search: query || undefined,
        module: mod !== 'All' ? mod : undefined,
        severity: sev !== 'All' ? sev : undefined,
      });
      const header = ['Date', 'Actor', 'Email', 'Module', 'Action', 'Severity', 'Description', 'Entity', 'IP'];
      const csv = [
        header.join(','),
        ...(res.data ?? []).map((r) => [
          new Date(r.performedAt).toISOString(),
          `"${r.actor?.name || 'System'}"`,
          `"${r.actor?.email || ''}"`,
          r.module, r.action, r.severity,
          `"${r.description.replace(/"/g, '""')}"`,
          r.entityType,
          r.ipAddress || '',
        ].join(',')),
      ].join('\n');
      const blob = new Blob([csv], { type: 'text/csv' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `audit-logs-${new Date().toISOString().slice(0, 10)}.csv`;
      a.click();
      URL.revokeObjectURL(url);
      toastSuccess('Exported', `${(res.data ?? []).length} audit events downloaded.`);
    } catch (e) {
      toastError('Export failed', (e as Error).message);
    } finally {
      setExporting(false);
    }
  };

  const paginationPages = useMemo(() => {
    if (!pagination) return [];
    const total = pagination.totalPages;
    const cur   = pagination.page;
    const pages: (number | '…')[] = [];
    if (total <= 7) {
      for (let i = 1; i <= total; i++) pages.push(i);
    } else {
      pages.push(1);
      if (cur > 3) pages.push('…');
      for (let i = Math.max(2, cur - 1); i <= Math.min(total - 1, cur + 1); i++) pages.push(i);
      if (cur < total - 2) pages.push('…');
      pages.push(total);
    }
    return pages;
  }, [pagination]);

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-5 sm:space-y-6">
      <PageHeader
        eyebrow={t('auditLogs.eyebrow')}
        title={t('auditLogs.title')}
        description={t('auditLogs.description')}
        icon={Shield}
        accent="rose"
        breadcrumbs={[
          { label: 'HRMS', href: '/hrms/dashboard' },
          { label: 'Audit Logs' },
        ]}
        actions={
          <div className="flex items-center gap-2 flex-wrap">
            <Button variant="secondary" size="md" icon={Download} onClick={handleExportCSV} disabled={exporting || loading}>
              {exporting ? 'Exporting…' : 'Export CSV'}
            </Button>
            <Button variant="secondary" size="md" icon={RefreshCw} onClick={fetchLogs} disabled={refreshing}>
              {refreshing ? 'Refreshing…' : 'Refresh'}
            </Button>
          </div>
        }
      />

      {/* KPI row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <StatCard label="Events (24h)"      value={stats?.last24h        ?? '—'} icon={Activity}      accent="brand"   hint="All actions today" />
        <StatCard label="Critical (7d)"     value={stats?.criticals7d    ?? '—'} icon={AlertCircle}   accent="rose"    hint="High-risk events" />
        <StatCard label="Sign-ins (24h)"    value={stats?.signIns24h     ?? '—'} icon={LogIn}         accent="sky"     hint="Auth events today" />
        <StatCard label="Unique actors (7d)"value={stats?.uniqueActors7d ?? '—'} icon={UserCheck}     accent="violet"  hint="Users who acted" />
      </div>

      {/* Filters */}
      <SectionCard padding="sm">
        <div className="space-y-3">
          <Toolbar query={query} onQueryChange={setQuery} placeholder="Search events, actors, descriptions…" />

          {/* Module chips */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-thin scrollbar-thumb-stone-200">
            <span className="text-[11px] font-semibold text-stone-400 uppercase tracking-wide shrink-0 mr-1">Module</span>
            {(['All', ...ALL_MODULES] as const).map((m) => (
              <button
                key={m}
                onClick={() => setMod(m)}
                className={cx(
                  'px-3 py-1.5 text-xs font-semibold rounded-lg border transition-all duration-150 whitespace-nowrap shrink-0',
                  mod === m
                    ? 'bg-brand-600 text-white border-brand-600 shadow-sm shadow-brand-500/20'
                    : 'bg-white text-stone-600 border-stone-200 hover:border-brand-300 hover:text-brand-600',
                )}
              >
                {m === 'All' ? 'All modules' : m}
              </button>
            ))}
          </div>

          {/* Severity chips */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-thin scrollbar-thumb-stone-200">
            <span className="text-[11px] font-semibold text-stone-400 uppercase tracking-wide shrink-0 mr-1">Severity</span>
            {ALL_SEVS.map((s) => (
              <button
                key={s}
                onClick={() => setSev(s)}
                className={cx(
                  'px-3 py-1.5 text-xs font-semibold rounded-lg border transition-all duration-150 whitespace-nowrap shrink-0 inline-flex items-center gap-1.5',
                  sev === s
                    ? 'bg-brand-600 text-white border-brand-600 shadow-sm shadow-brand-500/20'
                    : 'bg-white text-stone-600 border-stone-200 hover:border-brand-300 hover:text-brand-600',
                )}
              >
                {s !== 'All' && (() => {
                  const SevIcon = SEV_META[s as Severity].icon;
                  return <SevIcon className="w-3 h-3" />;
                })()}
                {s === 'All' ? 'All severities' : SEV_META[s as Severity].label}
              </button>
            ))}
          </div>
        </div>
      </SectionCard>

      {/* Log list */}
      <SectionCard
        title={pagination ? `${pagination.total.toLocaleString()} events` : 'Audit Logs'}
        description={pagination ? `Page ${pagination.page} of ${pagination.totalPages || 1}` : undefined}
        padding="none"
        className="overflow-hidden"
      >
        {/* Loading */}
        {loading && (
          <ul className="divide-y divide-stone-100">
            {Array.from({ length: 7 }).map((_, i) => (
              <li key={i} className="px-4 sm:px-5 py-4 flex items-start gap-3">
                <Skeleton className="w-9 h-9 rounded-xl shrink-0" />
                <Skeleton className="w-9 h-9 rounded-full shrink-0" />
                <div className="flex-1 space-y-2 pt-1">
                  <Skeleton className="h-3 w-3/4 rounded" />
                  <Skeleton className="h-3 w-1/2 rounded" />
                </div>
              </li>
            ))}
          </ul>
        )}

        {/* Error */}
        {!loading && error && (
          <EmptyState
            icon={AlertCircle}
            title="Couldn't load audit logs"
            description={error}
            action={<Button variant="secondary" icon={RefreshCw} onClick={fetchLogs}>Retry</Button>}
          />
        )}

        {/* Empty */}
        {!loading && !error && logs.length === 0 && (
          <EmptyState
            icon={Shield}
            title="No events match"
            description="Try clearing filters or widening your search."
            action={<Button variant="secondary" onClick={() => { setMod('All'); setSev('All'); setQuery(''); }}>Clear filters</Button>}
          />
        )}

        {/* Log items */}
        {!loading && !error && logs.length > 0 && (
          <ul className="divide-y divide-stone-100">
            {logs.map((l, i) => {
              const sevMeta = SEV_META[l.severity] ?? SEV_META.info;
              const modMeta = MODULE_COLORS[l.module] ?? { bg: 'bg-stone-100', text: 'text-stone-600', icon: FileEdit };
              const ModIcon = modMeta.icon;
              const SevIcon = sevMeta.icon;
              const actorName = l.actor?.name || 'System';
              const at = new Date(l.performedAt);
              const dateStr = at.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
              const timeStr = at.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });

              return (
                <motion.li
                  key={l.id}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: Math.min(i * 0.02, 0.3) }}
                  className={cx(
                    'flex items-start gap-3 sm:gap-4 px-4 sm:px-5 py-4 hover:bg-stone-50/60 transition-colors duration-150',
                    sevMeta.border,
                  )}
                >
                  {/* Module icon */}
                  <div className={cx('w-9 h-9 rounded-xl flex items-center justify-center shrink-0 mt-0.5', modMeta.bg)}>
                    <ModIcon className={cx('w-4 h-4', modMeta.text)} />
                  </div>

                  {/* Actor avatar */}
                  <div className="shrink-0 mt-0.5">
                    <Avatar name={actorName} size={36} />
                  </div>

                  {/* Content */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-4 flex-wrap">
                      <p className="text-sm text-stone-800 leading-snug min-w-0">
                        <span className="font-semibold">{actorName}</span>{' '}
                        <span className="text-stone-500">{l.description}</span>
                      </p>
                      <div className="text-right shrink-0">
                        <p className="text-xs font-medium text-stone-600 tabular-nums">{timeStr}</p>
                        <p className="text-[11px] text-stone-400 tabular-nums">{dateStr}</p>
                      </div>
                    </div>

                    <div className="mt-2 flex flex-wrap items-center gap-1.5">
                      {/* Severity */}
                      <span className={cx(
                        'inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border',
                        l.severity === 'critical' ? 'bg-rose-50 text-rose-700 border-rose-100'
                          : l.severity === 'warn'  ? 'bg-amber-50 text-amber-700 border-amber-100'
                          : 'bg-sky-50 text-sky-700 border-sky-100',
                      )}>
                        <SevIcon className="w-2.5 h-2.5" />
                        {sevMeta.label}
                      </span>

                      {/* Module */}
                      <Pill tone="stone" icon={ModIcon}>{l.module}</Pill>

                      {/* Action */}
                      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-stone-100 text-stone-600 border border-stone-200">
                        {l.action.replace(/_/g, ' ')}
                      </span>

                      {/* Entity type */}
                      {l.entityType && (
                        <span className="text-[11px] text-stone-400">· {l.entityType}</span>
                      )}

                      {/* IP */}
                      {l.ipAddress && (
                        <span className="text-[11px] text-stone-400 font-mono">· {l.ipAddress}</span>
                      )}
                    </div>
                  </div>
                </motion.li>
              );
            })}
          </ul>
        )}

        {/* Pagination footer */}
        {pagination && pagination.totalPages >= 1 && !loading && (
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 sm:px-5 py-3.5 border-t border-stone-100 bg-stone-50/60">
            <div className="flex items-center gap-2 text-xs text-stone-500">
              <span>
                {pagination.total === 0
                  ? 'No results'
                  : `${(pagination.page - 1) * pagination.limit + 1}–${Math.min(pagination.page * pagination.limit, pagination.total)} of ${pagination.total.toLocaleString()}`}
              </span>
              <span className="text-stone-300">·</span>
              <label className="flex items-center gap-1 cursor-pointer">
                <span>Per page</span>
                <select
                  value={perPage}
                  onChange={(e) => setPerPage(Number(e.target.value))}
                  className="border border-stone-200 rounded-lg px-2 py-1 text-xs font-semibold bg-white focus:outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/15 cursor-pointer"
                >
                  {PER_PAGE_OPTIONS.map((n) => <option key={n} value={n}>{n}</option>)}
                </select>
              </label>
            </div>

            {pagination.totalPages > 1 && (
              <div className="flex items-center gap-1">
                <button
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={pagination.page <= 1}
                  className="p-1.5 rounded-lg border border-stone-200 text-stone-500 hover:bg-white hover:border-brand-400 hover:text-brand-600 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>

                {paginationPages.map((p, idx) =>
                  p === '…' ? (
                    <span key={`e-${idx}`} className="px-2 py-1 text-xs text-stone-400 select-none">…</span>
                  ) : (
                    <button
                      key={p}
                      onClick={() => setPage(p as number)}
                      className={cx(
                        'min-w-[32px] h-8 px-2 rounded-lg text-xs font-semibold border transition-all duration-150',
                        pagination.page === p
                          ? 'bg-brand-600 text-white border-brand-600 shadow-sm shadow-brand-500/20'
                          : 'bg-white text-stone-600 border-stone-200 hover:border-brand-400 hover:text-brand-600',
                      )}
                    >
                      {p}
                    </button>
                  )
                )}

                <button
                  onClick={() => setPage((p) => Math.min(pagination.totalPages, p + 1))}
                  disabled={pagination.page >= pagination.totalPages}
                  className="p-1.5 rounded-lg border border-stone-200 text-stone-500 hover:bg-white hover:border-brand-400 hover:text-brand-600 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        )}
      </SectionCard>
    </div>
  );
}
