'use client';

/**
 * My Payslips — full-stack history and breakdown for the signed-in employee.
 * Wired to /api/hrms/payslips which reads real PaySlip records from Prisma.
 */

import { useCallback, useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  FileText, Download, Wallet, TrendingUp, Calendar,
  CheckCircle2, ShieldCheck, Landmark, AlertTriangle,
  RefreshCw, Loader2,
} from 'lucide-react';
import {
  PageHeader, SectionCard, Pill, Button, EmptyState, Skeleton, cx, type PillTone,
} from '@/components/hrms/ui';
import { api, getActiveRole, getCurrentEmployeeId, fetchCurrentEmployee,
  toastError, toastSuccess,
} from '@/lib/hrms-api';
import { useCurrency } from '@/hooks/useCurrency';
import Link from 'next/link';
import { useLocale } from '@/components/providers/LocaleProvider';

interface PaySlipItem { name: string; amount: number }

interface PaySlip {
  id: string;
  employeeId: string;
  payrollRunId: string;
  basicPay: number;
  earnings: PaySlipItem[];
  totalEarnings: number;
  deductions: PaySlipItem[];
  totalDeductions: number;
  grossPay: number;
  netPay: number;
  employerContributions: PaySlipItem[];
  ytdEarnings: number;
  ytdDeductions: number;
  ytdTax: number;
  generatedAt: string;
  downloadedAt: string | null;
  payrollRun: {
    id: string;
    name: string;
    month: number;
    year: number;
    status: string;
    payDate: string | null;
  };
}

interface PayslipsResp {
  data: PaySlip[];
  pagination: { total: number; page: number; limit: number; totalPages: number };
  ytd: { ytdEarnings: number; ytdDeductions: number; ytdTax: number };
}

