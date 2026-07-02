'use client';

/**
 * Payroll Reports — shows the payroll register and enables CSV export.
 * Reads from /api/hrms/reports?id=payroll_register and /api/hrms/payroll for run history.
 * Permission: VIEW_PAYROLL_REPORTS (gated), EXPORT_REPORTS for CSV.
 */

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Wallet, Download, Calendar, TrendingUp, AlertTriangle, Users,
  ChevronLeft, ChevronRight, Search, X, ChevronDown,
} from 'lucide-react';
import {
  PageHeader, SectionCard, StatCard, Pill, Button, Field, inputClass,
  Skeleton, EmptyState, cx, type PillTone,
} from '@/components/hrms/ui';
import { HrmsRole } from '@/lib/hrms-db';
import { hasHrmsPermission } from '@/lib/hrms-permissions';
import {
  api, getActiveRole, toastError, toastSuccess,
} from '@/lib/hrms-api';
import { useDragScroll } from '@/hooks/useDragScroll';
import { fmtCurrency, fmtCompact } from '@/lib/hrms-format';
import { useLocale } from '@/components/providers/LocaleProvider';

// ─── Types ───────────────────────────────────────────────────────────────────

interface PayrollRow {
  [key: string]: string | number | null;
}

interface ReportResp {
  report: {
    id: string;
    title: string;
    category: string;
    cadence: string;
    formats: string[];
  };
  data: {
    columns: string[];
    rows: PayrollRow[];
    summary?: Record<string, number>;
  };
}

interface PayrollRun {
  id: string;
  name: string;
  month: number;
  year: number;
  status: string;
  totalEmployees: number;
  totalGrossPay: number;
  totalDeductions: number;
  totalNetPay: number;
  processedAt: string | null;
}

interface PayrollListResp {
  data: PayrollRun[];
  pagination?: { total: number; page: number; totalPages: number };
}

const STATUS_TONE: Record<string, PillTone> = {
  DRAFT: 'stone', PROCESSING: 'amber', COMPLETED: 'emerald',
  DISBURSED: 'sky', CANCELLED: 'rose', APPROVAL: 'violet',
};

const PER_PAGE_OPTIONS = [10, 25, 50, 100];

function isNumericCol(col: string) {
  return /(amount|gross|net|deduction|tax|salary|pay|allowance|hra|basic|pf|esi|bonus|incentive)/i.test(col);
}

const currFmt = (n: number | null | undefined) =>
  n != null ? fmtCurrency(n) : '—';

const compactInr = (n: number | null | undefined) =>
  n != null && !isNaN(n) ? fmtCompact(n) : '—';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

// ─── Page ────────────────────────────────────────────────────────────────────

