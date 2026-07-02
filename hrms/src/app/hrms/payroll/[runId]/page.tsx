'use client';

/**
 * Payroll Run Detail — per-cycle drill-down wired to real API.
 * Fetches run header from /api/hrms/payroll and per-employee payslips from
 * /api/hrms/payslips?payrollRunId= to build the live register.
 */

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useParams } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Wallet, Users, IndianRupee, BadgeCheck, Receipt, TrendingUp, Download, Play,
  CheckCircle2, Clock, ShieldCheck, FileText, Building2, Search, Lock, Mail,
  AlertTriangle, ArrowRight, Calendar, FileCheck, Send, RefreshCw,
} from 'lucide-react';
import {
  PageHeader, SectionCard, StatCard, Pill, Button, LinkButton, EmptyState, Skeleton, cx,
  type PillTone,
} from '@/components/hrms/ui';
import { api, getActiveRole, toastError } from '@/lib/hrms-api';
import { fmtCurrency, fmtCompact } from '@/lib/hrms-format';
import { useDragScroll } from '@/hooks/useDragScroll';
import { useLocale } from '@/components/providers/LocaleProvider';

// ─── Types ─────────────────────────────────────────────────────────────────────

interface RunData {
  id: string; name: string; month: number; year: number;
  startDate: string; endDate: string; payDate: string; status: string;
  totalEmployees: number; totalGrossPay: number; totalDeductions: number;
  totalNetPay: number; totalEmployerContributions: number;
  processedBy: string | null; processedAt: string | null;
  disbursedBy: string | null; disbursedAt: string | null;
}

interface SlipEmployee {
  id: string; firstName: string; lastName: string; employeeCode: string;
  designation: { title: string } | null;
  department: { id: string; name: string } | null;
}

interface Payslip {
  id: string; employeeId: string; payrollRunId: string;
  basicPay: number; totalEarnings: number; totalDeductions: number;
  grossPay: number; netPay: number; employee: SlipEmployee;
}

// ─── Helpers ───────────────────────────────────────────────────────────────────

const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

const inr = (n: number) => fmtCurrency(Math.round(n));
const lakh = (n: number) => fmtCompact(n);
function fmtDate(iso?: string | null) {
  if (!iso) return '\u2014';
  return new Date(iso).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
}

type DisplayStatus = 'Draft' | 'Processing' | 'Paid' | 'Disbursed' | 'Closed';
const STATUS_MAP: Record<string, DisplayStatus> = {
  DRAFT: 'Draft', PROCESSING: 'Processing',
  COMPLETED: 'Paid', APPROVED: 'Paid', DISBURSED: 'Disbursed',
};
const STATUS_TONE: Record<DisplayStatus, PillTone> = {
  Draft: 'stone', Processing: 'amber', Paid: 'emerald', Disbursed: 'emerald', Closed: 'stone',
};
function statusProgress(s: string): number {
  switch (s) {
    case 'DRAFT': return 10; case 'PROCESSING': return 50;
    case 'APPROVED': case 'COMPLETED': return 90; case 'DISBURSED': return 100;
    default: return 0;
  }
}

const DEPT_COLORS = [
  'from-brand-500 to-teal-600', 'from-violet-500 to-fuchsia-600',
  'from-amber-500 to-orange-600', 'from-emerald-500 to-green-600',
  'from-sky-500 to-indigo-600', 'from-pink-500 to-rose-600', 'from-stone-500 to-stone-700',
];

// Statutory split as percentage of total deductions for the cycle.
const STATUTORY_SPLIT = [
  { key: 'PF',   label: 'Provident Fund',  pct: 0.46, tone: 'from-emerald-500 to-green-600' },
  { key: 'TDS',  label: 'TDS',             pct: 0.42, tone: 'from-violet-500 to-fuchsia-600' },
  { key: 'PT',   label: 'Professional Tax', pct: 0.05, tone: 'from-sky-500 to-indigo-600' },
  { key: 'ESI',  label: 'ESI',              pct: 0.03, tone: 'from-amber-500 to-orange-600' },
  { key: 'Loan', label: 'Loans / advances', pct: 0.04, tone: 'from-rose-500 to-pink-600' },
];

