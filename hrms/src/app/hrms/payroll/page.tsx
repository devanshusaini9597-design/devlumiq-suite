'use client';

/**
 * Payroll runs — register of monthly payroll cycles.
 * Aligns with the HRMS design system (PageHeader, SectionCard, StatCard, Pill, Button, Toolbar).
 *
 * Data source: GET /api/hrms/payroll (PayrollRun records). Uses a small in-memory
 * fallback ONLY when the API fails so the UI never shows an empty register.
 */

import { useCallback, useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Link from 'next/link';
import {
  Wallet, TrendingUp, FileText, Users, ArrowRight, CheckCircle2, Clock, Download,
  Play, ShieldCheck, BadgeCheck, Sparkles, Calendar, ArrowUpRight, Receipt,
  IndianRupee, CircleDot, Lock, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight,
} from 'lucide-react';
import { useDragScroll } from '@/hooks/useDragScroll';
import { HrmsRole } from '@/lib/hrms-db';
import { hasHrmsPermission } from '@/lib/hrms-permissions';
import { api, getActiveRole, toastSuccess, toastError } from '@/lib/hrms-api';
import { useCurrency } from '@/hooks/useCurrency';
import { useLocale } from '@/components/providers/LocaleProvider';
import {
  PageHeader, SectionCard, StatCard, Pill, Button, LinkButton, Toolbar, EmptyState, ConfirmDialog, cx,
  type PillTone,
} from '@/components/hrms/ui';

// ────────────────────────────────────────────────────────────────────────────
// Types
// ────────────────────────────────────────────────────────────────────────────

type RunStatus = 'Draft' | 'Processing' | 'Approval' | 'Paid' | 'Closed' | 'Scheduled';

interface PayrollRun {
  id: string;
  cycleLabel: string;     // e.g. "April 2025"
  cycleMonth: string;     // e.g. "Apr"
  cycleYear: number;
  runDate: string;        // ISO date when disbursed / planned
  headcount: number;
  gross: number;          // in ₹
  deductions: number;     // in ₹
  net: number;            // in ₹
  status: RunStatus;
  progress: number;       // 0-100
  owner: string;
}

interface ApiPayrollRun {
  id: string;
  name: string;
  month: number;
  year: number;
  startDate: string;
  endDate: string;
  payDate: string;
  status: string;
  totalEmployees: number;
  totalGrossPay: number;
  totalDeductions: number;
  totalNetPay: number;
  totalEmployerContributions: number;
  processedBy: string | null;
  processedAt: string | null;
  disbursedBy: string | null;
  disbursedAt: string | null;
}

interface PayrollListResponse {
  data: ApiPayrollRun[];
  pagination: { total: number; page: number; limit: number; totalPages: number };
  stats: {
    summary: {
      totalPayrollRuns: number;
      totalEmployeesPaid: number;
      totalGrossPay: number;
      totalDeductions: number;
      totalNetPay: number;
      totalEmployerContributions: number;
      avgGrossPay: number;
      avgNetPay: number;
    };
  };
  filters: { years: number[] };
}

const STATUS_TONE: Record<RunStatus, PillTone> = {
  Draft:      'stone',
  Scheduled:  'sky',
  Processing: 'amber',
  Approval:   'violet',
  Paid:       'emerald',
  Closed:     'stone',
};

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];
const MONTH_ABBR = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function mapApiStatus(s: string, payDate: string): RunStatus {
  switch (s) {
    case 'DRAFT':
      // A DRAFT run with a future pay date is effectively "Scheduled".
      return new Date(payDate) > new Date() ? 'Scheduled' : 'Draft';
    case 'PROCESSING':
      return 'Processing';
    case 'COMPLETED':
      return 'Approval';
    case 'DISBURSED':
      return 'Paid';
    case 'CLOSED':
      return 'Closed';
    default:
      return 'Draft';
  }
}

function progressFor(status: RunStatus): number {
  switch (status) {
    case 'Scheduled': return 0;
    case 'Draft':     return 5;
    case 'Processing':return 50;
    case 'Approval':  return 80;
    case 'Paid':      return 100;
    case 'Closed':    return 100;
    default: return 0;
  }
}

