'use client';

/**
 * Payroll Admin dashboard — emerald/green theme.
 * Focus: payroll runs, payslips, salary structures, tax & compliance.
 */

import { useEffect, useState } from 'react';
import {
  Wallet, Receipt, FileText, Landmark, Calculator, ShieldCheck, Users,
  ClipboardList, FileSpreadsheet, Coins, Sparkles,
} from 'lucide-react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { api } from '@/lib/hrms-api';
import { useCurrency } from '@/hooks/useCurrency';
import { cx } from '@/components/hrms/ui';
import { getProfile } from '@/lib/payroll-compliance';
import type { DashboardResponse } from '@/lib/hrms-dashboard-types';
import {
  greetingFor, DashboardHero, KpiStrip, ModuleHub, QuickActionsCard,
  type KpiCard, type ModuleTile, type QuickAction,
} from './shared';
import AttendanceWidget from './AttendanceWidget';

const MODULES: ModuleTile[] = [
  { href: '/hrms/payroll',            label: 'Payroll Runs', icon: Wallet,         tone: 'from-emerald-500 to-green-600',  tint: 'bg-emerald-50/70 border-emerald-200/70' },
  { href: '/hrms/payslips',           label: 'Payslips',     icon: Receipt,        tone: 'from-teal-500 to-emerald-600',   tint: 'bg-teal-50/70 border-teal-200/70' },
  { href: '/hrms/payroll/structures', label: 'Salary',       icon: Coins,tone: 'from-lime-500 to-green-600',    tint: 'bg-lime-50/70 border-lime-200/70' },
  { href: '/hrms/tax',                label: 'Tax',          icon: Calculator,     tone: 'from-amber-500 to-orange-600',   tint: 'bg-amber-50/70 border-amber-200/70' },
  { href: '/hrms/payroll/reports',    label: 'Reports',      icon: FileText,       tone: 'from-sky-500 to-blue-600',       tint: 'bg-sky-50/70 border-sky-200/70' },
  { href: '/hrms/audit-logs',         label: 'Audit',        icon: ShieldCheck,    tone: 'from-violet-500 to-purple-600',  tint: 'bg-violet-50/70 border-violet-200/70' },
  { href: '/hrms/employees',          label: 'Employees',    icon: Users,          tone: 'from-stone-500 to-stone-700',    tint: 'bg-stone-100/70 border-stone-300/70' },
  { href: '/hrms/analytics',          label: 'Analytics',    icon: FileSpreadsheet, tone: 'from-rose-500 to-pink-600',     tint: 'bg-rose-50/70 border-rose-200/70' },
];

const QUICK_ACTIONS: QuickAction[] = [
  { href: '/hrms/payroll/process',     label: 'Process Payroll',  icon: Wallet,          color: 'from-emerald-500 to-green-600' },
  { href: '/hrms/payslips',            label: 'Generate Payslips',icon: Receipt,         color: 'from-teal-500 to-emerald-600' },
  { href: '/hrms/payroll/structures',  label: 'Salary Structures',icon: Coins,color: 'from-lime-500 to-green-600' },
  { href: '/hrms/tax',                 label: 'Tax Filings',      icon: Calculator,      color: 'from-amber-500 to-orange-600' },
  { href: '/hrms/payroll/reports',     label: 'Payroll Reports',  icon: FileText,        color: 'from-sky-500 to-blue-600' },
  { href: '/hrms/reports',             label: 'All Reports',      icon: FileSpreadsheet, color: 'from-rose-500 to-pink-600' },
];

interface PayrollExtra {
  totalRuns: number;
  draftRuns: number;
  latestAmount: number | null;
  latestPeriod: string | null;
  latestStatus: string | null;
  pendingReimburse: number;
  payslipCount: number;
}