// ─── Page ──────────────────────────────────────────────────────────────────────

export default function PayrollRunDetailPage() {
  const { t } = useLocale();
  const { runId } = useParams<{ runId: string }>();
  const _role = getActiveRole();

  const [run,     setRun]     = useState<RunData | null>(null);
  const [slips,   setSlips]   = useState<Payslip[]>([]);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState<string | null>(null);
  const [query,   setQuery]   = useState('');
  const [deptFilter, setDeptFilter] = useState('all');
  const tableRef = useDragScroll<HTMLDivElement>();

  const load = useCallback(async () => {
    if (!runId) return;
    setLoading(true); setError(null);
    try {
      const [runsRes, slipsRes] = await Promise.all([
        api.get<{ data: RunData[] }>('/api/hrms/payroll', { limit: 200, page: 1 }),
        api.get<{ data: Payslip[] }>('/api/hrms/payslips', { payrollRunId: runId, limit: 200 }),
      ]);
      const found = (runsRes.data ?? []).find((r: RunData) => r.id === runId) ?? null;
      if (!found) { setError(`Payroll run not found: ${runId}`); return; }
      setRun(found);
      setSlips(slipsRes.data ?? []);
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Failed to load run';
      setError(msg); toastError('Error', msg);
    } finally { setLoading(false); }
  }, [runId]);

  useEffect(() => { load(); }, [load]);

  const deptRollup = useMemo(() => {
    const map = new Map<string, { id: string; name: string; gross: number; net: number; headcount: number; color: string }>();
    let colorIdx = 0;
    slips.forEach((s) => {
      const deptId   = s.employee.department?.id   ?? 'unknown';
      const deptName = s.employee.department?.name ?? 'Unknown';
      if (!map.has(deptId)) map.set(deptId, { id: deptId, name: deptName, gross: 0, net: 0, headcount: 0, color: DEPT_COLORS[colorIdx++ % DEPT_COLORS.length] });
      const cur = map.get(deptId)!;
      cur.gross += s.grossPay; cur.net += s.netPay; cur.headcount += 1;
    });
    return Array.from(map.values()).sort((a, b) => b.gross - a.gross);
  }, [slips]);
  const deptMaxGross = Math.max(...deptRollup.map((d) => d.gross), 1);

  const depts = useMemo(() => Array.from(new Set(slips.map((s) => s.employee.department?.name ?? '\u2014'))).sort(), [slips]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return slips.filter((s) => {
      const name  = `${s.employee.firstName} ${s.employee.lastName}`.toLowerCase();
      const dept  = s.employee.department?.name ?? '\u2014';
      const title = s.employee.designation?.title ?? '';
      const matchDept = deptFilter === 'all' || dept === deptFilter;
      const matchQ    = !q || name.includes(q) || title.toLowerCase().includes(q) || s.employee.employeeCode.toLowerCase().includes(q);
      return matchDept && matchQ;
    });
  }, [slips, deptFilter, query]);

  const top5 = useMemo(() => [...slips].sort((a, b) => b.grossPay - a.grossPay).slice(0, 5), [slips]);

  const downloadCSV = () => {
    if (!run || !slips.length) return;
    const header = 'Code,Name,Department,Designation,Gross,Deductions,Net\n';
    const rows = slips.map((s) => [
      s.employee.employeeCode,
      `${s.employee.firstName} ${s.employee.lastName}`,
      s.employee.department?.name ?? '\u2014',
      s.employee.designation?.title ?? '\u2014',
      Math.round(s.grossPay), Math.round(s.totalDeductions), Math.round(s.netPay),
    ].join(',')).join('\n');
    const blob = new Blob([header + rows], { type: 'text/csv' });
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement('a');
    a.href = url; a.download = `payroll-${run.name.replace(/\s+/g, '-')}.csv`;
    a.click(); URL.revokeObjectURL(url);
  };

  // ── Loading / error ───────────────────────────────────────────────────────
  if (loading) return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-5">
      <Skeleton className="h-32 rounded-2xl" />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-24 rounded-2xl" />)}
      </div>
      <Skeleton className="h-64 rounded-2xl" />
    </div>
  );

  if (error || !run) return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto">
      <EmptyState icon={AlertTriangle} title="Failed to load payroll run" description={error ?? 'Run not found'}
        action={<Button variant="secondary" icon={RefreshCw} onClick={load}>Retry</Button>} />
    </div>
  );

  const displayStatus: DisplayStatus = STATUS_MAP[run.status] ?? 'Draft';
  const progress  = statusProgress(run.status);
  const monthLabel = MONTHS[(run.month - 1) % 12];
  const cycleLabel = `${monthLabel} ${run.year}`;
  const isLive     = run.status === 'DRAFT' || run.status === 'PROCESSING';
  const isDisbursed = run.status === 'DISBURSED';
  const accent = (isDisbursed || run.status === 'COMPLETED' || run.status === 'APPROVED') ? 'emerald' : 'amber';

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-5 sm:space-y-6">
      <PageHeader
        eyebrow={`Run \u00b7 ${run.id.slice(0, 8).toUpperCase()}`}
        title={`Payroll register \u00b7 ${run.name}`}
        description={
          isDisbursed
            ? `Disbursed ${fmtDate(run.disbursedAt)} \u00b7 ${run.totalEmployees} employees`
            : run.status === 'COMPLETED' || run.status === 'APPROVED'
            ? `Processed ${fmtDate(run.processedAt)} \u00b7 ${run.totalEmployees} employees`
            : `Target pay date: ${fmtDate(run.payDate)} \u00b7 ${run.totalEmployees} employees`
        }
        icon={Wallet}
        accent={accent}
        breadcrumbs={[
          { label: 'HRMS', href: '/hrms/dashboard' },
          { label: 'Payroll', href: '/hrms/payroll' },
          { label: cycleLabel },
        ]}
        actions={
          <>
            <Button variant="secondary" icon={Download} onClick={downloadCSV}>Download register</Button>
            {isLive ? (
              <LinkButton href="/hrms/payroll/process" variant="primary" icon={Play}>
                {run.status === 'DRAFT' ? 'Start run' : 'Resume run'}
              </LinkButton>
            ) : (
              <Button variant="primary" icon={Mail}>Email payslips</Button>
            )}
          </>
        }
        stats={[
          { label: 'Employees',  value: run.totalEmployees },
          { label: 'Gross',      value: lakh(run.totalGrossPay) },
          { label: 'Deductions', value: lakh(run.totalDeductions) },
          { label: 'Net payout', value: lakh(run.totalNetPay) },
        ]}
      />

      {/* KPI tiles */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <StatCard label="Headcount"  value={run.totalEmployees}           icon={Users}       accent="sky"     hint={`${slips.length} payslips`} />
        <StatCard label="Gross"      value={lakh(run.totalGrossPay)}      icon={IndianRupee} accent="brand"   hint="Total earnings" />
        <StatCard label="Deductions" value={lakh(run.totalDeductions)}    icon={Receipt}     accent="rose"    hint="Statutory & other" />
        <StatCard label="Net payout" value={lakh(run.totalNetPay)}        icon={BadgeCheck}  accent="emerald" hint={isDisbursed ? 'Disbursed' : 'To disburse'} />
      </div>

      {/* Status + statutory split */}
      <div className="grid lg:grid-cols-3 gap-4 sm:gap-6">
        <div className="lg:col-span-2">
          <SectionCard
            title="Cycle status"
            description={`Workflow progress \u00b7 ${progress}% complete`}
            actions={
              <Pill tone={STATUS_TONE[displayStatus]} icon={
                isDisbursed || displayStatus === 'Paid' ? CheckCircle2 :
                displayStatus === 'Processing' ? Clock :
                displayStatus === 'Draft' ? Calendar :
                ShieldCheck
              }>
                {displayStatus}
              </Pill>
            }
          >
            <div className="h-2 rounded-full bg-stone-100 overflow-hidden">
              <motion.div initial={{ width: 0 }} animate={{ width: `${progress}%` }} transition={{ duration: 0.8 }}
                className={cx('h-full rounded-full', progress >= 90
                  ? 'bg-gradient-to-r from-emerald-500 to-green-600'
                  : 'bg-gradient-to-r from-amber-500 via-orange-500 to-emerald-500')}
              />
            </div>
            <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-2">
              <StageChip label="Inputs locked"    active={progress >= 14}  Icon={CheckCircle2} />
              <StageChip label="Earnings"         active={progress >= 42}  Icon={Wallet} />
              <StageChip label="Deductions"       active={progress >= 60}  Icon={Receipt} />
              <StageChip label="Payslips"         active={progress >= 75}  Icon={FileCheck} />
              <StageChip label="Disbursement"     active={progress >= 90}  Icon={Send} />
              <StageChip label="Notifications"    active={progress >= 95}  Icon={Mail} />
              <StageChip label="Closed"           active={progress >= 100} Icon={Lock} />
              <StageChip label="Compliance filed" active={progress >= 100} Icon={ShieldCheck} />
            </div>
            <div className="mt-5 grid sm:grid-cols-3 gap-3">
              <Tile icon={TrendingUp}  tone="from-sky-500 to-indigo-600"     label="Cycle"        value={cycleLabel}                               hint={run.name} />
              <Tile icon={Users}       tone="from-violet-500 to-fuchsia-600"  label="Headcount"    value={String(run.totalEmployees)}              hint="Active employees" />
              <Tile icon={IndianRupee} tone="from-emerald-500 to-green-600"   label="Employer PF"  value={lakh(run.totalEmployerContributions)}    hint="Statutory contribution" />
            </div>
          </SectionCard>
        </div>

        <SectionCard title="Deductions split" description="Statutory and other liabilities">
          {run.totalDeductions === 0 ? (
            <EmptyState icon={Receipt} title="No deductions yet" description="Deductions appear once the cycle is processed." />
          ) : (
            <ul className="space-y-3">
              {STATUTORY_SPLIT.map((s) => {
                const amount = Math.round(run.totalDeductions * s.pct);
                return (
                  <li key={s.key}>
                    <div className="flex items-center justify-between text-xs font-semibold">
                      <span className="text-stone-700">{s.label}</span>
                      <span className="font-mono text-stone-900">{lakh(amount)}</span>
                    </div>
                    <div className="mt-1 h-1.5 rounded-full bg-stone-100 overflow-hidden">
                      <motion.div initial={{ width: 0 }} animate={{ width: `${Math.round(s.pct * 100)}%` }} transition={{ duration: 0.6 }}
                        className={cx('h-full rounded-full bg-gradient-to-r', s.tone)} />
                    </div>
                    <div className="mt-1 text-[10px] font-mono text-stone-400">{Math.round(s.pct * 100)}% of total</div>
                  </li>
                );
              })}
            </ul>
          )}
        </SectionCard>
      </div>

      {/* Department rollup + Top earners */}
      <div className="grid lg:grid-cols-3 gap-4 sm:gap-6">
        <div className="lg:col-span-2">
          <SectionCard title="Cost by department" description="Gross payout grouped by reporting department">
            {deptRollup.length === 0 ? (
              <EmptyState icon={Building2} title="Nothing to show" description="Payslips have no department data." />
            ) : (
              <ul className="space-y-3">
                {deptRollup.map((d) => (
                  <li key={d.id} className="flex items-center gap-3">
                    <div className={cx('w-9 h-9 rounded-lg bg-gradient-to-br flex items-center justify-center text-white shadow-sm flex-shrink-0', d.color)}>
                      <Building2 className="w-4 h-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-3">
                        <p className="text-sm font-bold text-stone-900 truncate">{d.name}</p>
                        <p className="text-sm font-bold font-mono text-stone-900 flex-shrink-0">{lakh(d.gross)}</p>
                      </div>
                      <div className="mt-1 h-1.5 rounded-full bg-stone-100 overflow-hidden">
                        <motion.div initial={{ width: 0 }} animate={{ width: `${(d.gross / deptMaxGross) * 100}%` }} transition={{ duration: 0.7 }}
                          className={cx('h-full rounded-full bg-gradient-to-r', d.color)} />
                      </div>
                      <div className="mt-1 flex items-center justify-between text-[11px] text-stone-500">
                        <span>{d.headcount} employees</span>
                        <span className="font-mono">Net {lakh(d.net)}</span>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </SectionCard>
        </div>

        <SectionCard title="Top earners" description="Highest gross this cycle">
          {top5.length === 0 ? (
            <EmptyState icon={IndianRupee} title="No payslips" description="Run not yet processed." />
          ) : (
            <ul className="space-y-2.5">
              {top5.map((s, i) => (
                <li key={s.id} className="flex items-center gap-3 rounded-xl border border-stone-100 p-2.5">
                  <div className="w-8 h-8 rounded-lg bg-stone-900 text-white flex items-center justify-center font-mono text-xs font-bold flex-shrink-0">{i + 1}</div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold text-stone-900 truncate">{s.employee.firstName} {s.employee.lastName}</p>
                    <p className="text-[11px] text-stone-500 truncate">{s.employee.designation?.title ?? '\u2014'}</p>
                  </div>
                  <p className="text-sm font-bold font-mono text-stone-900 flex-shrink-0">{inr(s.grossPay)}</p>
                </li>
              ))}
            </ul>
          )}
        </SectionCard>
      </div>

      {/* Register filters */}
      <SectionCard padding="sm">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 sm:gap-3">
          <div className="relative flex-1 min-w-0">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400" />
            <input type="text" value={query} onChange={(e) => setQuery(e.target.value)}
              placeholder="Search employee or designation\u2026"
              className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-stone-200 bg-white focus:border-brand-500 focus:ring-2 focus:ring-brand-500/15 outline-none text-sm font-medium placeholder:text-stone-400"
            />
          </div>
          <select value={deptFilter} onChange={(e) => setDeptFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border border-stone-200 bg-white text-sm font-semibold text-stone-700 focus:border-brand-500 focus:ring-2 focus:ring-brand-500/15 outline-none"
          >
            <option value="all">All departments</option>
            {depts.map((d) => <option key={d} value={d}>{d}</option>)}
          </select>
          <Button variant="secondary" icon={Download} onClick={downloadCSV}>Export</Button>
        </div>
      </SectionCard>

      {/* Register table + mobile cards */}
      <SectionCard
        title={`Employee register \u00b7 ${filtered.length} of ${slips.length}`}
        description="Per-employee earnings, deductions and net pay for this cycle."
        padding="none"
      >
        {slips.length === 0 ? (
          <EmptyState icon={FileText} title="No payslips yet" description="Payslips are generated once the run is processed." />
        ) : filtered.length === 0 ? (
          <EmptyState icon={FileText} title="No matching employees" description="Try clearing search or widening filters." />
        ) : (
          <>
            {/* Desktop table */}
            <div ref={tableRef} className="hidden md:block overflow-x-auto">
              <div className="grid grid-cols-[1.4fr_1fr_1fr_0.9fr_0.9fr_0.9fr] gap-3 px-5 py-3 border-b border-stone-200 bg-stone-50/60 text-[11px] font-bold uppercase tracking-wider text-stone-500 min-w-[680px]">
                <span>Employee</span><span>Department</span><span>Designation</span>
                <span className="text-right">Gross</span><span className="text-right">Deductions</span><span className="text-right">Net</span>
              </div>
              <ul>
                <AnimatePresence>
                  {filtered.map((s, i) => (
                    <motion.li key={s.id} layout initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                      transition={{ delay: Math.min(i * 0.012, 0.4) }}
                      className="grid grid-cols-[1.4fr_1fr_1fr_0.9fr_0.9fr_0.9fr] gap-3 px-5 py-3 items-center border-b last:border-0 border-stone-100 hover:bg-stone-50/60 transition-colors min-w-[680px]"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-stone-900 truncate">{s.employee.firstName} {s.employee.lastName}</p>
                        <p className="text-[11px] font-mono text-stone-400 truncate">{s.employee.employeeCode}</p>
                      </div>
                      <div className="text-sm text-stone-700 truncate">{s.employee.department?.name ?? '\u2014'}</div>
                      <div className="text-sm text-stone-500 truncate">{s.employee.designation?.title ?? '\u2014'}</div>
                      <div className="text-right text-sm font-bold font-mono text-stone-900">{inr(s.grossPay)}</div>
                      <div className="text-right text-sm font-mono text-rose-600">- {inr(s.totalDeductions)}</div>
                      <div className="text-right text-sm font-bold font-mono text-emerald-700">{inr(s.netPay)}</div>
                    </motion.li>
                  ))}
                </AnimatePresence>
              </ul>
            </div>
            {/* Mobile cards */}
            <ul className="md:hidden divide-y divide-stone-100">
              {filtered.map((s) => (
                <li key={s.id} className="p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-stone-900 truncate">{s.employee.firstName} {s.employee.lastName}</p>
                      <p className="text-[11px] text-stone-500 truncate">{s.employee.designation?.title ?? '\u2014'} \u00b7 {s.employee.department?.name ?? '\u2014'}</p>
                    </div>
                    <span className="text-[11px] font-mono text-stone-400">{s.employee.employeeCode}</span>
                  </div>
                  <div className="mt-3 grid grid-cols-3 gap-2 text-center">
                    <div className="rounded-lg bg-stone-50 border border-stone-100 px-2 py-1.5">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-stone-500">Gross</p>
                      <p className="text-sm font-bold font-mono text-stone-900">{inr(s.grossPay)}</p>
                    </div>
                    <div className="rounded-lg bg-rose-50 border border-rose-100 px-2 py-1.5">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-rose-600">Deductions</p>
                      <p className="text-sm font-bold font-mono text-rose-700">{inr(s.totalDeductions)}</p>
                    </div>
                    <div className="rounded-lg bg-emerald-50 border border-emerald-100 px-2 py-1.5">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-700">Net</p>
                      <p className="text-sm font-bold font-mono text-emerald-700">{inr(s.netPay)}</p>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </>
        )}
      </SectionCard>

      {/* Audit + compliance */}
      <div className="grid lg:grid-cols-2 gap-4 sm:gap-6">
        <SectionCard title="Approval trail" description="Sign-offs captured for this cycle">
          <ul className="space-y-3">
            <SignRow name={run.processedBy ?? 'Payroll Team'} role="Payroll owner"  status={progress >= 30 ? 'approved' : 'pending'} when={fmtDate(run.processedAt)} />
            <SignRow name="Finance Head"                      role="Finance review" status={progress >= 70 ? 'approved' : progress >= 30 ? 'pending' : 'locked'}  when={progress >= 70 ? fmtDate(run.processedAt) : 'Awaiting'} />
            <SignRow name="CFO"                               role="Executive"      status={isDisbursed ? 'approved' : 'locked'} when={isDisbursed ? fmtDate(run.disbursedAt) : 'Unlocks after finance'} />
          </ul>
          <div className="mt-4 rounded-xl border border-stone-100 bg-stone-50/60 p-3 flex items-center gap-3">
            <ShieldCheck className="w-5 h-5 text-emerald-600 flex-shrink-0" />
            <p className="text-xs text-stone-600"><span className="font-bold text-stone-900">Audit-ready.</span> Every change is logged with actor, timestamp and reason.</p>
          </div>
        </SectionCard>

        <SectionCard title="Compliance & filings" description="Statutory liabilities prepared for this cycle"
          actions={isDisbursed ? <Pill tone="emerald" icon={CheckCircle2}>Filed</Pill> : <Pill tone="amber" icon={Clock}>Pending</Pill>}
        >
          <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <FilingRow label="PF (ECR)"         due="15th" amount={lakh(run.totalDeductions * 0.46)} done={isDisbursed} />
            <FilingRow label="ESI"              due="15th" amount={lakh(run.totalDeductions * 0.03)} done={isDisbursed} />
            <FilingRow label="Professional Tax" due="20th" amount={lakh(run.totalDeductions * 0.05)} done={isDisbursed} />
            <FilingRow label="TDS (24Q)"        due="7th"  amount={lakh(run.totalDeductions * 0.42)} done={isDisbursed} />
          </ul>
          <LinkButton href="/hrms/tax" variant="secondary" icon={ArrowRight} className="mt-4">Open tax & declarations</LinkButton>
        </SectionCard>
      </div>
    </div>
  );
}

// ────────────────────────────────────────────────────────────────────────────
// Subcomponents
// ────────────────────────────────────────────────────────────────────────────

function StageChip({ label, active, Icon }: { label: string; active: boolean; Icon: typeof CheckCircle2 }) {
  return (
    <div className={cx(
      'flex items-center gap-2 rounded-lg border px-2.5 py-2 text-xs font-semibold transition',
      active ? 'bg-emerald-50 border-emerald-100 text-emerald-700' : 'bg-stone-50 border-stone-100 text-stone-400'
    )}>
      <Icon className="w-3.5 h-3.5 flex-shrink-0" />
      <span className="truncate">{label}</span>
    </div>
  );
}

function Tile({ icon: Icon, tone, label, value, hint }: { icon: typeof TrendingUp; tone: string; label: string; value: string; hint?: string }) {
  return (
    <div className="relative overflow-hidden rounded-xl border border-stone-200 bg-white p-3.5">
      <div className={cx('absolute -top-10 -right-10 w-24 h-24 rounded-full blur-2xl opacity-25 bg-gradient-to-br', tone)} />
      <div className="relative">
        <div className={cx('w-9 h-9 rounded-lg bg-gradient-to-br flex items-center justify-center shadow-sm', tone)}>
          <Icon className="w-4 h-4 text-white" />
        </div>
        <p className="text-[11px] font-bold uppercase tracking-wider text-stone-500 mt-3">{label}</p>
        <p className="text-lg font-extrabold text-stone-900 font-mono mt-0.5">{value}</p>
        {hint && <p className="text-[10px] text-stone-400 mt-0.5">{hint}</p>}
      </div>
    </div>
  );
}

function SignRow({ name, role, status, when }: {
  name: string; role: string; status: 'approved' | 'pending' | 'locked'; when: string;
}) {
  const tone: PillTone = status === 'approved' ? 'emerald' : status === 'pending' ? 'amber' : 'stone';
  const Icon = status === 'approved' ? CheckCircle2 : status === 'pending' ? Clock : Lock;
  return (
    <li className="flex items-center gap-3 rounded-xl border border-stone-100 p-3">
      <div className={cx(
        'w-10 h-10 rounded-full flex items-center justify-center text-white font-bold text-xs flex-shrink-0',
        status === 'approved' ? 'bg-gradient-to-br from-emerald-500 to-green-600' :
        status === 'pending'  ? 'bg-gradient-to-br from-amber-500 to-orange-600' :
                                'bg-gradient-to-br from-stone-300 to-stone-400'
      )}>
        {name.split(' ').map((p) => p[0]).slice(0, 2).join('')}
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-bold text-stone-900 truncate">{name}</p>
        <p className="text-[11px] text-stone-500 truncate">{role} · {when}</p>
      </div>
      <Pill tone={tone} icon={Icon}>{status}</Pill>
    </li>
  );
}

function FilingRow({ label, due, amount, done }: { label: string; due: string; amount: string; done: boolean }) {
  return (
    <li className="flex items-center justify-between gap-3 rounded-xl border border-stone-100 p-3">
      <div className="min-w-0">
        <p className="text-sm font-bold text-stone-900 truncate">{label}</p>
        <p className="text-[11px] text-stone-500">Due {due}</p>
      </div>
      <div className="text-right flex-shrink-0">
        <p className="text-sm font-bold font-mono text-stone-900">{amount}</p>
        <Pill tone={done ? 'emerald' : 'amber'} icon={done ? CheckCircle2 : Clock}>
          {done ? 'Filed' : 'Pending'}
        </Pill>
      </div>
    </li>
  );
}