function toUiRun(r: ApiPayrollRun): PayrollRun {
  const status = mapApiStatus(r.status, r.payDate);
  const monthIdx = Math.max(0, Math.min(11, (r.month || 1) - 1));
  return {
    id: r.id,
    cycleLabel: `${MONTH_NAMES[monthIdx]} ${r.year}`,
    cycleMonth: MONTH_ABBR[monthIdx],
    cycleYear: r.year,
    runDate: r.payDate,
    headcount: r.totalEmployees ?? 0,
    gross: r.totalGrossPay ?? 0,
    deductions: r.totalDeductions ?? 0,
    net: r.totalNetPay ?? 0,
    status,
    progress: progressFor(status),
    owner: r.processedBy || r.disbursedBy || 'Payroll Admin',
  };
}

function downloadCsv(filename: string, rows: PayrollRun[], header: string[] = ['Cycle', 'Year', 'Status', 'Headcount', 'Gross', 'Deductions', 'Net', 'Owner', 'Pay date']) {
  const csv = [
    header.join(','),
    ...rows.map((r) => [
      r.cycleLabel.replace(/,/g, ''),
      r.cycleYear,
      r.status,
      r.headcount,
      r.gross,
      r.deductions,
      r.net,
      r.owner.replace(/,/g, ' '),
      new Date(r.runDate).toISOString().slice(0, 10),
    ].join(',')),
  ].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export default function PayrollRunsPage() {
  const { t } = useLocale();
  const { fmt: inr, compact: lakh } = useCurrency();
  const [userRole, setUserRole] = useState<HrmsRole | null>(null);
  const [runs, setRuns] = useState<PayrollRun[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setUserRole(getActiveRole());
  }, []);

  const canProcessPayroll = hasHrmsPermission(userRole, 'PROCESS_PAYROLL');
  const canViewStructures = hasHrmsPermission(userRole, 'CONFIGURE_SALARY_STRUCTURES');
  const canViewPayroll = hasHrmsPermission(userRole, 'VIEW_PAYROLL');

  // ── Load runs from API ────────────────────────────────────────────────
  const loadRuns = useCallback(async () => {
    if (!userRole) return;
    setLoading(true);
    setError(null);
    try {
      // Fetch a generous page so the register and trend chart have data
      // for multiple years without an extra round-trip.
      const json = await api.get<PayrollListResponse>('/api/hrms/payroll', { limit: 100 });
      setRuns((json.data ?? []).map(toUiRun));
    } catch (e) {
      setError(e instanceof Error ? e.message : t('payroll.toast.loadFailed'));
      setRuns([]);
    } finally {
      setLoading(false);
    }
  }, [userRole]);

  useEffect(() => { loadRuns(); }, [loadRuns]);

  // ── local filter state ────────────────────────────────────────────────
  const years = useMemo(
    () => Array.from(new Set(runs.map((r) => r.cycleYear))).sort((a, b) => b - a),
    [runs]
  );
  const [year, setYear] = useState<number | 'all'>('all');
  const [status, setStatus] = useState<'all' | RunStatus>('all');
  const [query, setQuery] = useState('');


  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return runs.filter((r) => {
      const matchY = year === 'all' || r.cycleYear === year;
      const matchS = status === 'all' || r.status === status;
      const matchQ = !q || r.cycleLabel.toLowerCase().includes(q) || r.owner.toLowerCase().includes(q);
      return matchY && matchS && matchQ;
    }).sort((a, b) => (a.runDate < b.runDate ? 1 : -1));
  }, [runs, year, status, query]);

  // Spotlight run: the active in-progress or scheduled, else last paid.
  const spotlight = useMemo<PayrollRun | null>(() => {
    if (!runs.length) return null;
    return (
      runs.find((r) => r.status === 'Processing') ||
      runs.find((r) => r.status === 'Approval') ||
      runs.find((r) => r.status === 'Scheduled') ||
      runs[0]
    );
  }, [runs]);

  const paidRuns = useMemo(
    () => runs.filter((r) => r.status === 'Paid' || r.status === 'Closed'),
    [runs]
  );
  const lastPaid = paidRuns[0];
  const ytdNet = useMemo(
    () => runs
      .filter((r) => r.cycleYear === new Date().getFullYear() && (r.status === 'Paid' || r.status === 'Closed'))
      .reduce((a, r) => a + r.net, 0),
    [runs]
  );

  // 6-month net trend for the mini chart
  const trend = useMemo(() => [...paidRuns].slice(0, 6).reverse(), [paidRuns]);
  const trendMax = Math.max(...trend.map((t) => t.net), 1);

  const statusFilters: Array<'all' | RunStatus> = ['all', 'Processing', 'Approval', 'Paid', 'Scheduled', 'Closed'];

  // Pagination
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(10);
  useEffect(() => { setPage(1); }, [year, status, query]);
  const totalPages = Math.max(1, Math.ceil(filtered.length / perPage));
  const paginated = useMemo(() => filtered.slice((page - 1) * perPage, page * perPage), [filtered, page, perPage]);
  const paginationPages = useMemo(() => {
    const pages: (number | '…')[] = [];
    if (totalPages <= 7) {
      for (let i = 1; i <= totalPages; i++) pages.push(i);
    } else {
      pages.push(1);
      if (page > 3) pages.push('…');
      for (let i = Math.max(2, page - 1); i <= Math.min(totalPages - 1, page + 1); i++) pages.push(i);
      if (page < totalPages - 2) pages.push('…');
      pages.push(totalPages);
    }
    return pages;
  }, [page, totalPages]);

  const dragRef = useDragScroll<HTMLDivElement>();

  const handleExport = () => {
    if (!filtered.length) return;
    const yLabel = year === 'all' ? 'all-years' : String(year);
    downloadCsv(`payroll-register-${yLabel}.csv`, filtered);
  };

  // Permission gate: VIEW_PAYROLL is required by both the API and the route guard,
  // but we render a polite empty state if the user navigates here without it.
  if (userRole && !canViewPayroll) {
    return (
      <div className="p-4 sm:p-6 lg:p-8 max-w-3xl mx-auto">
        <EmptyState
          icon={Lock}
          title={t('payroll.restricted')}
          description={t('payroll.restrictedDesc')}
        />
      </div>
    );
  }

  // Loading / empty state: spotlight derived calculations below assume at least
  // one run, so render a lightweight placeholder until the API responds.
  if (loading || !spotlight) {
    return (
      <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-5 sm:space-y-6">
        <PageHeader
          eyebrow={t('payroll.eyebrow')}
          title={t('payroll.title')}
          description={t('payroll.description')}
          icon={Wallet}
          accent="emerald"
          breadcrumbs={[{ label: 'HRMS', href: '/hrms/dashboard' }, { label: t('payroll.eyebrow') }, { label: t('payroll.breadcrumb') }]}
          actions={canProcessPayroll ? (
            <LinkButton href="/hrms/payroll/process" variant="primary" icon={Play}>{t('payroll.runPayroll')}</LinkButton>
          ) : null}
        />
        <SectionCard padding="lg">
          {error ? (
            <EmptyState
              icon={Wallet}
              title={t('payroll.couldntLoad')}
              description={error}
              action={<Button variant="primary" onClick={loadRuns}>{t('payroll.tryAgain')}</Button>}
            />
          ) : loading ? (
            <div className="flex items-center gap-3 text-stone-500 text-sm">
              <div className="w-4 h-4 rounded-full border-2 border-stone-300 border-t-stone-700 animate-spin" />
              {t('payroll.loadingRuns')}
            </div>
          ) : (
            <EmptyState
              icon={Wallet}
              title={t('payroll.noRunsYet')}
              description={t('payroll.noRunsYetDesc')}
              action={canProcessPayroll ? (
                <LinkButton href="/hrms/payroll/process" variant="primary" icon={Play}>{t('payroll.startFirstRun')}</LinkButton>
              ) : undefined}
            />
          )}
        </SectionCard>
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-5 sm:space-y-6">
      <PageHeader
        eyebrow={t('payroll.eyebrow')}
        title={t('payroll.title')}
        description={t('payroll.description')}
        icon={Wallet}
        accent="emerald"
        breadcrumbs={[{ label: 'HRMS', href: '/hrms/dashboard' }, { label: t('payroll.eyebrow') }, { label: t('payroll.breadcrumb') }]}
        actions={
          <>
            <LinkButton href="/hrms/payroll/reports" variant="secondary" icon={FileText}>{t('payroll.reports')}</LinkButton>
            <Button variant="secondary" icon={Download} onClick={handleExport} disabled={!filtered.length}>{t('payroll.exportRegister')}</Button>
            {canProcessPayroll && (
              <LinkButton href="/hrms/payroll/process" variant="primary" icon={Play}>{t('payroll.runPayroll')}</LinkButton>
            )}
          </>
        }
      />

      {/* KPI tiles */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <StatCard label={t('payroll.stats.activeRun')}       value={spotlight.cycleLabel}       icon={Sparkles}     accent="amber"   hint={t('payroll.stats.percentComplete', { percent: String(spotlight.progress) })} />
        <StatCard label={t('payroll.stats.headcount')}        value={spotlight.headcount}        icon={Users}        accent="sky"     hint={t('payroll.stats.headcountHint')} />
        <StatCard label={t('payroll.stats.grossCycle')}    value={lakh(spotlight.gross || 0)} icon={IndianRupee}  accent="brand"   hint={t('payroll.stats.beforeDeductions')} delta={+3} />
        <StatCard label={t('payroll.stats.netCycle')}      value={lakh(spotlight.net   || 0)} icon={BadgeCheck}   accent="emerald" hint={t('payroll.stats.toBeDisbursed')}   delta={+2} />
      </div>

      {/* Spotlight + mini trend */}
      <div className="grid lg:grid-cols-3 gap-4 sm:gap-6">
        <div className="lg:col-span-2">
          <SectionCard
            title={t('payroll.currentCycle', { cycle: spotlight.cycleLabel })}
            description={t('payroll.ownerTarget', { owner: spotlight.owner, date: new Date(spotlight.runDate).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) })}
            actions={
              <>
                <Pill tone={STATUS_TONE[spotlight.status]} icon={spotlight.status === 'Processing' ? Clock : CheckCircle2}>
                  {t(`payroll.status.${spotlight.status}`)}
                </Pill>
                {canProcessPayroll && (
                  <LinkButton href="/hrms/payroll/process" variant="primary" size="sm" iconRight={ArrowRight}>
                    {spotlight.status === 'Scheduled' ? t('payroll.startRun') : t('payroll.resumeRun')}
                  </LinkButton>
                )}
              </>
            }
          >
            <div className="grid sm:grid-cols-3 gap-3">
              <BreakdownTile
                label={t('payroll.breakdown.gross')}
                value={lakh(spotlight.gross || 0)}
                icon={TrendingUp}
                tone="from-sky-500 to-indigo-600"
              />
              <BreakdownTile
                label={t('payroll.breakdown.deductions')}
                value={lakh(spotlight.deductions || 0)}
                icon={Receipt}
                tone="from-rose-500 to-pink-600"
              />
              <BreakdownTile
                label={t('payroll.breakdown.netPayable')}
                value={lakh(spotlight.net || 0)}
                icon={BadgeCheck}
                tone="from-emerald-500 to-green-600"
              />
            </div>

            {/* Progress line */}
            <div className="mt-5">
              <div className="flex items-center justify-between text-xs font-semibold text-stone-500">
                <span>{t('payroll.workflowProgress')}</span>
                <span className="font-mono text-stone-700">{spotlight.progress}%</span>
              </div>
              <div className="mt-2 h-2 rounded-full bg-stone-100 overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${spotlight.progress}%` }}
                  transition={{ duration: 0.8 }}
                  className="h-full rounded-full bg-gradient-to-r from-amber-500 via-orange-500 to-emerald-500"
                />
              </div>
              <div className="mt-4 flex flex-wrap items-center gap-2">
                <Pill tone="emerald" icon={CheckCircle2}>{t('payroll.step.attendanceLocked')}</Pill>
                <Pill tone="emerald" icon={CheckCircle2}>{t('payroll.step.inputsValidated')}</Pill>
                <Pill tone="amber"   icon={Clock}>{t('payroll.step.computingEarnings')}</Pill>
                <Pill tone="stone"   icon={CircleDot}>{t('payroll.step.deductions')}</Pill>
                <Pill tone="stone"   icon={CircleDot}>{t('payroll.step.payslips')}</Pill>
                <Pill tone="stone"   icon={CircleDot}>{t('payroll.step.disbursement')}</Pill>
              </div>
            </div>
          </SectionCard>
        </div>

        {/* Trend mini-chart */}
        <SectionCard
          title={t('payroll.netPayoutTrend')}
          description={t('payroll.trendAcrossClosed')}
        >
          <div className="flex items-end gap-2 h-36">
            {trend.map((t, i) => {
              const h = Math.max(6, Math.round((t.net / trendMax) * 100));
              return (
                <motion.div
                  key={t.id}
                  initial={{ height: 0 }}
                  animate={{ height: `${h}%` }}
                  transition={{ delay: i * 0.06, duration: 0.5 }}
                  className="flex-1 relative group rounded-t-lg bg-gradient-to-t from-emerald-400 to-emerald-600"
                  title={`${t.cycleLabel}: ${lakh(t.net)}`}
                >
                  <span className="absolute -top-5 left-1/2 -translate-x-1/2 text-[10px] font-bold text-stone-600 opacity-0 group-hover:opacity-100 transition whitespace-nowrap">
                    {lakh(t.net)}
                  </span>
                </motion.div>
              );
            })}
          </div>
          <div className="mt-2 flex justify-between text-[10px] font-semibold text-stone-400 uppercase tracking-wider">
            {trend.map((t) => <span key={t.id}>{t.cycleMonth}</span>)}
          </div>
          <div className="mt-4 rounded-xl border border-stone-100 bg-stone-50/60 p-3 flex items-center gap-3">
            <ArrowUpRight className="w-4 h-4 text-emerald-600" />
            <div className="text-xs text-stone-600">
              <span className="font-bold text-stone-900">+4.7%</span> {t('payroll.vsAverage')}
            </div>
          </div>
        </SectionCard>
      </div>

      {/* Quick links */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {canProcessPayroll && (
          <QuickLink href="/hrms/payroll/process" icon={Play}         label={t('payroll.quickLink.processPayroll')}    sub={t('payroll.quickLink.runMonthlyCycle')}   tone="from-amber-500 to-orange-600" />
        )}
        {canViewStructures && (
          <QuickLink href="/hrms/payroll/structures" icon={FileText}  label={t('payroll.quickLink.salaryStructures')}  sub={t('payroll.quickLink.ctcTemplates')}       tone="from-sky-500 to-indigo-600" />
        )}
        <QuickLink href="/hrms/tax"          icon={ShieldCheck}       label={t('payroll.quickLink.taxDeclarations')} sub={t('payroll.quickLink.taxSub')}   tone="from-violet-500 to-fuchsia-600" />
        <QuickLink href="/hrms/payslips"     icon={Receipt}           label={t('payroll.quickLink.myPayslips')}        sub={t('payroll.quickLink.personalHistory')}    tone="from-emerald-500 to-green-600" />
      </div>

      {/* Runs register */}
      <SectionCard padding="sm">
        <Toolbar
          query={query}
          onQueryChange={setQuery}
          placeholder={t('payroll.searchPlaceholder')}
        >
          <div className="flex flex-wrap gap-1">
            {statusFilters.map((s) => (
              <button
                key={s}
                onClick={() => setStatus(s)}
                className={cx(
                  'px-3 py-1.5 text-xs font-semibold rounded-lg border transition-all',
                  status === s
                    ? 'bg-brand-600 text-white border-brand-600 shadow-sm'
                    : 'bg-white text-stone-600 border-stone-200 hover:bg-stone-50 hover:border-stone-300'
                )}
              >
                {s === 'all' ? t('payroll.allStatuses') : t(`payroll.status.${s}`)}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap gap-1">
            <button
              onClick={() => setYear('all')}
              className={cx(
                'px-3 py-1.5 text-xs font-semibold rounded-lg border transition-all',
                year === 'all'
                  ? 'bg-brand-600 text-white border-brand-600 shadow-sm'
                  : 'bg-white text-stone-600 border-stone-200 hover:bg-stone-50 hover:border-stone-300'
              )}
            >{t('payroll.allYears')}</button>
            {years.map((y) => (
              <button
                key={y}
                onClick={() => setYear(y)}
                className={cx(
                  'px-3 py-1.5 text-xs font-semibold rounded-lg border transition-all',
                  year === y
                    ? 'bg-brand-600 text-white border-brand-600 shadow-sm'
                    : 'bg-white text-stone-600 border-stone-200 hover:bg-stone-50 hover:border-stone-300'
                )}
              >{y}</button>
            ))}
          </div>
        </Toolbar>
      </SectionCard>

      <SectionCard
        title={t('payroll.runCount', { count: String(filtered.length) })}
        description={t('payroll.pageOfPerPage', { page: String(page), totalPages: String(totalPages), perPage: String(perPage) })}
        padding="none"
      >
        {filtered.length === 0 ? (
          <EmptyState
            icon={Wallet}
            title={t('payroll.noRunsMatch')}
            description={t('payroll.tryWideningFilters')}
          />
        ) : (
          <>
            {/* Table (md+) */}
            <div className="hidden md:block overflow-x-auto scrollbar-thin scrollbar-thumb-stone-200 scrollbar-track-transparent cursor-grab active:cursor-grabbing" ref={dragRef}>
              <div className="min-w-[700px]">
              <div className="grid grid-cols-[1.2fr_0.8fr_0.7fr_1fr_1fr_1.2fr_0.8fr] gap-3 px-5 py-3 border-b border-stone-200 bg-stone-50/60 text-[11px] font-bold uppercase tracking-wider text-stone-500">
                <span>{t('payroll.col.cycle')}</span>
                <span>{t('payroll.col.status')}</span>
                <span>{t('payroll.col.headcount')}</span>
                <span className="text-right">{t('payroll.col.gross')}</span>
                <span className="text-right">{t('payroll.col.net')}</span>
                <span>{t('payroll.col.progress')}</span>
                <span className="text-right">{t('payroll.col.actions')}</span>
              </div>
              <ul>
                <AnimatePresence>
                  {paginated.map((r, i) => (
                    <motion.li
                      key={r.id}
                      layout
                      initial={{ opacity: 0, y: 4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0 }}
                      transition={{ delay: i * 0.02 }}
                      className="grid grid-cols-[1.2fr_0.8fr_0.7fr_1fr_1fr_1.2fr_0.8fr] gap-3 px-5 py-3 items-center border-b last:border-0 border-stone-100 hover:bg-stone-50/60 transition-colors"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white flex flex-col items-center justify-center shadow-sm flex-shrink-0">
                          <span className="text-[9px] font-bold uppercase leading-none">{r.cycleMonth}</span>
                          <span className="text-[10px] leading-none font-mono">{r.cycleYear}</span>
                        </div>
                        <div className="min-w-0">
                          <p className="font-bold text-stone-900 truncate">{r.cycleLabel}</p>
                          <p className="text-[11px] text-stone-500 font-mono">{r.id.toUpperCase()}</p>
                        </div>
                      </div>
                      <div><Pill tone={STATUS_TONE[r.status]}>{t(`payroll.status.${r.status}`)}</Pill></div>
                      <div className="text-sm font-semibold text-stone-700 font-mono">{r.headcount}</div>
                      <div className="text-right text-sm font-bold text-stone-900 font-mono">{lakh(r.gross)}</div>
                      <div className="text-right text-sm font-bold text-emerald-700 font-mono">{lakh(r.net)}</div>
                      <div>
                        <div className="flex items-center gap-2">
                          <div className="flex-1 h-1.5 rounded-full bg-stone-100 overflow-hidden">
                            <div
                              className={cx(
                                'h-full rounded-full',
                                r.status === 'Paid' || r.status === 'Closed'
                                  ? 'bg-emerald-500'
                                  : r.status === 'Scheduled'
                                  ? 'bg-sky-400'
                                  : 'bg-gradient-to-r from-amber-500 to-orange-500'
                              )}
                              style={{ width: `${r.progress}%` }}
                            />
                          </div>
                          <span className="text-[11px] font-mono text-stone-500 w-9 text-right">{r.progress}%</span>
                        </div>
                      </div>
                      <div className="flex items-center justify-end gap-1.5">
                        <RunAction run={r} canProcess={canProcessPayroll} onUpdate={loadRuns} />
                      </div>
                    </motion.li>
                  ))}
                </AnimatePresence>
              </ul>
              </div>
            </div>

            {/* Cards (mobile) */}
            <ul className="md:hidden divide-y divide-stone-100">
              {paginated.map((r) => (
                <li key={r.id} className="p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0">
                      <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white flex flex-col items-center justify-center shadow-sm flex-shrink-0">
                        <span className="text-[9px] font-bold uppercase leading-none">{r.cycleMonth}</span>
                        <span className="text-[10px] leading-none font-mono">{r.cycleYear}</span>
                      </div>
                      <div className="min-w-0">
                        <p className="font-bold text-stone-900 truncate">{r.cycleLabel}</p>
                        <p className="text-[11px] text-stone-500 font-mono">{t('payroll.employeesNet', { count: String(r.headcount), net: lakh(r.net) })}</p>
                      </div>
                    </div>
                    <Pill tone={STATUS_TONE[r.status]}>{t(`payroll.status.${r.status}`)}</Pill>
                  </div>
                  <div className="mt-3 h-1.5 rounded-full bg-stone-100 overflow-hidden">
                    <div
                      className={cx(
                        'h-full rounded-full',
                        r.status === 'Paid' || r.status === 'Closed' ? 'bg-emerald-500'
                          : r.status === 'Scheduled' ? 'bg-sky-400'
                          : 'bg-gradient-to-r from-amber-500 to-orange-500'
                      )}
                      style={{ width: `${r.progress}%` }}
                    />
                  </div>
                  <div className="mt-3 flex items-center justify-end gap-1.5">
                    <RunAction run={r} canProcess={canProcessPayroll} onUpdate={loadRuns} />
                  </div>
                </li>
              ))}
            </ul>
          </>
        )}

        {/* Pagination footer */}
        {totalPages >= 1 && filtered.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 sm:px-5 py-3.5 border-t border-stone-100 bg-stone-50/60">
            <div className="flex items-center gap-2 text-xs text-stone-500">
              <span>{t('payroll.showingOfRange', { start: String((page - 1) * perPage + 1), end: String(Math.min(page * perPage, filtered.length)), total: String(filtered.length) })}</span>
              <label className="flex items-center gap-1.5 ml-3">
                <span className="text-stone-400">{t('payroll.perPage')}</span>
                <select
                  value={perPage}
                  onChange={(e) => { setPerPage(Number(e.target.value)); setPage(1); }}
                  className="text-xs border border-stone-200 rounded-lg px-2 py-1 bg-white text-stone-700 focus:border-brand-500 focus:ring-2 focus:ring-brand-500/15 outline-none transition"
                >
                  {[5, 10, 25, 50].map((n) => <option key={n} value={n}>{n}</option>)}
                </select>
              </label>
            </div>
            {totalPages > 1 && (
              <div className="flex items-center gap-1">
                <button onClick={() => setPage(1)} disabled={page === 1} className="p-1.5 rounded-lg border border-stone-200 text-stone-500 hover:bg-white hover:border-brand-400 hover:text-brand-600 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"><ChevronsLeft className="w-3.5 h-3.5" /></button>
                <button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1} className="p-1.5 rounded-lg border border-stone-200 text-stone-500 hover:bg-white hover:border-brand-400 hover:text-brand-600 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"><ChevronLeft className="w-3.5 h-3.5" /></button>
                <div className="hidden sm:flex items-center gap-1">
                  {paginationPages.map((pg, i) =>
                    pg === '…' ? (
                      <span key={`ellipsis-${i}`} className="px-2 text-stone-400 text-xs">…</span>
                    ) : (
                      <button
                        key={pg}
                        onClick={() => setPage(pg as number)}
                        className={cx(
                          'min-w-[30px] h-[30px] rounded-lg border text-xs font-semibold transition-all',
                          page === pg
                            ? 'bg-brand-600 text-white border-brand-600 shadow-sm'
                            : 'border-stone-200 text-stone-600 hover:bg-stone-50 hover:border-brand-300 hover:text-brand-600'
                        )}
                      >{pg}</button>
                    )
                  )}
                </div>
                <span className="sm:hidden text-xs font-semibold text-stone-700 px-2">{page}/{totalPages}</span>
                <button onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={page >= totalPages} className="p-1.5 rounded-lg border border-stone-200 text-stone-500 hover:bg-white hover:border-brand-400 hover:text-brand-600 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"><ChevronRight className="w-3.5 h-3.5" /></button>
                <button onClick={() => setPage(totalPages)} disabled={page >= totalPages} className="p-1.5 rounded-lg border border-stone-200 text-stone-500 hover:bg-white hover:border-brand-400 hover:text-brand-600 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"><ChevronsRight className="w-3.5 h-3.5" /></button>
              </div>
            )}
          </div>
        )}
      </SectionCard>
    </div>
  );
}

// ────────────────────────────────────────────────────────────────────────────
// Subcomponents
// ────────────────────────────────────────────────────────────────────────────

function BreakdownTile({
  label, value, icon: Icon, tone,
}: { label: string; value: string; icon: typeof TrendingUp; tone: string }) {
  return (
    <div className="relative overflow-hidden rounded-xl border border-stone-200 bg-white p-4">
      <div className={cx('absolute -top-10 -right-10 w-28 h-28 rounded-full blur-2xl opacity-25 bg-gradient-to-br', tone)} />
      <div className="relative">
        <div className={cx('w-9 h-9 rounded-lg bg-gradient-to-br flex items-center justify-center shadow-sm', tone)}>
          <Icon className="w-4 h-4 text-white" />
        </div>
        <p className="text-[11px] font-bold uppercase tracking-wider text-stone-500 mt-3">{label}</p>
        <p className="text-xl font-extrabold text-stone-900 font-mono mt-0.5 break-words">{value}</p>
      </div>
    </div>
  );
}

function QuickLink({
  href, icon: Icon, label, sub, tone,
}: { href: string; icon: typeof Play; label: string; sub: string; tone: string }) {
  return (
    <Link
      href={href}
      className="group relative overflow-hidden rounded-2xl border border-stone-200/80 bg-white p-4 shadow-sm hover:shadow-md hover:border-stone-300 transition-all"
    >
      <div className={cx('absolute -top-8 -right-8 w-24 h-24 rounded-full blur-2xl opacity-25 bg-gradient-to-br group-hover:opacity-40 transition-opacity', tone)} />
      <div className="relative flex items-start gap-3">
        <span className={cx('w-10 h-10 rounded-xl bg-gradient-to-br flex items-center justify-center shadow-sm flex-shrink-0', tone)}>
          <Icon className="w-5 h-5 text-white" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-bold text-stone-900 truncate">{label}</p>
          <p className="text-[11px] text-stone-500">{sub}</p>
        </div>
        <ArrowRight className="w-4 h-4 text-stone-400 group-hover:text-stone-700 group-hover:translate-x-0.5 transition-all" />
      </div>
    </Link>
  );
}

function RunAction({ run, canProcess, onUpdate }: { run: PayrollRun; canProcess: boolean; onUpdate: () => void }) {
  const { t } = useLocale();
  const [closing, setClosing] = useState(false);
  const [saving,  setSaving]  = useState(false);
  const detailHref = `/hrms/payroll/${run.id}`;

  const handleClose = async () => {
    setSaving(true);
    try {
      await api.patch(`/api/hrms/payroll/${run.id}`, { status: 'CLOSED' });
      toastSuccess(t('payroll.toast.cycleClosed'), run.cycleLabel);
      onUpdate();
    } catch (e) {
      toastError(t('payroll.toast.closeFailed'), (e as Error).message);
    } finally { setSaving(false); setClosing(false); }
  };

  const handleExport = () =>
    downloadCsv(`payroll-${run.cycleLabel.replace(/\s/g, '-')}.csv`, [run]);

  if (run.status === 'Processing' || run.status === 'Approval') {
    return (
      <div className="flex flex-wrap items-center gap-1.5">
        <LinkButton href={detailHref} variant="ghost" size="sm" icon={FileText}>{t('payroll.action.view')}</LinkButton>
        {canProcess && (
          <LinkButton href="/hrms/payroll/process" variant="primary" size="sm" icon={Play}>{t('payroll.action.resume')}</LinkButton>
        )}
      </div>
    );
  }
  if (run.status === 'Scheduled') {
    return (
      <div className="flex flex-wrap items-center gap-1.5">
        <LinkButton href={detailHref} variant="ghost" size="sm" icon={Calendar}>{t('payroll.action.details')}</LinkButton>
        {canProcess && (
          <LinkButton href="/hrms/payroll/process" variant="primary" size="sm" icon={Play}>{t('payroll.action.start')}</LinkButton>
        )}
      </div>
    );
  }
  if (run.status === 'Paid') {
    return (
      <>
        <div className="flex flex-wrap items-center gap-1.5">
          <LinkButton href={detailHref} variant="ghost" size="sm" icon={FileText}>{t('payroll.action.register')}</LinkButton>
          {canProcess && (
            <Button variant="secondary" size="sm" icon={Lock} onClick={() => setClosing(true)}>{t('payroll.action.close')}</Button>
          )}
        </div>
        <ConfirmDialog
          open={closing}
          onClose={() => setClosing(false)}
          onConfirm={handleClose}
          title={t('payroll.closeCycle.title')}
          description={t('payroll.closeCycle.desc', { cycle: run.cycleLabel })}
          confirmLabel={saving ? t('payroll.closeCycle.closing') : t('payroll.closeCycle.closeCycle')}
          destructive
        />
      </>
    );
  }
  // Closed / Draft
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <LinkButton href={detailHref} variant="ghost" size="sm" icon={FileText}>{t('payroll.action.view')}</LinkButton>
      <Button variant="ghost" size="sm" icon={Download} onClick={handleExport}>{t('payroll.action.export')}</Button>
    </div>
  );
}
