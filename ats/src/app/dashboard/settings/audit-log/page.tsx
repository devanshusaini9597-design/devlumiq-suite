'use client';

import { useState, useEffect, useCallback, useMemo, type ElementType } from 'react';
import {
  Shield,
  Search,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  Loader2,
  LogIn,
  Edit2,
  UserX,
  UserCheck,
  Settings,
  Crown,
  Activity,
  Users,
  Clock,
  FileText,
  Download,
  AlertTriangle,
  Briefcase,
  UserPlus,
  KeyRound,
} from 'lucide-react';
import PageHeader from '@/components/ui/PageHeader';
import { PremiumSelect } from '@/components/ui/PremiumSelect';
import { useToast } from '@/components/ui/Toast';
import { useAuth } from '@/hooks/useAuth';
import { useLocale } from '@/components/providers/LocaleProvider';

interface LogEntry {
  id: string;
  action: string;
  metadata: Record<string, unknown>;
  entityType?: string | null;
  entityId?: string | null;
  createdAt: string;
  user: { id: string; name: string; email: string; role: string };
}

const thClass =
  'text-left py-3 px-3 text-xs font-bold text-stone-600 uppercase tracking-wider border border-stone-200 bg-stone-50 whitespace-nowrap';
const tdClass = 'py-3 px-3 text-sm border border-stone-200 align-middle';

const ACTION_CONFIG: Record<string, { icon: ElementType; color: string; label: string }> = {
  login: { icon: LogIn, color: 'text-emerald-700 bg-emerald-50 border-emerald-100', label: 'Login' },
  logout: { icon: LogIn, color: 'text-stone-600 bg-stone-100 border-stone-200', label: 'Logout' },
  role_change: { icon: Crown, color: 'text-violet-700 bg-violet-50 border-violet-100', label: 'Role changed' },
  user_deactivated: { icon: UserX, color: 'text-red-700 bg-red-50 border-red-100', label: 'User deactivated' },
  user_activated: { icon: UserCheck, color: 'text-emerald-700 bg-emerald-50 border-emerald-100', label: 'User activated' },
  profile_update: { icon: Edit2, color: 'text-brand-700 bg-brand-50 border-brand-100', label: 'Profile updated' },
  settings_change: { icon: Settings, color: 'text-amber-700 bg-amber-50 border-amber-100', label: 'Settings changed' },
  account_setup: { icon: UserPlus, color: 'text-teal-700 bg-teal-50 border-teal-100', label: 'Account setup' },
  candidate_created: { icon: Users, color: 'text-sky-700 bg-sky-50 border-sky-100', label: 'Candidate created' },
  candidates_bulk_import: { icon: Users, color: 'text-sky-700 bg-sky-50 border-sky-100', label: 'Bulk import' },
  job_created: { icon: Briefcase, color: 'text-indigo-700 bg-indigo-50 border-indigo-100', label: 'Job created' },
  gdpr_export: { icon: Download, color: 'text-amber-700 bg-amber-50 border-amber-100', label: 'GDPR export' },
  gdpr_erase: { icon: AlertTriangle, color: 'text-red-700 bg-red-50 border-red-100', label: 'GDPR erase' },
  impersonate_initiated: { icon: KeyRound, color: 'text-rose-700 bg-rose-50 border-rose-100', label: 'Impersonation started' },
  impersonate_used: { icon: KeyRound, color: 'text-rose-700 bg-rose-50 border-rose-100', label: 'Impersonation used' },
};

const DEFAULT_ACTION = { icon: Activity, color: 'text-stone-600 bg-stone-100 border-stone-200', label: 'Activity' };