const MONTH_NAMES = [
  '', 'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

function monthLabel(slip: PaySlip) {
  return `${MONTH_NAMES[slip.payrollRun.month]} ${slip.payrollRun.year}`;
}

function runStatusTone(status: string): PillTone {
  switch (status) {
    case 'DISBURSED': return 'emerald';
    case 'COMPLETED': return 'sky';
    case 'PROCESSING': return 'amber';
    default: return 'stone';
  }
}

function fmtDate(d: string | null) {
  if (!d) return '—';
  return new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

export default function PayslipsPage() {
  const { t } = useLocale();
  const { fmt: inr } = useCurrency();
  const [slips, setSlips] = useState<PaySlip[]>([]);
  const [ytd, setYtd] = useState({ ytdEarnings: 0, ytdDeductions: 0, ytdTax: 0 });
  const [total, setTotal] = useState(0);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [downloading, setDownloading] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      let userId = getCurrentEmployeeId();
      if (!userId) {
        const me = await fetchCurrentEmployee();
        userId = me?.id ?? null;
      }
      if (!userId) throw new Error('Could not resolve employee ID. Please refresh.');
      const json = await api.get<PayslipsResp>('/api/hrms/payslips', {
        limit: 24,
      });
      const fetchedData = json.data ?? [];
      setSlips(fetchedData);
      setYtd(json.ytd);
      setTotal(json.pagination?.total ?? 0);
      if (fetchedData.length > 0 && !activeId) setActiveId(fetchedData[0].id);
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Failed to load payslips';
      setError(msg);
      toastError('Error loading payslips', msg);
    } finally {
      setLoading(false);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => { load(); }, [load]);

  const current = useMemo(() => slips.find((s) => s.id === activeId) ?? slips[0] ?? null, [slips, activeId]);

  const chartData = useMemo(() => slips.slice(0, 6).slice().reverse(), [slips]);
  const avgGross = slips.length ? slips.reduce((a, s) => a + s.grossPay, 0) / slips.length : 0;
  const avgNet   = slips.length ? slips.reduce((a, s) => a + s.netPay,   0) / slips.length : 0;

  const handleDownload = async (slip: PaySlip) => {
    setDownloading(slip.id);
    try {
      const label = monthLabel(slip).replace(/\s+/g, '_');
      const rows = [
        ['Component', 'Amount'],
        ...(slip.earnings  || []).map((e) => [e.name, e.amount]),
        ['Gross Pay', slip.grossPay],
        ...(slip.deductions || []).map((d) => [d.name, d.amount]),
        ['Net Pay', slip.netPay],
      ];
      const csv = rows.map((r) => r.join(',')).join('\n');
      const blob = new Blob([csv], { type: 'text/csv' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url; a.download = `Payslip_${label}.csv`; a.click();
      URL.revokeObjectURL(url);
      toastSuccess('Downloaded', `Payslip for ${monthLabel(slip)} downloaded.`);
    } catch {
      toastError('Download failed', 'Could not generate payslip CSV.');
    } finally {
      setDownloading(null);
    }
  };

  if (loading) {
    return (
      <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-5">
        <Skeleton className="h-28 rounded-2xl" />
        <div className="grid lg:grid-cols-3 gap-4">
          <Skeleton className="lg:col-span-2 h-64 rounded-2xl" />
          <Skeleton className="h-64 rounded-2xl" />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto">
        <EmptyState icon={AlertTriangle} title="Failed to load payslips" description={error}
          action={<Button variant="secondary" icon={RefreshCw} onClick={load}>Retry</Button>} />
      </div>
    );
  }

  if (slips.length === 0) {
    return (
      <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-5">
        <PageHeader eyebrow={t('payslips.eyebrow')} title={t('payslips.title')}
          description={t('payslips.description')}
          icon={Wallet} accent="amber"
          breadcrumbs={[{ label: 'HRMS', href: '/hrms/dashboard' }, { label: 'Payslips' }]} />
        <EmptyState icon={FileText} title="No payslips yet"
          description="Payslips will appear here once payroll has been processed for your pay period." />
      </div>
    );
  }

  const role = getActiveRole();
  const isAdmin = ['SUPER_ADMIN','HR_ADMIN','HR_MANAGER','PAYROLL_ADMIN'].includes(role ?? '');

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-5 sm:space-y-6">
      <PageHeader
        eyebrow={t('payslips.eyebrow')}
        title={t('payslips.title')}
        description="Download your monthly payslips and view a complete salary breakdown."
        icon={Wallet}
        accent="amber"
        breadcrumbs={[{ label: 'HRMS', href: '/hrms/dashboard' }, { label: 'Payslips' }]}
        actions={
          isAdmin ? (
            <Link href="/hrms/payroll"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-semibold text-brand-700 bg-brand-50 hover:bg-brand-100 border border-brand-200 transition-colors">
              <TrendingUp className="w-4 h-4" /> Payroll runs
            </Link>
          ) : undefined
        }
      />

      <div className="grid lg:grid-cols-3 gap-4 sm:gap-6">
        {/* Active payslip breakdown */}
        <div className="lg:col-span-2">
          {current ? (
            <SectionCard
              title={`Payslip · ${monthLabel(current)}`}
              description={`Generated ${fmtDate(current.generatedAt)}${current.payrollRun.payDate ? `  ·  Paid ${fmtDate(current.payrollRun.payDate)}` : ''}`}
              actions={
                <Button
                  variant="primary" size="sm" icon={downloading === current.id ? Loader2 : Download}
                  onClick={() => handleDownload(current)}
                  disabled={downloading === current.id}
                >
                  {downloading === current.id ? 'Downloading…' : 'Download CSV'}
                </Button>
              }
            >
              <div className="grid sm:grid-cols-3 gap-3">
                <KpiTile tone="from-emerald-500 to-green-600" icon={CheckCircle2} label="Net pay"    value={inr(current.netPay)} />
                <KpiTile tone="from-sky-500 to-indigo-600"    icon={TrendingUp}   label="Gross"      value={inr(current.grossPay)} />
                <KpiTile tone="from-rose-500 to-pink-600"     icon={FileText}     label="Deductions" value={inr(current.totalDeductions)} />
              </div>

              <div className="mt-5 grid sm:grid-cols-2 gap-4">
                {/* Earnings */}
                <div className="rounded-xl border border-stone-200 p-4">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-stone-500 mb-2">Earnings</p>
                  {(current.earnings ?? []).map((e) => (
                    <LineItem key={e.name} label={e.name} value={inr(e.amount)} />
                  ))}
                  <LineItem label="Gross pay" value={inr(current.grossPay)} strong />
                </div>
                {/* Deductions */}
                <div className="rounded-xl border border-stone-200 p-4">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-stone-500 mb-2">Deductions</p>
                  {(current.deductions ?? []).map((d) => (
                    <LineItem key={d.name} label={d.name} value={inr(d.amount)} />
                  ))}
                  <LineItem label="Total deductions" value={inr(current.totalDeductions)} strong />
                  <div className="mt-3 pt-3 border-t border-stone-200 flex items-center justify-between">
                    <span className="text-sm font-bold text-stone-900">Net pay</span>
                    <span className="text-lg font-extrabold text-emerald-700 font-mono">{inr(current.netPay)}</span>
                  </div>
                </div>
              </div>

              {/* Employer contributions */}
              {(current.employerContributions ?? []).length > 0 && (
                <div className="mt-4 rounded-xl border border-stone-100 bg-stone-50/60 p-3">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-stone-500 mb-2">Employer contributions</p>
                  <div className="grid sm:grid-cols-2 gap-x-6">
                    {(current.employerContributions ?? []).map((ec) => (
                      <LineItem key={ec.name} label={ec.name} value={inr(ec.amount)} />
                    ))}
                  </div>
                </div>
              )}
            </SectionCard>
          ) : null}
        </div>

        {/* History list */}
        <div className="space-y-4 sm:space-y-6">
          <SectionCard title="History" description="Tap a month to view its breakdown" padding="none">
            {slips.length === 0 ? (
              <div className="p-6 text-center text-stone-500 text-sm">No payslips yet.</div>
            ) : (
              <ul className="divide-y divide-stone-100 max-h-[520px] overflow-y-auto">
                {slips.map((p, i) => (
                  <motion.li key={p.id} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.02 }}>
                    <button
                      onClick={() => setActiveId(p.id)}
                      className={cx(
                        'w-full text-left p-4 flex items-center gap-3 transition-colors',
                        activeId === p.id ? 'bg-amber-50/50' : 'hover:bg-stone-50/60',
                      )}
                    >
                      <div className={cx(
                        'w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 transition-all',
                        activeId === p.id
                          ? 'bg-gradient-to-br from-amber-500 to-orange-600 text-white shadow-sm shadow-amber-500/30'
                          : 'bg-stone-100 text-stone-500',
                      )}>
                        <Calendar className="w-4 h-4" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-semibold text-stone-900 truncate text-sm">{monthLabel(p)}</p>
                        <p className="text-[11px] text-stone-500">
                          {p.payrollRun.payDate ? `Paid ${fmtDate(p.payrollRun.payDate)}` : 'Pending'}
                        </p>
                      </div>
                      <div className="text-right flex-shrink-0">
                        <p className="font-mono font-bold text-stone-900 text-sm">{inr(p.netPay)}</p>
                        <Pill tone={runStatusTone(p.payrollRun.status)} className="mt-0.5 !text-[10px]">
                          {p.payrollRun.status === 'DISBURSED' ? 'Paid' : p.payrollRun.status}
                        </Pill>
                      </div>
                    </button>
                  </motion.li>
                ))}
              </ul>
            )}
          </SectionCard>
        </div>
      </div>

      {/* Trend + YTD snapshot */}
      <div className="grid lg:grid-cols-3 gap-4 sm:gap-6">
        <div className="lg:col-span-2">
          <SectionCard
            title="Earnings trend"
            description="Net take-home over recent months"
          >
            {chartData.length > 0
              ? <MonthlyBars data={chartData} fmt={inr} />
              : <p className="text-sm text-stone-400 text-center py-8">Not enough data yet.</p>
            }
            <div className="mt-4 grid grid-cols-3 gap-3">
              <MiniStat label="Avg gross" value={inr(avgGross)} />
              <MiniStat label="Avg net"   value={inr(avgNet)} />
              <MiniStat label="Total payslips" value={total.toString()} />
            </div>
          </SectionCard>
        </div>

        <SectionCard
          title="YTD snapshot"
          description="Year-to-date totals from your payslips"
          actions={<Link href="/hrms/tax" className="text-sm font-semibold text-brand-600 hover:underline">View tax →</Link>}
        >
          <div className="space-y-3">
            <TaxRow label="YTD earnings"     value={inr(ytd.ytdEarnings)}   tone="stone" />
            <TaxRow label="YTD deductions"   value={inr(ytd.ytdDeductions)} tone="rose" />
            <TaxRow label="YTD tax (TDS)"    value={inr(ytd.ytdTax)}        tone="rose" />
            <div className="pt-3 mt-1 border-t border-stone-200 flex items-center justify-between">
              <span className="text-sm font-bold text-stone-900 inline-flex items-center gap-2">
                <Landmark className="w-4 h-4 text-stone-600" /> YTD net
              </span>
              <span className="text-lg font-extrabold text-emerald-700 font-mono">
                {inr(ytd.ytdEarnings - ytd.ytdDeductions)}
              </span>
            </div>
          </div>
          <div className="mt-4 rounded-xl border border-stone-100 bg-stone-50/60 p-3 flex items-center gap-3">
            <ShieldCheck className="w-4 h-4 text-emerald-600 flex-shrink-0" />
            <p className="text-[11px] text-stone-600">
              Declare investments under Section 80C to reduce TDS.{' '}
              <Link href="/hrms/tax" className="font-bold text-brand-600 hover:underline">Manage →</Link>
            </p>
          </div>
        </SectionCard>
      </div>
    </div>
  );
}