export default function PayrollAdminDashboard({ data, userName }: { data: DashboardResponse; userName: string }) {
  const { word, firstName } = greetingFor(userName);
  const [extra, setExtra] = useState<PayrollExtra | null>(null);
  const [complianceHint, setComplianceHint] = useState('PF · ESI · PT · LWF'); // safe India default until loaded

  useEffect(() => {
    (async () => {
      const results = await Promise.allSettled([
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        api.get<any>('/api/hrms/payroll', { limit: 5 }),
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        api.get<any>('/api/hrms/payslips', { limit: 1 }),
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        api.get<any>('/api/hrms/settings/company'),
      ]);
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const payroll: any = results[0].status === 'fulfilled' ? results[0].value : null;
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const payslips: any = results[1].status === 'fulfilled' ? results[1].value : null;
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const company: any = results[2].status === 'fulfilled' ? results[2].value : null;

      // Derive country-aware compliance hint
      const countryName = company?.data?.address?.country ?? null;
      const profile = getProfile(countryName);
      const deductionCodes = profile.statutoryDeductions
        .map((d) => d.code)
        .join(' · ');
      setComplianceHint(deductionCodes);

      const runs: Array<Record<string, unknown>> = payroll?.data ?? [];
      const draftRuns = runs.filter((r) => r.status === 'DRAFT' || r.status === 'PROCESSING').length;
      const latest = runs[0];
      setExtra({
        totalRuns: payroll?.pagination?.total ?? runs.length,
        draftRuns,
        latestAmount: latest ? Number(latest.totalNetPay ?? latest.netPay ?? 0) : null,
        latestPeriod: latest ? String(latest.name ?? latest.period ?? '—') : null,
        latestStatus: latest ? String(latest.status ?? '—') : null,
        pendingReimburse: 0,
        payslipCount: payslips?.pagination?.total ?? 0,
      });
    })();
  }, []);

  const { fmt } = useCurrency();
  const fmtINR = (n: number | null | undefined) => n == null ? '—' : fmt(n);

  const kpis: KpiCard[] = [
    { label: 'Active Employees', value: data.stats.totalEmployees, hint: 'On payroll', href: '/hrms/employees', tone: 'from-stone-500 to-stone-700', glow: 'bg-stone-400/20', icon: Users },
    { label: 'Last Payroll', value: fmtINR(extra?.latestAmount ?? null), hint: extra?.latestPeriod ?? 'No runs yet', href: '/hrms/payroll', tone: 'from-emerald-500 to-green-600', glow: 'bg-emerald-400/20', icon: Wallet },
    { label: 'Draft Runs', value: extra?.draftRuns ?? '—', hint: 'In progress / not posted', href: '/hrms/payroll', tone: 'from-amber-500 to-orange-600', glow: 'bg-amber-400/20', icon: ClipboardList },
    { label: 'Payslips Issued', value: extra?.payslipCount ?? '—', hint: 'All-time', href: '/hrms/payslips', tone: 'from-teal-500 to-emerald-600', glow: 'bg-teal-400/20', icon: Receipt },
    { label: 'Total Runs', value: extra?.totalRuns ?? '—', hint: 'Payroll cycles', href: '/hrms/payroll', tone: 'from-lime-500 to-green-600', glow: 'bg-lime-400/20', icon: FileSpreadsheet },
    { label: 'Compliance', value: 'OK', hint: complianceHint, href: '/hrms/payroll/reports', tone: 'from-violet-500 to-purple-600', glow: 'bg-violet-400/20', icon: ShieldCheck },
  ];

  return (
    <div className="w-full min-w-0 max-w-7xl mx-auto px-3 sm:px-4 lg:px-6 pb-10 space-y-6">
      <DashboardHero
        greeting={word}
        firstName={firstName}
        subtitle="Finance command — payroll runs, payslips, tax & compliance."
        themeBg="from-emerald-900 via-green-900 to-stone-900"
        haloA="bg-emerald-500/20"
        haloB="bg-lime-500/15"
        badges={[
          { icon: Wallet, text: 'Payroll Admin', tone: 'emerald' },
          { icon: Landmark, text: 'Finance', tone: 'teal' },
        ]}
      />

      <KpiStrip kpis={kpis} />

      <AttendanceWidget />

      <ModuleHub title="Payroll & Tax" modules={MODULES} />

      <div className="grid lg:grid-cols-3 gap-4 sm:gap-5">
        {/* Latest payroll run + recent activity */}
        <div className="lg:col-span-2 space-y-4">
          <div className="bg-white rounded-2xl border border-stone-200 shadow-sm overflow-hidden">
            <div className="flex items-center gap-2.5 px-5 py-4 border-b border-stone-100">
              <span className="w-7 h-7 rounded-lg bg-gradient-to-br from-emerald-500 to-green-600 flex items-center justify-center shadow-sm">
                <Wallet className="w-3.5 h-3.5 text-white" />
              </span>
              <h3 className="text-sm font-bold text-stone-900">Latest Payroll Run</h3>
              <Link href="/hrms/payroll" className="ml-auto text-xs font-semibold text-emerald-600 hover:text-emerald-800 transition">View all →</Link>
            </div>
            <div className="p-5">
              {extra?.latestPeriod ? (
                <div className="grid sm:grid-cols-3 gap-4">
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-stone-400">Period</p>
                    <p className="text-base font-bold text-stone-900 mt-1">{extra.latestPeriod}</p>
                  </div>
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-stone-400">Net Disbursed</p>
                    <p className="text-base font-bold text-stone-900 mt-1">{fmtINR(extra.latestAmount)}</p>
                  </div>
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-stone-400">Status</p>
                    <span className={cx(
                      'inline-flex items-center gap-1 mt-1 px-2.5 py-1 rounded-full text-[11px] font-bold',
                      extra.latestStatus === 'COMPLETED' ? 'bg-emerald-100 text-emerald-700' :
                      extra.latestStatus === 'PROCESSING' ? 'bg-amber-100 text-amber-700' :
                      'bg-stone-100 text-stone-600'
                    )}>
                      <Sparkles className="w-3 h-3" /> {extra.latestStatus ?? '—'}
                    </span>
                  </div>
                </div>
              ) : (
                <p className="text-sm text-stone-500 py-4 text-center">No payroll runs yet. Process your first run to see it here.</p>
              )}
            </div>
          </div>

          {/* Compliance + tax mini summary */}
          <div className="grid sm:grid-cols-2 gap-4">
            {[
              { icon: ShieldCheck, label: 'PF & ESI',    desc: 'Statutory deductions', href: '/hrms/payroll/reports', tone: 'from-violet-500 to-purple-600' },
              { icon: Calculator,  label: 'Income Tax',  desc: 'TDS & investments',    href: '/hrms/tax',        tone: 'from-amber-500 to-orange-600' },
            ].map((c) => {
              const Icon = c.icon;
              return (
                <Link key={c.href} href={c.href} className="group block">
                  <motion.div
                    initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
                    className="bg-white rounded-2xl border border-stone-200 shadow-sm p-5 hover:shadow-md hover:-translate-y-0.5 transition-all duration-200"
                  >
                    <div className="flex items-center gap-3">
                      <span className={cx('w-10 h-10 rounded-xl bg-gradient-to-br flex items-center justify-center shadow-sm', c.tone)}>
                        <Icon className="w-5 h-5 text-white" />
                      </span>
                      <div>
                        <p className="text-sm font-bold text-stone-900">{c.label}</p>
                        <p className="text-xs text-stone-500 mt-0.5">{c.desc}</p>
                      </div>
                    </div>
                  </motion.div>
                </Link>
              );
            })}
          </div>
        </div>

        <div className="space-y-4">
          <QuickActionsCard
            title="Payroll Shortcuts"
            actions={QUICK_ACTIONS}
            iconTone="from-emerald-600 to-green-700"
            iconColor="text-white"
            Icon={Wallet}
          />
        </div>
      </div>
    </div>
  );
}