export default function PayrollReportsPage() {
  const { t } = useLocale();
  const [role, setRole] = useState<HrmsRole | null>(null);

  const [runs, setRuns] = useState<PayrollRun[]>([]);
  const [columns, setColumns] = useState<string[]>([]);
  const [rows, setRows] = useState<PayrollRow[]>([]);
  const [summary, setSummary] = useState<Record<string, number> | null>(null);
  const [loading, setLoading] = useState(true);

  const [yearFilter, setYearFilter] = useState(new Date().getFullYear());
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(25);

  useEffect(() => { setRole(getActiveRole()); }, []);

  const canView = hasHrmsPermission(role, 'VIEW_PAYROLL_REPORTS');
  const canExport = hasHrmsPermission(role, 'EXPORT_REPORTS');

  // ── Fetch payroll runs for year filter ──
  const fetchRuns = useCallback(async () => {
    try {
      const r = await api.get<PayrollListResp>('/api/hrms/payroll', { limit: 100, year: yearFilter });
      setRuns(r.data ?? []);
    } catch { /* ignore */ }
  }, [yearFilter]);

  // ── Fetch register from reports API ──
  const fetchRegister = useCallback(async () => {
    setLoading(true);
    try {
      const r = await api.get<ReportResp>('/api/hrms/reports', { id: 'payroll_register', includeStats: 'true' });
      setColumns(r.data?.columns ?? []);
      setRows(r.data?.rows ?? []);
      setSummary(r.data?.summary ?? null);
    } catch (err) {
      toastError('Failed to load payroll register', (err as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { if (role) { fetchRuns(); fetchRegister(); } }, [role, fetchRuns, fetchRegister]);

  // ── Derived stats from runs ──
  const yearRuns = runs.filter((r) => r.year === yearFilter);
  const completedRuns = yearRuns.filter((r) => r.status === 'COMPLETED' || r.status === 'DISBURSED');
  const totalNetYTD = completedRuns.reduce((a, r) => a + (r.totalNetPay || 0), 0);
  const totalGrossYTD = completedRuns.reduce((a, r) => a + (r.totalGrossPay || 0), 0);
  const avgHeadcount = completedRuns.length > 0
    ? Math.round(completedRuns.reduce((a, r) => a + r.totalEmployees, 0) / completedRuns.length)
    : 0;

  // Dynamic year options (from data) + current year as fallback
  const availableYears = useMemo(() => {
    const years = Array.from(new Set(runs.map((r) => r.year))).sort((a, b) => b - a);
    const cur = new Date().getFullYear();
    return years.length ? years : [cur, cur - 1];
  }, [runs]);

  // Filter + paginate register rows
  const filteredRows = useMemo(() => {
    if (!search.trim()) return rows;
    const q = search.toLowerCase();
    return rows.filter((r) => columns.some((c) => String(r[c] ?? '').toLowerCase().includes(q)));
  }, [rows, columns, search]);

  const totalPages = Math.max(1, Math.ceil(filteredRows.length / perPage));
  useEffect(() => { if (page > totalPages) setPage(1); }, [totalPages, page]);
  const pagedRows = filteredRows.slice((page - 1) * perPage, page * perPage);

  const pageNumbers = useMemo(() => {
    const arr: (number | string)[] = [];
    const max = 5;
    if (totalPages <= max) for (let i = 1; i <= totalPages; i++) arr.push(i);
    else {
      arr.push(1);
      const start = Math.max(2, page - 1);
      const end = Math.min(totalPages - 1, page + 1);
      if (start > 2) arr.push('…');
      for (let i = start; i <= end; i++) arr.push(i);
      if (end < totalPages - 1) arr.push('…');
      arr.push(totalPages);
    }
    return arr;
  }, [page, totalPages]);

  const dragRef = useDragScroll<HTMLDivElement>();

  // ── CSV Export ──
  function exportCSV() {
    const dataset = filteredRows.length ? filteredRows : rows;
    if (dataset.length === 0) return;
    const hdr = columns;
    const csvRows = dataset.map((r) => columns.map((c) => r[c] ?? ''));
    const csv = [hdr, ...csvRows].map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = `payroll-register-${new Date().toISOString().slice(0, 10)}.csv`; a.click();
    URL.revokeObjectURL(url);
    toastSuccess('CSV exported', `${dataset.length} records`);
  }

  // ── Guard ──
  if (role && !canView) {
    return (
      <div className="p-4 sm:p-6 lg:p-8 max-w-3xl mx-auto">
        <EmptyState icon={AlertTriangle} title="Access denied" description="You don't have permission to view payroll reports." />
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-5 sm:space-y-6">
      <PageHeader
        eyebrow={t('payrollReports.eyebrow')}
        title={t('payrollReports.title')}
        description={t('payrollReports.description')}
        icon={Wallet}
        accent="emerald"
        breadcrumbs={[
          { label: 'HRMS', href: '/hrms/dashboard' },
          { label: 'Payroll', href: '/hrms/payroll' },
          { label: 'Reports' },
        ]}
        actions={
          canExport ? <Button variant="secondary" icon={Download} onClick={exportCSV} disabled={rows.length === 0}>Export CSV</Button> : undefined
        }
      />

      {/* KPI tiles */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <StatCard label="Completed runs" value={completedRuns.length} icon={Calendar} accent="emerald" hint={`${yearFilter}`} />
        <StatCard label="Gross (YTD)" value={currFmt(totalGrossYTD)} icon={TrendingUp} accent="brand" />
        <StatCard label="Net (YTD)" value={currFmt(totalNetYTD)} icon={Wallet} accent="sky" />
        <StatCard label="Avg headcount" value={avgHeadcount} icon={Users} accent="amber" hint="Per completed run" />
      </div>

      {/* Year filter */}
      <SectionCard padding="sm">
        <div className="flex flex-col sm:flex-row sm:items-end gap-3">
          <Field label="Year">
            <div className="relative">
              <select className={cx(inputClass, 'appearance-none pr-9 min-w-[8rem]')}
                value={yearFilter}
                onChange={(e) => setYearFilter(Number(e.target.value))}>
                {availableYears.map((y) => <option key={y} value={y}>{y}</option>)}
              </select>
              <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400" />
            </div>
          </Field>
        </div>
      </SectionCard>

      {/* Payroll runs for the year */}
      {yearRuns.length > 0 && (
        <SectionCard title={`${yearFilter} Payroll runs`} description={`${yearRuns.length} cycles processed or in progress.`}>
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3 sm:gap-4">
            {yearRuns.map((run) => {
              const gross = run.totalGrossPay || 0;
              const ded   = run.totalDeductions || 0;
              const net   = run.totalNetPay || 0;
              const netPct = gross > 0 ? Math.round((net / gross) * 100) : 0;
              const monthShort = MONTHS[(run.month ?? 1) - 1] ?? '';
              return (
                <div
                  key={run.id}
                  className="group relative rounded-2xl border border-stone-200 bg-white p-4 sm:p-5 hover:border-stone-300 hover:shadow-md transition-all duration-200 overflow-hidden"
                >
                  {/* Subtle accent stripe */}
                  <div className={cx(
                    'absolute inset-x-0 top-0 h-1 bg-gradient-to-r',
                    run.status === 'COMPLETED' || run.status === 'DISBURSED' ? 'from-emerald-400 to-teal-500'
                    : run.status === 'PROCESSING' ? 'from-amber-400 to-orange-500'
                    : run.status === 'CANCELLED'  ? 'from-rose-400 to-pink-500'
                    : 'from-stone-300 to-stone-400'
                  )} />

                  {/* Header — month chip + status */}
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="flex-shrink-0 w-10 h-10 rounded-xl bg-gradient-to-br from-stone-50 to-stone-100 border border-stone-200 flex flex-col items-center justify-center">
                        <span className="text-[9px] font-bold text-stone-500 uppercase leading-none">{monthShort}</span>
                        <span className="text-[10px] font-bold text-stone-700 leading-none mt-0.5">{run.year}</span>
                      </div>
                      <div className="min-w-0">
                        <p className="font-bold text-stone-900 text-sm truncate">{run.name}</p>
                        <p className="text-[11px] text-stone-500">{run.totalEmployees} employees</p>
                      </div>
                    </div>
                    <Pill tone={STATUS_TONE[run.status] ?? 'stone'}>{run.status}</Pill>
                  </div>

                  {/* Gross → Net flow bar */}
                  <div className="space-y-1.5 mb-3">
                    <div className="flex items-center justify-between text-[10px] uppercase tracking-wider text-stone-400 font-bold">
                      <span>Gross → Net</span>
                      <span className="text-emerald-600">{netPct}% take-home</span>
                    </div>
                    <div className="relative h-2 bg-stone-100 rounded-full overflow-hidden ring-1 ring-stone-200/60">
                      <div
                        className="absolute inset-y-0 left-0 bg-gradient-to-r from-emerald-500 to-teal-500 rounded-full transition-all duration-500"
                        style={{ width: `${netPct}%` }}
                      />
                    </div>
                  </div>

                  {/* Three metric rows — full-width values, never truncate */}
                  <div className="rounded-xl border border-stone-200 bg-stone-50/40 divide-y divide-stone-200/70 overflow-hidden">
                    <MetricRow label="Gross"      value={compactInr(gross)} fullValue={currFmt(gross)} tone="stone" />
                    <MetricRow label="Deductions" value={compactInr(ded)}   fullValue={currFmt(ded)}   tone="rose"  />
                    <MetricRow label="Net pay"    value={compactInr(net)}   fullValue={currFmt(net)}   tone="emerald" emphasized />
                  </div>
                </div>
              );
            })}
          </div>
        </SectionCard>
      )}

      {/* Latest register data */}
      <SectionCard
        title="Payroll register"
        description="Latest month's earnings, deductions and net pay per employee."
        padding="none"
        actions={
          rows.length > 0 ? (
            <div className="relative w-full sm:w-64">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400 pointer-events-none" />
              <input
                value={search}
                onChange={(e) => { setSearch(e.target.value); setPage(1); }}
                placeholder="Search register…"
                className={cx(inputClass, 'pl-9 pr-9 py-2 text-xs')}
              />
              {search && (
                <button onClick={() => setSearch('')} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-700">
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          ) : undefined
        }
      >
        {loading ? (
          <div className="p-4 space-y-2">{Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-12 rounded-xl" />)}</div>
        ) : rows.length === 0 ? (
          <EmptyState icon={Wallet} title="No payroll data" description="No payroll register data available yet." />
        ) : filteredRows.length === 0 ? (
          <EmptyState icon={Search} title="No matches" description={`No rows match "${search}". Try a different search term.`}
            action={<Button variant="secondary" onClick={() => setSearch('')}>Clear search</Button>} />
        ) : (
          <>
            {/* Desktop table — drag to scroll */}
            <div ref={dragRef} className="hidden md:block overflow-x-auto cursor-grab active:cursor-grabbing select-none">
              <table className="min-w-full text-sm">
                <thead className="bg-stone-50/60 text-[11px] uppercase tracking-wider text-stone-500 sticky top-0">
                  <tr>
                    {columns.map((col) => (
                      <th key={col} className={cx('px-4 py-3 font-semibold whitespace-nowrap',
                        isNumericCol(col) ? 'text-right' : 'text-left')}>{col}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {pagedRows.map((row, idx) => (
                    <tr key={idx} className="border-t border-stone-100 hover:bg-stone-50/50 transition-colors">
                      {columns.map((col) => (
                        <td key={col} className={cx(
                          'px-4 py-3 whitespace-nowrap',
                          isNumericCol(col) ? 'text-right font-mono text-stone-900' : 'text-stone-700'
                        )}>
                          {typeof row[col] === 'number' ? fmtCurrency(row[col] as number) : (row[col] ?? '—')}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
                {summary && page === totalPages && (
                  <tfoot className="bg-stone-50 font-bold text-stone-900 text-xs">
                    <tr>
                      {columns.map((col, i) => (
                        <td key={col} className={cx('px-4 py-3',
                          isNumericCol(col) ? 'text-right font-mono' : 'text-left')}>
                          {i === 0 ? 'Total' : summary[col] != null ? currFmt(summary[col]) : ''}
                        </td>
                      ))}
                    </tr>
                  </tfoot>
                )}
              </table>
            </div>

            {/* Mobile cards */}
            <ul className="md:hidden divide-y divide-stone-100">
              {pagedRows.map((row, idx) => (
                <li key={idx} className="p-4">
                  <p className="font-semibold text-stone-900 text-sm">{row[columns[0]] ?? `Row ${idx + 1}`}</p>
                  <div className="mt-2 grid grid-cols-2 gap-1.5 text-xs text-stone-500">
                    {columns.slice(1).map((col) => (
                      <div key={col} className="min-w-0">
                        <p className="text-stone-400 text-[10px] uppercase tracking-wide truncate">{col}</p>
                        <p className={cx('font-semibold text-stone-700 truncate', isNumericCol(col) && 'font-mono text-stone-900')}>
                          {typeof row[col] === 'number' ? fmtCurrency(row[col] as number) : (row[col] ?? '—')}
                        </p>
                      </div>
                    ))}
                  </div>
                </li>
              ))}
            </ul>

            {/* Pagination */}
            <div className="border-t border-stone-100 px-3 py-3 sm:px-4 flex flex-col sm:flex-row gap-3 sm:items-center sm:justify-between">
              <div className="flex items-center gap-2 text-xs text-stone-500">
                <span>Rows</span>
                <div className="relative">
                  <select value={perPage} onChange={(e) => { setPerPage(Number(e.target.value)); setPage(1); }}
                    className={cx(inputClass, 'appearance-none py-1.5 pl-3 pr-7 text-xs')}>
                    {PER_PAGE_OPTIONS.map((n) => <option key={n} value={n}>{n}</option>)}
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 w-3 h-3 text-stone-400" />
                </div>
                <span>
                  {(page - 1) * perPage + 1}–{Math.min(page * perPage, filteredRows.length)} of {filteredRows.length}
                </span>
              </div>
              <div className="flex items-center gap-1">
                <button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1}
                  className="p-1.5 rounded-lg border border-stone-200 text-stone-500 hover:bg-stone-50 disabled:opacity-40 disabled:cursor-not-allowed">
                  <ChevronLeft className="w-4 h-4" />
                </button>
                {pageNumbers.map((p, i) => typeof p === 'number' ? (
                  <button key={i} onClick={() => setPage(p)} className={cx(
                    'min-w-[2rem] px-2 py-1 text-xs font-semibold rounded-lg border transition-colors',
                    p === page ? 'bg-brand-600 border-brand-600 text-white' : 'border-stone-200 text-stone-600 hover:bg-stone-50'
                  )}>{p}</button>
                ) : (
                  <span key={i} className="px-1 text-stone-400 text-xs">{p}</span>
                ))}
                <button onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={page === totalPages}
                  className="p-1.5 rounded-lg border border-stone-200 text-stone-500 hover:bg-stone-50 disabled:opacity-40 disabled:cursor-not-allowed">
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </>
        )}
      </SectionCard>
    </div>
  );
}

// ─── Metric helper ───────────────────────────────────────────────────────────────────

function MetricRow({
  label, value, fullValue, tone, emphasized,
}: {
  label: string; value: string; fullValue: string;
  tone: 'stone' | 'rose' | 'emerald'; emphasized?: boolean;
}) {
  const tones = {
    stone:   { dot: 'bg-stone-400',   text: 'text-stone-900' },
    rose:    { dot: 'bg-rose-400',    text: 'text-rose-700'  },
    emerald: { dot: 'bg-emerald-500', text: 'text-emerald-700' },
  };
  const t = tones[tone];
  return (
    <div
      title={fullValue}
      className={cx(
        'flex items-center justify-between gap-3 px-3 py-2',
        emphasized ? 'bg-emerald-50/40' : 'bg-white'
      )}
    >
      <span className="flex items-center gap-2 min-w-0">
        <span className={cx('w-1.5 h-1.5 rounded-full flex-shrink-0', t.dot)} />
        <span className="text-[11px] font-semibold uppercase tracking-wide text-stone-500 truncate">{label}</span>
      </span>
      <span className={cx('font-mono font-bold tabular-nums whitespace-nowrap',
        emphasized ? 'text-sm' : 'text-xs sm:text-sm', t.text)}>
        {value}
      </span>
    </div>
  );
}