function prettyAction(action: string) {
  return ACTION_CONFIG[action]?.label ?? action.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

function ActionBadge({ action }: { action: string }) {
  const cfg = ACTION_CONFIG[action] ?? {
    ...DEFAULT_ACTION,
    label: prettyAction(action),
  };
  const Icon = cfg.icon;
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold border ${cfg.color}`}>
      <Icon className="w-3 h-3" />
      {cfg.label}
    </span>
  );
}

function formatMeta(meta: Record<string, unknown>, t: (k: string, v?: Record<string, string>) => string) {
  if (!meta || Object.keys(meta).length === 0) return null;
  if (meta.fromRole && meta.toRole) {
    return (
      <span className="text-xs text-stone-500">
        {t('auditLog.roleArrow')}{' '}
        <span className="font-semibold text-stone-700">{String(meta.fromRole)}</span>
        {' → '}
        <span className="font-semibold text-violet-700">{String(meta.toRole)}</span>
      </span>
    );
  }
  if (meta.method) {
    return (
      <span className="text-xs text-stone-500">
        {t('auditLog.via')} <span className="font-semibold text-stone-700">{String(meta.method)}</span>
      </span>
    );
  }
  if (meta.name || meta.title) {
    return (
      <span className="text-xs text-stone-600 font-medium truncate max-w-[280px] inline-block">
        {String(meta.name || meta.title)}
      </span>
    );
  }
  if (meta.targetUserId) {
    return <span className="text-xs text-stone-400 font-mono">target {String(meta.targetUserId).slice(0, 8)}…</span>;
  }
  const keys = Object.keys(meta).slice(0, 3);
  if (keys.length === 0) return null;
  return (
    <span className="text-xs text-stone-400 truncate max-w-[280px] inline-block">
      {keys.map((k) => `${k}: ${String(meta[k])}`).join(' · ')}
    </span>
  );
}

export default function AuditLogPage() {
  const { hasPermission, loading: authLoading } = useAuth();
  const { t } = useLocale();
  const toast = useToast();
  const canView = hasPermission('VIEW_AUDIT_LOGS');

  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [actionFilter, setActionFilter] = useState('ALL');
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [counts, setCounts] = useState({ login: 0, role_change: 0, security: 0 });
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    const id = window.setTimeout(() => setDebouncedSearch(search.trim()), 300);
    return () => window.clearTimeout(id);
  }, [search]);

  const load = useCallback(
    async (p = 1) => {
      setLoading(true);
      setLoadError('');
      try {
        const params = new URLSearchParams({ page: String(p), limit: '25' });
        if (actionFilter !== 'ALL') params.set('action', actionFilter);
        if (debouncedSearch) params.set('q', debouncedSearch);
        const res = await fetch(`/api/audit-logs?${params}`, { credentials: 'include' });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          setLogs([]);
          setLoadError(data.error || 'Unable to load audit logs.');
          return;
        }
        setLogs(data.logs ?? []);
        setPages(data.pages ?? 1);
        setTotal(data.total ?? 0);
        setPage(data.page ?? p);
        if (data.counts) setCounts(data.counts);
      } catch {
        setLogs([]);
        setLoadError('Network error while loading audit logs.');
      } finally {
        setLoading(false);
      }
    },
    [actionFilter, debouncedSearch],
  );

  useEffect(() => {
    if (canView) void load(1);
    else setLoading(false);
  }, [load, canView]);

  const actionOptions = useMemo(
    () => [
      { value: 'ALL', label: t('auditLog.allActions') },
      ...Object.entries(ACTION_CONFIG).map(([k, v]) => {
        const Icon = v.icon;
        return {
          value: k,
          label: v.label,
          icon: <Icon className="w-3.5 h-3.5" />,
        };
      }),
    ],
    [t],
  );

  const exportLogs = async () => {
    setExporting(true);
    try {
      const res = await fetch('/api/admin/audit-export?format=json&limit=1000', {
        credentials: 'include',
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        toast.error('Export failed', data.error || 'Could not export audit logs.');
        return;
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `audit-export-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success('Export ready', 'Audit log JSON downloaded.');
    } catch {
      toast.error('Export failed', 'Network error while exporting.');
    } finally {
      setExporting(false);
    }
  };

  if (authLoading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh] text-stone-500 gap-2">
        <Loader2 className="w-5 h-5 animate-spin" />
        <span className="text-sm">{t('auditLog.loading')}</span>
      </div>
    );
  }

  if (!canView) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4 text-center px-4">
        <div className="p-4 bg-red-50 rounded-2xl border border-red-100">
          <Shield className="w-8 h-8 text-red-400" />
        </div>
        <h2 className="text-lg font-bold text-stone-900">{t('auditLog.accessRestricted')}</h2>
        <p className="text-stone-500 text-sm max-w-sm">{t('auditLog.accessRestrictedDesc')}</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-8">
      <PageHeader title={t('auditLog.title')} subtitle={t('auditLog.subtitle')} icon={Shield}>
        <button
          type="button"
          onClick={() => void exportLogs()}
          disabled={exporting}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-stone-200 bg-white text-sm font-semibold text-stone-700 hover:bg-stone-50 disabled:opacity-60 transition-colors"
        >
          {exporting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
          Export JSON
        </button>
      </PageHeader>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        {[
          { label: t('auditLog.totalEvents'), value: total, icon: Activity, color: 'text-brand-600 bg-brand-50 border-brand-100' },
          { label: t('auditLog.roleChanges'), value: counts.role_change, icon: Crown, color: 'text-violet-600 bg-violet-50 border-violet-100' },
          { label: 'Security events', value: counts.security, icon: Shield, color: 'text-amber-700 bg-amber-50 border-amber-100' },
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
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800 flex items-start gap-2">
          <AlertTriangle className="w-4 h-4 mt-0.5 flex-shrink-0" />
          <span>{loadError}</span>
        </div>
      )}

      <div className="rounded-2xl border border-stone-200 bg-white overflow-hidden shadow-[var(--shadow-card)] min-h-[320px]">
        <div className="p-4 sm:p-6 border-b border-stone-100 flex flex-col lg:flex-row flex-wrap items-stretch lg:items-center gap-3">
          <div className="relative flex-1 min-w-0 w-full sm:min-w-[200px]">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t('auditLog.searchPlaceholder')}
              className="w-full pl-11 pr-4 py-3 rounded-xl border border-stone-200 bg-stone-50/50 focus:bg-white focus:border-brand-500 focus:ring-2 focus:ring-brand-500/15 outline-none text-sm font-medium text-stone-900 placeholder:text-stone-400 transition-all"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="w-full sm:w-52">
              <PremiumSelect
                value={actionFilter}
                onChange={setActionFilter}
                options={actionOptions}
                placeholder={t('auditLog.allActions')}
              />
            </div>
            <button
              type="button"
              onClick={() => void load(page)}
              className="w-11 h-11 rounded-xl border-2 border-stone-200 hover:border-brand-300 hover:bg-brand-50/50 text-stone-600 flex items-center justify-center transition-colors"
              title="Refresh"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="hidden md:block overflow-x-auto p-3 sm:p-4" style={{ WebkitOverflowScrolling: 'touch' }}>
          <table className="w-full border-collapse" style={{ minWidth: '880px' }}>
            <thead>
              <tr>
                <th className={thClass}>
                  <span className="flex items-center gap-2">
                    <Users className="w-3.5 h-3.5 text-brand-600" />
                    {t('auditLog.colUser')}
                  </span>
                </th>
                <th className={thClass}>
                  <span className="flex items-center gap-2">
                    <Activity className="w-3.5 h-3.5 text-brand-600" />
                    {t('auditLog.colAction')}
                  </span>
                </th>
                <th className={thClass}>
                  <span className="flex items-center gap-2">
                    <FileText className="w-3.5 h-3.5 text-brand-600" />
                    {t('auditLog.colDetails')}
                  </span>
                </th>
                <th className={thClass}>
                  <span className="flex items-center gap-2">
                    <Clock className="w-3.5 h-3.5 text-brand-600" />
                    {t('auditLog.colTime')}
                  </span>
                </th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                Array.from({ length: 8 }).map((_, i) => (
                  <tr key={i}>
                    {Array.from({ length: 4 }).map((__, j) => (
                      <td key={j} className={tdClass}>
                        <div className="h-10 rounded-lg bg-stone-50 animate-pulse" />
                      </td>
                    ))}
                  </tr>
                ))
              ) : logs.length === 0 ? (
                <tr>
                  <td colSpan={4} className={`${tdClass} py-16 text-center`}>
                    <p className="text-stone-600 font-semibold">{t('auditLog.noEvents')}</p>
                    <p className="text-xs text-stone-400 mt-1">Try clearing filters or refreshing.</p>
                  </td>
                </tr>
              ) : (
                logs.map((log) => (
                  <tr key={log.id} className="hover:bg-stone-50/80 transition-colors">
                    <td className={tdClass}>
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-brand-100 to-teal-100 flex items-center justify-center text-sm font-bold text-brand-700 shrink-0">
                          {(log.user?.name || '?').slice(0, 2).toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <p className="font-semibold text-stone-900 truncate">{log.user?.name || 'Unknown'}</p>
                          <p className="text-xs text-stone-400 truncate">{log.user?.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className={tdClass}>
                      <ActionBadge action={log.action} />
                    </td>
                    <td className={tdClass}>
                      {formatMeta(log.metadata || {}, t) ?? (
                        <span className="text-xs text-stone-300">—</span>
                      )}
                    </td>
                    <td className={`${tdClass} text-xs text-stone-500 whitespace-nowrap`}>
                      {new Date(log.createdAt).toLocaleString(undefined, {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="md:hidden p-4 space-y-3">
          {loading ? (
            Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-24 rounded-xl bg-stone-50 animate-pulse border border-stone-100" />
            ))
          ) : logs.length === 0 ? (
            <p className="text-center py-10 text-sm text-stone-500 font-medium">{t('auditLog.noEvents')}</p>
          ) : (
            logs.map((log) => (
              <div key={log.id} className="rounded-xl border border-stone-200 p-4 space-y-2.5 bg-white">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-brand-100 to-teal-100 flex items-center justify-center text-xs font-bold text-brand-700 shrink-0">
                      {(log.user?.name || '?').slice(0, 2).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <p className="font-semibold text-stone-900 text-sm truncate">{log.user?.name}</p>
                      <p className="text-xs text-stone-400 truncate">{log.user?.email}</p>
                    </div>
                  </div>
                  <ActionBadge action={log.action} />
                </div>
                <div className="flex items-center justify-between gap-2">
                  {formatMeta(log.metadata || {}, t) ?? <span />}
                  <span className="text-xs text-stone-400 whitespace-nowrap">
                    {new Date(log.createdAt).toLocaleString(undefined, {
                      month: 'short',
                      day: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                </div>
              </div>
            ))
          )}
        </div>

        {!loading && (
          <div className="px-4 sm:px-6 py-4 border-t border-stone-100 bg-stone-50/50 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <p className="text-xs text-stone-500">
              {t('auditLog.totalEventsLabel', { total: String(total) })}
              {counts.login > 0 ? ` · ${counts.login} logins` : ''}
            </p>
            {pages > 1 && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => void load(page - 1)}
                  disabled={page <= 1}
                  className="p-2 rounded-lg border border-stone-200 hover:bg-white disabled:opacity-40 transition-colors"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <span className="text-xs font-medium text-stone-600 tabular-nums">
                  {t('auditLog.page', { page: String(page), pages: String(pages) })}
                </span>
                <button
                  type="button"
                  onClick={() => void load(page + 1)}
                  disabled={page >= pages}
                  className="p-2 rounded-lg border border-stone-200 hover:bg-white disabled:opacity-40 transition-colors"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
