'use client';

/**
 * HR Analytics — wired to /api/hrms/analytics.
 * Range selector triggers fresh data fetch; charts render from real aggregates.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import {
  BarChart3, Users, TrendingUp, CalendarDays, Award, Download, Sparkles,
  ArrowUpRight, ArrowDownRight, Clock, RefreshCw, ChevronDown, Calendar,
  Wallet, Shield, Briefcase,
} from 'lucide-react';
import {
  PageHeader, StatCard, SectionCard, Pill, Button, Skeleton, EmptyState, cx,
} from '@/components/hrms/ui';
import { api, getActiveRole, toastError, toastSuccess } from '@/lib/hrms-api';
import type { HrmsRole } from '@/lib/hrms-db';
import { hasHrmsPermission } from '@/lib/hrms-permissions';
import { useLocale } from '@/components/providers/LocaleProvider';

type Range = '30d' | '90d' | '12m';
const RANGE_LABELS: Record<Range, string> = { '30d': '30 days', '90d': '90 days', '12m': '12 months' };

interface AnalyticsResponse {
  role: string;
  range: Range;
  summary: {
    headcount: { current: number; change: number; trend: 'up' | 'down' };
    attrition: { rate: number; change: number; trend: 'up' | 'down' };
    tenure: { years: number; months: number };
    performance: { average: number; outOf: number; change: number; trend: 'up' | 'down' };
  };
  departments: { id: string; name: string; code: string; members: number; total: number }[];
  attritionByDepartment: { department: string; count: number; rate: number }[];
  attendance: { rate: number; totalRecords: number; presentRecords: number };
  leaves: { approved: number; pending: number; rejected: number; total: number };
  diversity: { gender: string; count: number; percentage: number }[];
  hiring: { monthlyTrend: { month: string; count: number }[] };
  training: { completionRate: number; completed: number; total: number };
}

const DEPT_GRADIENTS = [
  'from-violet-500 to-fuchsia-600',
  'from-brand-500 to-teal-600',
  'from-amber-500 to-orange-600',
  'from-emerald-500 to-green-600',
  'from-pink-500 to-rose-600',
  'from-sky-500 to-indigo-600',
  'from-stone-500 to-stone-700',
];

// Reports surfaced in the export menu — IDs match the /api/hrms/reports
// catalog. Permission filtering is applied at render time.
type ExportItem = {
  id: string;
  label: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
  rolesAllowed: HrmsRole[];
};
const EXPORT_ITEMS: ExportItem[] = [
  { id: 'headcount_by_dept',         label: 'Headcount by department', description: 'Active employees per dept',     icon: Users,        rolesAllowed: ['SUPER_ADMIN','HR_ADMIN','HR_MANAGER'] },
  { id: 'attrition_summary',         label: 'Attrition summary',       description: 'Last 12 months separations',     icon: TrendingUp,   rolesAllowed: ['SUPER_ADMIN','HR_ADMIN','HR_MANAGER'] },
  { id: 'attendance_register',       label: 'Attendance register',     description: 'Last 30 days, daily',            icon: Clock,        rolesAllowed: ['SUPER_ADMIN','HR_ADMIN','HR_MANAGER'] },
  { id: 'leave_balance',             label: 'Leave balance',           description: 'Per-employee leave balances',    icon: Calendar,     rolesAllowed: ['SUPER_ADMIN','HR_ADMIN','HR_MANAGER'] },
  { id: 'payroll_register',          label: 'Payroll register',        description: 'Latest payroll run payslips',    icon: Wallet,       rolesAllowed: ['SUPER_ADMIN','HR_ADMIN','PAYROLL_ADMIN'] },
  { id: 'performance_review_status', label: 'Performance reviews',     description: 'Cycle status & ratings',         icon: Award,        rolesAllowed: ['SUPER_ADMIN','HR_ADMIN','HR_MANAGER'] },
  { id: 'recruitment_funnel',        label: 'Recruitment funnel',      description: 'Pipeline by stage',              icon: Briefcase,    rolesAllowed: ['SUPER_ADMIN','HR_ADMIN','HR_MANAGER'] },
  { id: 'compliance_register',       label: 'Compliance register',     description: 'PF / ESI / PT / LWF',            icon: Shield,       rolesAllowed: ['SUPER_ADMIN','HR_ADMIN','PAYROLL_ADMIN'] },
];

export default function AnalyticsPage() {
  const { t } = useLocale();
  const router = useRouter();

  const [role, setRole] = useState<HrmsRole | null>(null);
  const [authChecked, setAuthChecked] = useState(false);

  const [range, setRange] = useState<Range>('90d');
  const [data, setData] = useState<AnalyticsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [exportingId, setExportingId] = useState<string | null>(null);
  const [exportOpen, setExportOpen] = useState(false);
  const [lastUpdatedAt, setLastUpdatedAt] = useState<Date>(new Date());
  const exportMenuRef = useRef<HTMLDivElement>(null);

  // ── Permission gate: read role from session and redirect anyone without
  // VIEW_HR_ANALYTICS to the dashboard so we don't leak workforce data.
  useEffect(() => {
    setRole(getActiveRole());
    setAuthChecked(true);
  }, []);
  const canView = !!role && hasHrmsPermission(role, 'VIEW_HR_ANALYTICS');
  const canExport = !!role && hasHrmsPermission(role, 'EXPORT_REPORTS');
  useEffect(() => {
    if (authChecked && role && !canView) {
      toastError('Access denied', 'Analytics is available to HR Admins & Payroll only');
      router.replace('/hrms/dashboard');
    }
  }, [authChecked, role, canView, router]);

  const fetchAnalytics = useCallback(async () => {
    setRefreshing(true);
    setError(null);
    try {
      const res = await api.get<AnalyticsResponse>('/api/hrms/analytics', { range });
      setData(res);
      setLastUpdatedAt(new Date());
    } catch (e) {
      const msg = (e as Error).message || 'Failed to load analytics';
      setError(msg);
      toastError('Analytics', msg);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [range]);

  useEffect(() => { if (canView) void fetchAnalytics(); }, [fetchAnalytics, canView]);

  // ── Live "x ago" ticker — updates every 15s without re-fetching data.
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 15_000);
    return () => clearInterval(id);
  }, []);
  const lastUpdatedLabel = useMemo(() => {
    const diff = Math.max(0, Math.round((now - lastUpdatedAt.getTime()) / 1000));
    if (diff < 5) return 'just now';
    if (diff < 60) return `${diff}s ago`;
    if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
    return lastUpdatedAt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }, [now, lastUpdatedAt]);

  // ── Close export menu on outside click / Escape
  useEffect(() => {
    if (!exportOpen) return;
    const onDown = (e: MouseEvent) => {
      if (!exportMenuRef.current?.contains(e.target as Node)) setExportOpen(false);
    };
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setExportOpen(false); };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [exportOpen]);

  const handleExport = async (item: ExportItem) => {
    setExportingId(item.id);
    setExportOpen(false);
    try {
      const params = new URLSearchParams({ id: item.id, format: 'csv' });
      if (role) params.set('role', role);
      const res = await fetch(`/api/hrms/reports?${params.toString()}`);
      if (!res.ok) {
        const msg = res.status === 403 ? 'You don’t have permission for this report.' : `Export failed (${res.status})`;
        throw new Error(msg);
      }
      const blob = await res.blob();
      const blobUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = blobUrl;
      a.download = `${item.id}-${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(blobUrl);
      toastSuccess('Exported', `${item.label} downloaded.`);
    } catch (e) {
      toastError('Export failed', (e as Error).message);
    } finally {
      setExportingId(null);
    }
  };

  // Reports the current role can export.
  const visibleExports = useMemo(() => {
    if (!role) return [] as ExportItem[];
    return EXPORT_ITEMS.filter((it) => it.rolesAllowed.includes(role));
  }, [role]);

  // ── Pre-auth & permission states
  if (!authChecked) {
    return (
      <div className="p-3 sm:p-5 lg:p-6 max-w-7xl mx-auto space-y-4">
        <Skeleton className="h-32 rounded-3xl" />
      </div>
    );
  }

  if (loading) {
    return (
      <div className="p-3 sm:p-5 lg:p-6 max-w-7xl mx-auto space-y-4 sm:space-y-6">
        <Skeleton className="h-32 rounded-3xl" />
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4">
          {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-28 rounded-2xl" />)}
        </div>
        <Skeleton className="h-72 rounded-2xl" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="p-3 sm:p-5 lg:p-6 max-w-7xl mx-auto">
        <SectionCard padding="md">
          <EmptyState icon={BarChart3} title="Couldn't load analytics" description={error ?? 'Try refreshing.'} />
        </SectionCard>
      </div>
    );
  }

  const { summary, departments, attendance, leaves, diversity, hiring, training } = data;
  const maxDept = Math.max(...departments.map((d) => d.total), 1);
  const trendPoints = hiring.monthlyTrend.map((m) => m.count);

  return (
    <div className="p-3 sm:p-5 lg:p-6 max-w-7xl mx-auto space-y-4 sm:space-y-6 min-w-0">
      <PageHeader
        eyebrow={t('analytics.eyebrow')}
        title={t('analytics.title')}
        description={t('analytics.description')}
        icon={BarChart3}
        accent="sky"
        breadcrumbs={[{ label: 'HRMS', href: '/hrms/dashboard' }, { label: 'Analytics' }]}
        actions={
          <div className="w-full lg:w-auto flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
            {/* Range selector — always visible, never causes scroll */}
            <div className="w-full sm:w-auto flex sm:inline-flex p-0.5 rounded-xl bg-stone-100 border border-stone-200 shadow-inner">
              {(['30d', '90d', '12m'] as Range[]).map((r) => (
                <button
                  key={r}
                  onClick={() => setRange(r)}
                  className={cx(
                    'flex-1 sm:flex-none px-3 py-1.5 text-xs font-semibold rounded-lg transition-all whitespace-nowrap',
                    range === r
                      ? 'bg-white text-stone-900 shadow-sm ring-1 ring-stone-200/60'
                      : 'text-stone-500 hover:text-stone-800 hover:bg-stone-50',
                  )}
                >{RANGE_LABELS[r]}</button>
              ))}
            </div>
            {/* Single row of actions — flex-wrap on tiny screens */}
            <div className="flex flex-wrap items-center gap-2">
              {/* ONE refresh button — toggles auto-refresh on long-press or via modifier, but simple click just refreshes */}
              <button
                type="button"
                onClick={() => void fetchAnalytics()}
                disabled={refreshing}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-stone-200 bg-white text-xs font-semibold text-stone-700 hover:bg-stone-50 transition disabled:opacity-60 disabled:cursor-not-allowed"
                aria-label={refreshing ? 'Refreshing data' : 'Refresh data'}
              >
                <RefreshCw className={cx('w-3.5 h-3.5', refreshing && 'animate-spin')} />
                <span className="hidden sm:inline">{refreshing ? 'Refreshing…' : 'Refresh'}</span>
                <span className="sm:hidden">{refreshing ? '…' : '↻'}</span>
              </button>
              {/* Export menu — fixed positioning to avoid clipping */}
              {canExport && (
                <div ref={exportMenuRef} className="relative">
                  <button
                    type="button"
                    onClick={() => setExportOpen((v) => !v)}
                    disabled={exportingId !== null}
                    className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-br from-brand-500 to-teal-600 text-white text-xs font-semibold shadow-sm hover:shadow-md hover:brightness-105 transition disabled:opacity-60 disabled:cursor-not-allowed"
                    aria-haspopup="menu"
                    aria-expanded={exportOpen}
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">{exportingId ? 'Exporting…' : 'Export'}</span>
                    <span className="sm:hidden">{exportingId ? '…' : 'Export'}</span>
                    <ChevronDown className={cx('w-3.5 h-3.5 transition-transform', exportOpen && 'rotate-180')} />
                  </button>
                  <AnimatePresence>
                    {exportOpen && (
                      <motion.div
                        initial={{ opacity: 0, y: -6, scale: 0.98 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: -6, scale: 0.98 }}
                        transition={{ duration: 0.14 }}
                        className="absolute right-0 top-full mt-2 z-[100] w-80 max-w-[calc(100vw-2rem)] rounded-xl border border-stone-200 bg-white shadow-2xl overflow-hidden"
                        role="menu"
                        style={{ maxHeight: 'min(60vh, 480px)' }}
                      >
                        <div className="px-3 py-2 border-b border-stone-100 bg-stone-50/60">
                          <p className="text-[10px] font-bold uppercase tracking-wider text-stone-500">Download as CSV</p>
                        </div>
                        <ul className="overflow-y-auto py-1" style={{ maxHeight: 'calc(min(60vh, 480px) - 40px)' }}>
                          {visibleExports.length === 0 ? (
                            <li className="px-3 py-6 text-center text-sm text-stone-400">No reports available for your role.</li>
                          ) : visibleExports.map((it) => {
                            const Icon = it.icon;
                            const busy = exportingId === it.id;
                            return (
                              <li key={it.id}>
                                <button
                                  type="button"
                                  onClick={() => void handleExport(it)}
                                  disabled={busy || exportingId !== null}
                                  className="w-full flex items-start gap-3 px-3 py-2.5 hover:bg-stone-50 transition-colors text-left disabled:opacity-60"
                                  role="menuitem"
                                >
                                  <span className="w-8 h-8 rounded-lg bg-gradient-to-br from-stone-100 to-stone-200 text-stone-700 flex items-center justify-center flex-shrink-0">
                                    <Icon className="w-4 h-4" />
                                  </span>
                                  <span className="flex-1 min-w-0">
                                    <span className="block text-sm font-semibold text-stone-900 truncate">{it.label}</span>
                                    <span className="block text-[11px] text-stone-500 truncate">{it.description}</span>
                                  </span>
                                  <span className="flex-shrink-0 mt-0.5">
                                    {busy
                                      ? <RefreshCw className="w-3.5 h-3.5 text-stone-400 animate-spin" />
                                      : <Download className="w-3.5 h-3.5 text-stone-300" />}
                                  </span>
                                </button>
                              </li>
                            );
                          })}
                        </ul>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              )}
            </div>
          </div>
        }
      />

      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-stone-400 -mt-2 sm:-mt-3 ml-0.5">
        <span className="inline-flex items-center gap-1.5">
          <RefreshCw className={cx('w-3 h-3', refreshing && 'animate-spin')} />
          Last updated <span className="text-stone-600 font-medium">{lastUpdatedLabel}</span>
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4">
        <StatCard label="Headcount" value={summary.headcount.current} icon={Users} accent="brand"
          delta={summary.headcount.change} deltaLabel="vs previous period" />
        <StatCard label="Attrition rate" value={`${summary.attrition.rate}%`} icon={TrendingUp} accent="rose"
          delta={-summary.attrition.change} deltaLabel="lower is better" />
        <StatCard label="Avg tenure" value={`${summary.tenure.years} yrs`} icon={CalendarDays} accent="violet"
          hint={`${summary.tenure.months} months avg`} />
        <StatCard label="Performance avg" value={`${summary.performance.average} / ${summary.performance.outOf}`} icon={Award} accent="amber"
          delta={summary.performance.change} deltaLabel="vs previous period" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6 min-w-0">
        <SectionCard
          title="Department-wise headcount"
          description="Active employees per department"
          actions={<Pill tone="sky">{departments.length} depts</Pill>}
        >
          {departments.length === 0 ? (
            <EmptyState icon={Users} title="No departments yet" />
          ) : (
            <ul className="space-y-3.5 min-w-0">
              {departments.map((d, i) => {
                const pct = Math.round((d.total / maxDept) * 100);
                const grad = DEPT_GRADIENTS[i % DEPT_GRADIENTS.length];
                return (
                  <motion.li
                    key={d.id}
                    initial={{ opacity: 0, x: -12 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.04 }}
                  >
                    <button
                      type="button"
                      onClick={() => router.push(`/hrms/employees?dept=${encodeURIComponent(d.id)}`)}
                      className="w-full text-left group rounded-lg p-2 -mx-2 hover:bg-stone-50 transition-colors"
                      title={`View ${d.total} employees in ${d.name}`}
                    >
                      <div className="flex items-center justify-between text-sm mb-1.5">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className={cx('w-2 h-2 rounded-full flex-shrink-0 bg-gradient-to-br', grad)} />
                          <span className="font-semibold text-stone-800 truncate group-hover:text-brand-700 transition-colors">{d.name}</span>
                        </div>
                        <div className="flex items-center gap-2 flex-shrink-0">
                          <span className="text-stone-500 font-mono text-xs tabular-nums">{d.total}</span>
                          <span className="text-[10px] text-stone-400 font-medium">{pct}%</span>
                        </div>
                      </div>
                      <div className="relative h-3 rounded-full bg-stone-100 overflow-hidden ring-1 ring-stone-100">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${pct}%` }}
                          transition={{ duration: 0.8, delay: i * 0.05, ease: 'easeOut' }}
                          className={cx('h-full rounded-full bg-gradient-to-r transition-all duration-300 group-hover:brightness-110', grad)}
                        />
                      </div>
                    </button>
                  </motion.li>
                );
              })}
            </ul>
          )}
        </SectionCard>

        <SectionCard
          title="Hiring trend"
          description={`New hires by month — ${RANGE_LABELS[range]}`}
          actions={
            <Pill tone="emerald" icon={Sparkles}>
              {trendPoints.reduce((a, b) => a + b, 0)} hires
            </Pill>
          }
        >
          {trendPoints.length === 0 ? (
            <EmptyState icon={TrendingUp} title="No hires in this range" />
          ) : (
            <TrendChart points={trendPoints} labels={hiring.monthlyTrend.map((m) => m.month)} />
          )}
        </SectionCard>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6 min-w-0">
        <SectionCard title="Attrition by department" description="Departures vs current size" className="lg:col-span-2">
          {data.attritionByDepartment.filter((a) => a.count > 0).length === 0 ? (
            <div className="flex flex-col items-center justify-center py-10 px-4 text-center">
              <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-emerald-50 to-teal-50 border border-emerald-100 flex items-center justify-center mb-4">
                <TrendingUp className="w-8 h-8 text-emerald-500" />
              </div>
              <h3 className="text-base font-semibold text-stone-800 mb-1">No attrition data available</h3>
              <p className="text-sm text-stone-500 max-w-xs mx-auto mb-4">
                No employee departures have been recorded in the selected period. This indicates healthy retention across all departments.
              </p>
              <div className="flex items-center gap-2 text-xs text-stone-400 bg-stone-50 px-3 py-1.5 rounded-lg">
                <span className="w-2 h-2 rounded-full bg-emerald-400" />
                <span>All departments stable · 0 departures</span>
              </div>
            </div>
          ) : (
            <ul className="space-y-2.5">
              {data.attritionByDepartment
                .filter((a) => a.count > 0)
                .sort((a, b) => b.rate - a.rate)
                .slice(0, 8)
                .map((a, i) => (
                  <li key={a.department} className="flex items-center gap-3">
                    <span className="text-xs font-mono text-stone-400 w-5 tabular-nums">{i + 1}.</span>
                    <span className="text-sm font-semibold text-stone-800 flex-1 truncate">{a.department}</span>
                    <span className="text-xs font-mono text-stone-500 tabular-nums">{a.count} left</span>
                    <Pill tone={a.rate > 10 ? 'rose' : a.rate > 5 ? 'amber' : 'emerald'}>
                      {a.rate.toFixed(1)}%
                    </Pill>
                  </li>
                ))}
            </ul>
          )}
        </SectionCard>

        <div className="space-y-4 sm:space-y-6">
          <SectionCard
            title="Attendance"
            description="Present rate across the selected range"
            actions={<Pill tone="brand" icon={Clock}>{attendance.rate}%</Pill>}
          >
            <div className="space-y-3.5 text-sm">
              {/* Headline ratio */}
              <div className="flex items-end gap-2 -mb-1">
                <span className="text-3xl font-extrabold text-stone-900 leading-none tabular-nums">{attendance.rate}%</span>
                <span className="text-[11px] text-stone-500 mb-0.5">
                  {attendance.presentRecords.toLocaleString()} / {attendance.totalRecords.toLocaleString()} records
                </span>
              </div>
              <div className="h-2.5 rounded-full bg-stone-100 overflow-hidden ring-1 ring-stone-100">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${attendance.rate}%` }}
                  transition={{ duration: 0.7, ease: 'easeOut' }}
                  className="h-full rounded-full bg-gradient-to-r from-brand-500 to-teal-600"
                />
              </div>
              <VisualRow label="Total records"   value={attendance.totalRecords}   max={attendance.totalRecords} tone="stone" />
              <VisualRow label="Present"         value={attendance.presentRecords} max={attendance.totalRecords} tone="emerald" />
            </div>
          </SectionCard>

          <SectionCard
            title="Leaves"
            description="Approved · pending · rejected mix"
            actions={<Pill tone="violet">{leaves.total} total</Pill>}
          >
            <div className="space-y-3 text-sm">
              <VisualRow label="Approved" value={leaves.approved} max={leaves.total || 1} tone="emerald" />
              <VisualRow label="Pending"  value={leaves.pending}  max={leaves.total || 1} tone="amber" />
              <VisualRow label="Rejected" value={leaves.rejected} max={leaves.total || 1} tone="rose" />
            </div>
          </SectionCard>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6 min-w-0">
        <SectionCard title="Diversity" description="Gender distribution of active workforce">
          {diversity.length === 0 ? (
            <EmptyState icon={Users} title="No data" />
          ) : (
            <ul className="space-y-3">
              {diversity.map((d, i) => (
                <li key={d.gender} className="group">
                  <div className="flex items-center justify-between text-sm mb-1">
                    <span className="font-semibold text-stone-800">{d.gender}</span>
                    <span className="text-stone-500 font-mono text-xs tabular-nums">{d.count} ({d.percentage}%)</span>
                  </div>
                  <div className="h-2.5 rounded-full bg-stone-100 overflow-hidden ring-1 ring-stone-50">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${d.percentage}%` }}
                      transition={{ duration: 0.7, delay: 0.2 + i * 0.08, ease: 'easeOut' }}
                      className={cx('h-full rounded-full bg-gradient-to-r', DEPT_GRADIENTS[i % DEPT_GRADIENTS.length])}
                    />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </SectionCard>

        <SectionCard
          title="Training completion"
          description="Enrollments completed in this period"
          actions={<Pill tone="emerald">{training.completionRate}%</Pill>}
        >
          <div className="flex items-end gap-3 mb-3">
            <span className="text-3xl font-extrabold text-stone-900 tabular-nums">{training.completionRate}%</span>
            <span className="text-xs text-stone-500 mb-1.5">
              {training.completed.toLocaleString()} of {training.total.toLocaleString()} completed
            </span>
          </div>
          <div className="h-3 rounded-full bg-stone-100 overflow-hidden ring-1 ring-stone-100">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${training.completionRate}%` }}
              transition={{ duration: 0.8, ease: 'easeOut' }}
              className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-green-600"
            />
          </div>
        </SectionCard>
      </div>
    </div>
  );
}

// VisualRow — label + count + animated mini bar. Tone drives the gradient.
function VisualRow({
  label, value, max, tone = 'stone',
}: { label: string; value: number; max: number; tone?: 'emerald' | 'amber' | 'rose' | 'brand' | 'violet' | 'stone' }) {
  const pct = max > 0 ? Math.max(0, Math.min(100, (value / max) * 100)) : 0;
  const grad: Record<string, string> = {
    emerald: 'from-emerald-500 to-green-600',
    amber:   'from-amber-500 to-orange-600',
    rose:    'from-rose-500 to-pink-600',
    brand:   'from-brand-500 to-teal-600',
    violet:  'from-violet-500 to-fuchsia-600',
    stone:   'from-stone-400 to-stone-600',
  };
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-xs">
        <span className="text-stone-600 font-medium">{label}</span>
        <span className="font-mono tabular-nums text-stone-700 font-semibold">
          {value.toLocaleString()}
          <span className="ml-1 text-[10px] text-stone-400">{Math.round(pct)}%</span>
        </span>
      </div>
      <div className="h-1.5 rounded-full bg-stone-100 overflow-hidden">
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${pct}%` }}
          transition={{ duration: 0.6, ease: 'easeOut' }}
          className={cx('h-full rounded-full bg-gradient-to-r', grad[tone])}
        />
      </div>
    </div>
  );
}

// TrendChart — interactive area + line chart. Hovering shows a vertical guide,
// a highlighted point and a floating tooltip with the month label and count.
function TrendChart({ points, labels }: { points: number[]; labels: string[] }) {
  const w = 700;
  const h = 220;
  const pad = 32;
  const min = 0;
  const max = Math.max(...points, 1) + 1;
  const xStep = points.length > 1 ? (w - pad * 2) / (points.length - 1) : 0;

  const coords = useMemo(() =>
    points.map((v, i) => {
      const x = pad + i * xStep;
      const y = pad + (1 - (v - min) / (max - min)) * (h - pad * 2);
      return [x, y] as const;
    }), [points, xStep, max]);

  const path = coords.map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${x},${y}`).join(' ');
  const area = coords.length
    ? `${path} L${coords[coords.length - 1][0]},${h - pad} L${coords[0][0]},${h - pad} Z`
    : '';
  const total = points.reduce((a, b) => a + b, 0);
  const trend = points.length > 1 ? points[points.length - 1] - points[0] : 0;
  const peak = Math.max(...points, 0);

  // Hover state — index + relative position used for tooltip placement.
  const svgRef = useRef<SVGSVGElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const [hover, setHover] = useState<{ idx: number; clientX: number; clientY: number } | null>(null);

  function handleMove(e: React.MouseEvent<SVGSVGElement>) {
    if (!svgRef.current || coords.length === 0) return;
    const rect = svgRef.current.getBoundingClientRect();
    const localX = ((e.clientX - rect.left) / rect.width) * w;
    let nearest = 0;
    let bestDist = Infinity;
    coords.forEach(([cx], i) => {
      const d = Math.abs(cx - localX);
      if (d < bestDist) { bestDist = d; nearest = i; }
    });
    setHover({ idx: nearest, clientX: e.clientX, clientY: e.clientY });
  }

  const hoverPoint = hover ? coords[hover.idx] : null;
  const tooltip = useMemo(() => {
    if (!hover || !wrapRef.current) return null;
    const wrapRect = wrapRef.current.getBoundingClientRect();
    return {
      x: hover.clientX - wrapRect.left,
      y: hover.clientY - wrapRect.top,
      label: labels[hover.idx] ?? '',
      count: points[hover.idx] ?? 0,
    };
  }, [hover, labels, points]);

  return (
    <div ref={wrapRef} className="relative w-full">
      <svg
        ref={svgRef}
        viewBox={`0 0 ${w} ${h}`}
        className="w-full h-44 sm:h-56 cursor-crosshair"
        onMouseMove={handleMove}
        onMouseLeave={() => setHover(null)}
      >
        <defs>
          <linearGradient id="hireFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#0d9488" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#0d9488" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="hireLine" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#0d9488" />
            <stop offset="100%" stopColor="#14b8a6" />
          </linearGradient>
        </defs>
        {Array.from({ length: 5 }).map((_, i) => (
          <line key={i} x1={pad} x2={w - pad} y1={pad + ((h - pad * 2) / 4) * i} y2={pad + ((h - pad * 2) / 4) * i}
            stroke="#e7e5e4" strokeDasharray="4 5" strokeWidth="1" />
        ))}
        {area && <path d={area} fill="url(#hireFill)" />}
        {path && (
          <motion.path
            d={path}
            fill="none"
            stroke="url(#hireLine)"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 1.0, ease: 'easeInOut' }}
          />
        )}
        {hoverPoint && (
          <line x1={hoverPoint[0]} x2={hoverPoint[0]} y1={pad} y2={h - pad}
            stroke="#0d9488" strokeOpacity="0.35" strokeDasharray="3 4" strokeWidth="1.25" />
        )}
        {coords.map(([x, y], i) => {
          const active = hover?.idx === i;
          return (
            <circle
              key={i}
              cx={x}
              cy={y}
              r={active ? 6 : 4}
              fill="#fff"
              stroke="#0d9488"
              strokeWidth={active ? 3 : 2}
              className="transition-[r]"
            />
          );
        })}
        {coords.map(([x], i) => (
          <text key={`l${i}`} x={x} y={h - 8} textAnchor="middle" fill="#a8a29e" fontSize="10" fontWeight="600">
            {labels[i]?.slice(5) ?? ''}
          </text>
        ))}
      </svg>

      {/* Hover tooltip */}
      <AnimatePresence>
        {tooltip && (
          <motion.div
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.12 }}
            className="absolute pointer-events-none z-10 px-2.5 py-1.5 rounded-lg bg-stone-900 text-white text-[11px] font-semibold shadow-xl"
            style={{
              left: Math.min(Math.max(tooltip.x - 50, 4), (wrapRef.current?.clientWidth ?? 9999) - 110),
              top: Math.max(tooltip.y - 48, 4),
              minWidth: 96,
            }}
          >
            <p className="text-stone-300 text-[10px] uppercase tracking-wider font-bold">{tooltip.label}</p>
            <p className="text-base font-extrabold tabular-nums leading-tight">{tooltip.count} {tooltip.count === 1 ? 'hire' : 'hires'}</p>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="mt-2 flex flex-wrap items-center gap-x-5 gap-y-1 text-[11px] text-stone-500">
        <span>Total <span className="font-bold text-stone-800 tabular-nums">{total}</span></span>
        <span>Peak <span className="font-bold text-stone-800 tabular-nums">{peak}</span></span>
        <span className="inline-flex items-center gap-1">
          Trend
          <span className={cx('font-bold inline-flex items-center', trend >= 0 ? 'text-emerald-600' : 'text-rose-600')}>
            {trend >= 0 ? <ArrowUpRight className="w-3 h-3" /> : <ArrowDownRight className="w-3 h-3" />}
            <span className="tabular-nums">{Math.abs(trend)}</span>
          </span>
        </span>
      </div>
    </div>
  );
}