function MonthlyBars({ data, fmt }: { data: PaySlip[]; fmt: (n: number) => string }) {
  const max = Math.max(...data.map((d) => d.netPay), 1);
  return (
    <div>
      <div className="flex items-end gap-2 sm:gap-3 h-40">
        {data.map((d, i) => {
          const h = Math.max(8, Math.round((d.netPay / max) * 100));
          return (
            <motion.div
              key={d.id}
              initial={{ height: 0 }}
              animate={{ height: `${h}%` }}
              transition={{ delay: i * 0.06, duration: 0.5 }}
              className="flex-1 relative group rounded-t-lg bg-gradient-to-t from-emerald-500 to-teal-400 cursor-default"
              title={`${monthLabel(d)}: ${fmt(d.netPay)}`}
            >
              <span className="absolute -top-6 left-1/2 -translate-x-1/2 text-[10px] font-bold text-stone-700 opacity-0 group-hover:opacity-100 transition whitespace-nowrap pointer-events-none">
                {fmt(d.netPay)}
              </span>
            </motion.div>
          );
        })}
      </div>
      <div className="mt-2 flex justify-between text-[10px] font-semibold text-stone-400 uppercase tracking-wider">
        {data.map((d) => (
          <span key={d.id}>{MONTH_NAMES[d.payrollRun.month].slice(0, 3)}</span>
        ))}
      </div>
    </div>
  );
}

function MiniStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-stone-100 bg-stone-50/60 p-3 hover:bg-stone-100/60 transition-colors duration-200">
      <p className="text-[10px] font-bold uppercase tracking-wider text-stone-500">{label}</p>
      <p className="text-sm font-extrabold text-stone-900 font-mono mt-0.5 truncate">{value}</p>
    </div>
  );
}

function TaxRow({ label, value, tone }: { label: string; value: string; tone: PillTone | 'rose' | 'stone' }) {
  const color = tone === 'rose' ? 'text-rose-700' : 'text-stone-800';
  return (
    <div className="flex items-center justify-between text-sm">
      <span className="text-stone-600">{label}</span>
      <span className={cx('font-mono font-bold', color)}>{value}</span>
    </div>
  );
}

function KpiTile({ tone, icon: Icon, label, value }: { tone: string; icon: React.ElementType; label: string; value: string }) {
  return (
    <div className="group rounded-xl border border-stone-200/50 bg-white/80 backdrop-blur-sm p-4 relative overflow-hidden shadow-sm hover:shadow-lg hover:-translate-y-0.5 transition-all duration-300">
      <div className={cx('absolute -top-8 -right-8 w-24 h-24 rounded-full blur-2xl opacity-20 group-hover:opacity-30 bg-gradient-to-br transition-opacity duration-300', tone)} />
      <div className="relative">
        <div className={cx('w-9 h-9 rounded-lg bg-gradient-to-br flex items-center justify-center shadow-sm', tone)}>
          <Icon className="w-4 h-4 text-white" />
        </div>
        <p className="text-[11px] font-semibold uppercase tracking-wider text-stone-500 mt-3">{label}</p>
        <p className="text-xl font-extrabold text-stone-900 font-mono mt-0.5">{value}</p>
      </div>
    </div>
  );
}

function LineItem({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className={cx(
      'flex items-center justify-between py-1.5 text-sm',
      strong ? 'border-t border-stone-200 mt-1 pt-2 font-bold text-stone-900' : 'text-stone-600',
    )}>
      <span>{label}</span>
      <span className="font-mono">{value}</span>
    </div>
  );
}
