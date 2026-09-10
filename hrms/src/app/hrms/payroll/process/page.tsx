'use client';

/**
 * Run Payroll — multi-step payroll processing workflow.
 *
 * Enterprise rewrite: fully country-aware, all step actions wired to API,
 * real step state machine (PENDING → PROCESSING → DONE / ERROR),
 * disbursement label and deduction terminology driven by payroll-compliance profile.
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Wallet, CheckCircle2, Clock, Users, FileCheck, CreditCard, Send,
  AlertTriangle, ChevronRight, Play, Sparkles, ShieldCheck, Calendar,
  TrendingUp, Coins, XCircle, RotateCcw, Lock, Loader2,
} from 'lucide-react';
import {
  PageHeader, SectionCard, Pill, Button, StatCard, cx, type PillTone,
} from '@/components/hrms/ui';
import { api, toastError, toastSuccess } from '@/lib/hrms-api';
import { useCurrency } from '@/hooks/useCurrency';
import { getProfile, type PayrollCountryProfile } from '@/lib/payroll-compliance';
import { useLocale } from '@/components/providers/LocaleProvider';

// ─── API types ───────────────────────────────────────────────────────────────

interface DisbursementInfo {
  mode: string;
  disbursedCount: number;
  hasFile: boolean;
  fileName?: string;
  fileContentBase64?: string;
  countryCode?: string;
  currency?: string;
  label?: string;
  live?: boolean;
  accountingProvider?: string;
  accountingOk?: boolean;
  accountingError?: string;
  accountingFileName?: string;
  accountingFileContentBase64?: string;
}

interface ApiPayrollRun {
  id: string;
  name: string;
  month: number;
  year: number;
  payDate: string;
  status: string;
  totalEmployees: number;
  totalGrossPay: number;
  totalDeductions: number;
  totalNetPay: number;
  stepStatuses?: Partial<Record<StepId, StepStatus>>;
  validationFlags?: ValidationFlag[];
  signOffs?: SignOff[];
  attendanceSummary?: AttendanceSummary;
  earningsSummary?: EarningsSummary;
  deductionsSummary?: DeductionsSummary;
  disbursement?: DisbursementInfo;
}

interface ApiCompanySettings {
  address?: { country?: string };
  currency?: string;
}

interface ValidationFlag {
  id: string;
  tone: PillTone;
  icon: string;
  title: string;
  detail: string;
}

interface SignOff {
  name: string;
  role: string;
  status: 'approved' | 'pending' | 'locked';
  when: string;
}

interface AttendanceSummary {
  presentDays: number | null;
  leaveDays: number | null;
  lopDays: number | null;
}

interface EarningsSummary {
  basic: number | null;
  hra: number | null;
  allowances: number | null;
  bonusOt: number | null;
}

interface DeductionsSummary {
  items: Array<{ label: string; value: number | null }>;
}

// ─── Step machine ─────────────────────────────────────────────────────────────

type StepId =
  | 'lock_attendance'
  | 'validate_inputs'
  | 'compute_earnings'
  | 'apply_deductions'
  | 'generate_payslips'
  | 'bank_disbursement'
  | 'notify_employees';

type StepStatus = 'done' | 'current' | 'pending' | 'blocked' | 'error';

interface StepDef {
  id: StepId;
  label: string;
  description: (profile: PayrollCountryProfile) => string;
  apiAction: string;
  icon: typeof Users;
}

const STEP_DEFS: StepDef[] = [
  {
    id: 'lock_attendance',
    label: 'Lock attendance',
    description: () => 'Freeze attendance & leave inputs for the cycle.',
    apiAction: 'lock_attendance',
    icon: Lock,
  },
  {
    id: 'validate_inputs',
    label: 'Validate inputs',
    description: () => 'Run variance checks against last cycle and CTC structures.',
    apiAction: 'validate',
    icon: FileCheck,
  },
  {
    id: 'compute_earnings',
    label: 'Compute earnings',
    description: () => 'Apply allowances, bonuses, overtime and arrears.',
    apiAction: 'compute_earnings',
    icon: Wallet,
  },
  {
    id: 'apply_deductions',
    label: 'Apply deductions',
    description: (p) => `Apply ${p.deductionStepLabel} and loan repayments.`,
    apiAction: 'apply_deductions',
    icon: AlertTriangle,
  },
  {
    id: 'generate_payslips',
    label: 'Generate payslips',
    description: () => 'Produce password-protected PDF payslips for all employees.',
    apiAction: 'generate_payslips',
    icon: FileCheck,
  },
  {
    id: 'bank_disbursement',
    label: 'Bank disbursement',
    description: (p) => `Create ${p.disbursementLabel} and submit to bank.`,
    apiAction: 'disburse',
    icon: CreditCard,
  },
  {
    id: 'notify_employees',
    label: 'Notify employees',
    description: () => 'Email payslips and auto-post to employee portal.',
    apiAction: 'notify',
    icon: Send,
  },
];

const STATUS_TONE: Record<StepStatus, PillTone> = {
  done:    'emerald',
  current: 'brand',
  pending: 'stone',
  blocked: 'rose',
  error:   'rose',
};

const MONTH_NAMES = [
  'January','February','March','April','May','June',
  'July','August','September','October','November','December',
];

// ─── Component ────────────────────────────────────────────────────────────────

export default function RunPayrollPage() {
  const { t } = useLocale();
  const [loadingRun, setLoadingRun]     = useState(true);
  const [activeRun, setActiveRun]       = useState<ApiPayrollRun | null>(null);
  const [profile, setProfile]           = useState<PayrollCountryProfile | null>(null);
  const [stepStatuses, setStepStatuses] = useState<Partial<Record<StepId, StepStatus>>>({});
  const [disbursement, setDisbursement] = useState<DisbursementInfo | null>(null);
  const [actioningStep, setActioningStep] = useState<StepId | null>(null);
  const [skippingStep, setSkippingStep]   = useState<StepId | null>(null);
  const pollingRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const { compact } = useCurrency();

  // ── Fetch run + company country ──────────────────────────────────────────
  const fetchRun = useCallback(async () => {
    setLoadingRun(true);
    try {
      const [runRes, settingsRes] = await Promise.allSettled([
        (async () => {
          let r = await api.get<{ data: ApiPayrollRun[] }>('/api/hrms/payroll', { status: 'PROCESSING', limit: 1 });
          if (!(r.data ?? []).length) r = await api.get<{ data: ApiPayrollRun[] }>('/api/hrms/payroll', { status: 'DRAFT', limit: 1 });
          if (!(r.data ?? []).length) r = await api.get<{ data: ApiPayrollRun[] }>('/api/hrms/payroll', { status: 'COMPLETED', limit: 1 });
          if (!(r.data ?? []).length) r = await api.get<{ data: ApiPayrollRun[] }>('/api/hrms/payroll', { limit: 1 });
          return (r.data ?? [])[0] ?? null;
        })(),
        api.get<{ data: ApiCompanySettings }>('/api/hrms/settings/company'),
      ]);

      const run     = runRes.status === 'fulfilled'      ? runRes.value      : null;
      const company = settingsRes.status === 'fulfilled' ? settingsRes.value : null;

      const countryName = company?.data?.address?.country ?? null;
      const p = getProfile(countryName);
      setProfile(p);

      if (run) {
        setActiveRun(run);
        setStepStatuses(run.stepStatuses ?? deriveStepStatuses(run.status));
      }
    } catch {
      /* keep loading state */
    } finally {
      setLoadingRun(false);
    }
  }, []);

  useEffect(() => {
    fetchRun();
    return () => { if (pollingRef.current) clearTimeout(pollingRef.current); };
  }, [fetchRun]);

  // ── Derive step statuses from run.status when backend doesn't send them ──
  function deriveStepStatuses(runStatus: string): Partial<Record<StepId, StepStatus>> {
    if (runStatus === 'COMPLETED') {
      return Object.fromEntries(STEP_DEFS.map((s) => [s.id, 'done'])) as Record<StepId, StepStatus>;
    }
    if (runStatus === 'DRAFT' || runStatus === 'PROCESSING') {
      // Mark first pending step as current
      const statuses: Partial<Record<StepId, StepStatus>> = {};
      let foundCurrent = false;
      for (const step of STEP_DEFS) {
        if (!foundCurrent) { statuses[step.id] = 'current'; foundCurrent = true; }
        else { statuses[step.id] = 'pending'; }
      }
      return statuses;
    }
    return {};
  }

  // ── Advance a step ────────────────────────────────────────────────────────
  const advanceStep = useCallback(async (stepId: StepId, action: string) => {
    if (!activeRun) return;
    setActioningStep(stepId);
    try {
      const res = await api.post<{
        data: {
          stepStatuses: Partial<Record<StepId, StepStatus>>;
          run: ApiPayrollRun;
          disbursement?: DisbursementInfo;
        };
      }>(
        `/api/hrms/payroll/${activeRun.id}/step`,
        { action, stepId },
      );
      if (res.data?.stepStatuses) setStepStatuses(res.data.stepStatuses);
      if (res.data?.run) setActiveRun(res.data.run);
      const d = res.data?.disbursement || res.data?.run?.disbursement;
      if (d) setDisbursement(d);
      if (stepId === 'bank_disbursement' && d) {
        toastSuccess(
          d.live ? 'Live payout submitted' : 'Bank file ready',
          d.label
            ? `${d.label} · ${d.disbursedCount} employee(s) · ${d.countryCode || ''}`
            : `${STEP_DEFS.find((s) => s.id === stepId)?.label} done.`,
        );
      } else {
        toastSuccess('Step complete', `${STEP_DEFS.find((s) => s.id === stepId)?.label} done.`);
      }
    } catch (e) {
      setStepStatuses((prev) => ({ ...prev, [stepId]: 'error' }));
      toastError('Step failed', (e as Error).message);
    } finally {
      setActioningStep(null);
    }
  }, [activeRun]);

  // ── Skip a step ───────────────────────────────────────────────────────────
  const skipStep = useCallback(async (stepId: StepId) => {
    if (!activeRun) return;
    setSkippingStep(stepId);
    try {
      const res = await api.post<{ data: { stepStatuses: Partial<Record<StepId, StepStatus>> } }>(
        `/api/hrms/payroll/${activeRun.id}/step`,
        { action: 'skip', stepId },
      );
      if (res.data?.stepStatuses) setStepStatuses(res.data.stepStatuses);
      toastSuccess('Step skipped', `${STEP_DEFS.find((s) => s.id === stepId)?.label} skipped.`);
    } catch (e) {
      toastError('Skip failed', (e as Error).message);
    } finally {
      setSkippingStep(null);
    }
  }, [activeRun]);

  // ── Resume run (POST new run if none) ────────────────────────────────────
  const resumeOrStart = useCallback(async () => {
    if (activeRun) {
      // Resume: advance the first non-done step
      const firstPending = STEP_DEFS.find((s) => stepStatuses[s.id] === 'current' || stepStatuses[s.id] === 'error');
      if (firstPending) {
        await advanceStep(firstPending.id, firstPending.apiAction);
      }
      return;
    }
    try {
      const now  = new Date();
      const res  = await api.post<{ data: ApiPayrollRun }>('/api/hrms/payroll', {
        month: now.getMonth() + 1,
        year:  now.getFullYear(),
        name:  `${MONTH_NAMES[now.getMonth()]} ${now.getFullYear()}`,
      });
      setActiveRun(res.data);
      setStepStatuses(deriveStepStatuses(res.data.status));
      toastSuccess('Run started', `Payroll for ${res.data.name} initialised.`);
    } catch (e) {
      toastError('Could not start run', (e as Error).message);
    }
  }, [activeRun, stepStatuses, advanceStep]);

  // ── Derived display values ────────────────────────────────────────────────
  const p              = profile ?? getProfile(null); // fallback to IN profile
  const monthIdx       = activeRun ? Math.max(0, Math.min(11, activeRun.month - 1)) : 0;
  const cycle          = activeRun ? `${MONTH_NAMES[monthIdx]} ${activeRun.year}` : 'No active cycle';
  const gross          = activeRun?.totalGrossPay  ?? 0;
  const net            = activeRun?.totalNetPay    ?? 0;
  const headcount      = activeRun?.totalEmployees ?? 0;
  const doneCount      = STEP_DEFS.filter((s) => stepStatuses[s.id] === 'done').length;
  const pct            = Math.round((doneCount / STEP_DEFS.length) * 100);
  const isRunActive    = !!activeRun && activeRun.status !== 'COMPLETED';
  const runStatusLabel = activeRun ? activeRun.status : 'No active run';

  const deductionSummaryItems = activeRun?.deductionsSummary?.items
    ?? p.statutoryDeductions.map((d) => ({ label: d.label, value: null }));

  if (loadingRun) {
    return (
      <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto">
        <div className="flex items-center gap-3 text-stone-500 text-sm py-16 justify-center">
          <div className="w-5 h-5 rounded-full border-2 border-stone-300 border-t-brand-600 animate-spin" />
          Loading payroll run…
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-5 sm:space-y-6">
      <PageHeader
        eyebrow={t('payrollProcess.eyebrow')}
        title={`Run payroll · ${cycle}`}
        description={t('payrollProcess.description')}
        icon={Wallet}
        accent="amber"
        breadcrumbs={[
          { label: 'HRMS', href: '/hrms/dashboard' },
          { label: 'Payroll', href: '/hrms/payroll' },
          { label: 'Run payroll' },
        ]}
        actions={
          <Button variant="primary" icon={activeRun ? Play : Sparkles} onClick={resumeOrStart}>
            {activeRun ? 'Resume run' : 'Start run'}
          </Button>
        }
      />

      {/* KPI tiles */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <StatCard label="Headcount"      value={headcount || '—'}             icon={Users}      accent="sky"     hint="Included this cycle" />
        <StatCard label="Gross payout"   value={gross ? compact(gross) : '—'} icon={Coins}      accent="brand"   hint="Before deductions" />
        <StatCard label="Net payout"     value={net   ? compact(net)   : '—'} icon={TrendingUp} accent="emerald" hint="To be disbursed" />
        <StatCard label="Cycle progress" value={`${pct}%`}                    icon={Sparkles}   accent="amber"   hint={`${doneCount} of ${STEP_DEFS.length} steps done`} />
      </div>

      {/* Spotlight ring */}
      <SectionCard padding="md" className="relative overflow-hidden">
        <div className="pointer-events-none absolute -top-24 -right-24 w-72 h-72 rounded-full blur-3xl opacity-40 bg-gradient-to-br from-amber-400 to-orange-500" />
        <div className="relative flex flex-col md:flex-row md:items-center gap-5">
          <div className="relative w-28 h-28 flex-shrink-0">
            <svg viewBox="0 0 120 120" className="w-28 h-28 -rotate-90">
              <circle cx="60" cy="60" r="52" strokeWidth="10" className="fill-none stroke-stone-100" />
              <motion.circle
                cx="60" cy="60" r="52" strokeWidth="10" strokeLinecap="round"
                className="fill-none stroke-[url(#payGrad)]"
                strokeDasharray={2 * Math.PI * 52}
                initial={{ strokeDashoffset: 2 * Math.PI * 52 }}
                animate={{ strokeDashoffset: 2 * Math.PI * 52 * (1 - pct / 100) }}
                transition={{ duration: 1 }}
              />
              <defs>
                <linearGradient id="payGrad" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%"   stopColor="#f59e0b" />
                  <stop offset="100%" stopColor="#059669" />
                </linearGradient>
              </defs>
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-2xl font-extrabold text-stone-900 font-mono leading-none">{pct}%</span>
              <span className="text-[10px] font-bold uppercase tracking-wider text-stone-500 mt-1">complete</span>
            </div>
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center flex-wrap gap-2">
              <Pill tone={isRunActive ? 'amber' : activeRun ? 'emerald' : 'stone'} icon={isRunActive ? Clock : activeRun ? CheckCircle2 : Clock}>
                {runStatusLabel}
              </Pill>
              <Pill tone="sky">{p.countryName}</Pill>
            </div>
            <h3 className="mt-2 text-lg font-extrabold text-stone-900">Cycle {cycle}</h3>
            <p className="text-sm text-stone-500 mt-0.5">
              {activeRun?.payDate
                ? <>Target disbursement <span className="font-semibold text-stone-700">{new Date(activeRun.payDate).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}</span></>
                : 'Start a new payroll run to see disbursement details.'}
            </p>
          </div>
          <div className="flex items-center gap-2 flex-shrink-0">
            <Button variant="secondary" icon={Calendar} onClick={() => {}}>Re-schedule</Button>
            <Button variant="primary" icon={Play} onClick={resumeOrStart}>Resume</Button>
          </div>
        </div>
      </SectionCard>

      {disbursement && (
        <SectionCard
          title="Disbursement"
          description={
            disbursement.live
              ? `Live payout via ${disbursement.label || disbursement.mode}`
              : `Country bank file · ${disbursement.label || disbursement.mode}`
          }
        >
          <div className="flex flex-wrap items-center gap-3 text-sm text-stone-600">
            <Pill tone="sky">{disbursement.countryCode || p.countryCode}</Pill>
            <span>{disbursement.disbursedCount} employee(s)</span>
            <span>{disbursement.currency || p.defaultCurrency}</span>
            {disbursement.hasFile && disbursement.fileContentBase64 && (
              <Button
                variant="primary"
                size="sm"
                icon={CreditCard}
                onClick={() => {
                  const bin = atob(disbursement.fileContentBase64!);
                  const bytes = new Uint8Array(bin.length);
                  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
                  const blob = new Blob([bytes], { type: 'application/octet-stream' });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement('a');
                  a.href = url;
                  a.download = disbursement.fileName || `payroll-${disbursement.countryCode}.csv`;
                  a.click();
                  URL.revokeObjectURL(url);
                }}
              >
                Download {disbursement.fileName || 'bank file'}
              </Button>
            )}
            {disbursement.accountingFileContentBase64 && (
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  const bin = atob(disbursement.accountingFileContentBase64!);
                  const bytes = new Uint8Array(bin.length);
                  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
                  const blob = new Blob([bytes], { type: 'application/xml' });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement('a');
                  a.href = url;
                  a.download =
                    disbursement.accountingFileName ||
                    `payroll-journal-${disbursement.accountingProvider || 'tally'}.xml`;
                  a.click();
                  URL.revokeObjectURL(url);
                }}
              >
                Download {disbursement.accountingProvider || 'Tally'} journal
              </Button>
            )}
            {disbursement.accountingProvider && disbursement.accountingProvider !== 'none' && (
              <span
                className={
                  disbursement.accountingOk ? 'text-emerald-700' : 'text-amber-700'
                }
              >
                Accounting · {disbursement.accountingProvider}
                {disbursement.accountingOk
                  ? ' synced'
                  : disbursement.accountingError
                    ? `: ${disbursement.accountingError}`
                    : ' pending'}
              </span>
            )}
          </div>
        </SectionCard>
      )}

      {/* Steps */}
      <SectionCard title="Workflow" description="Each step unlocks the next once validated">
        <ol className="relative space-y-3">
          <span className="absolute left-[26px] top-5 bottom-5 w-px bg-stone-200" aria-hidden />
          <AnimatePresence initial={false}>
            {STEP_DEFS.map((stepDef, i) => {
              const status  = stepStatuses[stepDef.id] ?? 'pending';
              const Icon    = stepDef.icon;
              const isActioning = actioningStep === stepDef.id;
              const isSkipping  = skippingStep  === stepDef.id;
              const isCurrent   = status === 'current';
              const isError     = status === 'error';

              return (
                <motion.li
                  key={stepDef.id}
                  initial={{ opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.04 }}
                  className={cx(
                    'relative flex items-start gap-4 rounded-xl border p-4 transition',
                    isCurrent ? 'border-amber-300 bg-amber-50/40 shadow-sm' :
                    isError   ? 'border-rose-300  bg-rose-50/40  shadow-sm' :
                                'border-stone-200 bg-white',
                  )}
                >
                  <div className={cx(
                    'relative z-10 w-[52px] h-[52px] rounded-xl flex items-center justify-center flex-shrink-0',
                    status === 'done'    && 'bg-emerald-500 text-white',
                    isCurrent           && 'bg-gradient-to-br from-amber-500 to-orange-600 text-white shadow-sm',
                    status === 'pending' && 'bg-stone-100 text-stone-400 border border-stone-200',
                    status === 'blocked' && 'bg-rose-50 text-rose-600 border border-rose-200',
                    isError             && 'bg-rose-100 text-rose-600 border border-rose-200',
                  )}>
                    {status === 'done'  ? <CheckCircle2 className="w-6 h-6" /> :
                     isError           ? <XCircle className="w-5 h-5" /> :
                     isActioning       ? <Loader2 className="w-5 h-5 animate-spin" /> :
                                         <Icon className="w-5 h-5" />}
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-3 flex-wrap">
                      <div>
                        <p className="font-bold text-stone-900">{i + 1}. {stepDef.label}</p>
                        <p className="text-xs text-stone-500 mt-0.5">{stepDef.description(p)}</p>
                      </div>
                      <Pill tone={STATUS_TONE[status]}>
                        {isActioning ? 'running…' : isSkipping ? 'skipping…' : status}
                      </Pill>
                    </div>

                    {(isCurrent || isError) && (
                      <div className="mt-3 flex flex-wrap items-center gap-2">
                        <Button
                          variant="primary"
                          size="sm"
                          iconRight={ChevronRight}
                          onClick={() => advanceStep(stepDef.id, stepDef.apiAction)}
                          disabled={isActioning || isSkipping}
                        >
                          {isActioning ? 'Running…' : isError ? 'Retry' : 'Continue'}
                        </Button>
                        {!isError && (
                          <Button
                            variant="secondary"
                            size="sm"
                            icon={isSkipping ? Loader2 : undefined}
                            onClick={() => skipStep(stepDef.id)}
                            disabled={isActioning || isSkipping}
                          >
                            {isSkipping ? 'Skipping…' : 'Skip'}
                          </Button>
                        )}
                        {isError && (
                          <Button
                            variant="secondary"
                            size="sm"
                            icon={RotateCcw}
                            onClick={fetchRun}
                          >
                            Refresh
                          </Button>
                        )}
                      </div>
                    )}
                  </div>
                </motion.li>
              );
            })}
          </AnimatePresence>
        </ol>
      </SectionCard>

      {/* Summary panels — country-aware deductions column */}
      <div className="grid md:grid-cols-3 gap-4">
        <SectionCard title="Attendance" description="Variance vs previous cycle">
          <Row label="Present days" value={fmt(activeRun?.attendanceSummary?.presentDays)} tone="emerald" />
          <Row label="Leave days"   value={fmt(activeRun?.attendanceSummary?.leaveDays)}   tone="amber" />
          <Row label="LOP days"     value={fmt(activeRun?.attendanceSummary?.lopDays)}      tone="rose" />
        </SectionCard>
        <SectionCard title="Earnings" description="Gross & components">
          <Row label="Basic"      value={activeRun?.earningsSummary?.basic      != null ? compact(activeRun.earningsSummary.basic)      : '—'} tone="sky" />
          <Row label="HRA / Allow" value={activeRun?.earningsSummary?.hra       != null ? compact(activeRun.earningsSummary.hra)        : '—'} tone="violet" />
          <Row label="Allowances" value={activeRun?.earningsSummary?.allowances != null ? compact(activeRun.earningsSummary.allowances) : '—'} tone="brand" />
          <Row label="Bonus / OT" value={activeRun?.earningsSummary?.bonusOt   != null ? compact(activeRun.earningsSummary.bonusOt)    : '—'} tone="amber" />
        </SectionCard>
        <SectionCard title="Deductions" description={p.deductionStepLabel}>
          {deductionSummaryItems.map((item) => (
            <Row key={item.label} label={item.label} value={item.value != null ? compact(item.value) : '—'} tone="stone" />
          ))}
        </SectionCard>
      </div>

      {/* Validation & sign-off */}
      <div className="grid lg:grid-cols-2 gap-4 sm:gap-6">
        <SectionCard
          title="Validation insights"
          description="Anomalies flagged during pre-flight checks"
          actions={
            <Pill tone={(activeRun?.validationFlags ?? []).length > 0 ? 'rose' : 'amber'} icon={AlertTriangle}>
              {(activeRun?.validationFlags ?? []).length} flags
            </Pill>
          }
        >
          <ul className="space-y-2.5">
            {(activeRun?.validationFlags ?? []).length === 0 ? (
              <li className="text-sm text-stone-400 italic">No validation flags yet. Start the cycle to run checks.</li>
            ) : (
              (activeRun?.validationFlags ?? []).map((f) => (
                <Flag key={f.id} tone={f.tone} title={f.title} detail={f.detail} />
              ))
            )}
          </ul>
        </SectionCard>

        <SectionCard title="Sign-off & compliance" description="Required approvals before disbursement">
          <ul className="space-y-3">
            {(activeRun?.signOffs ?? []).length === 0 ? (
              <li className="text-sm text-stone-400 italic">No sign-offs recorded yet.</li>
            ) : (
              (activeRun?.signOffs ?? []).map((s) => (
                <SignRow key={s.name} name={s.name} role={s.role} status={s.status} when={s.when} />
              ))
            )}
          </ul>
          <div className="mt-4 rounded-xl border border-stone-100 bg-stone-50/60 p-3 flex items-center gap-3">
            <ShieldCheck className="w-5 h-5 text-emerald-600 flex-shrink-0" />
            <p className="text-xs text-stone-600">
              <span className="font-bold text-stone-900">Compliance ready.</span>{' '}
              {p.deductionStepLabel} liabilities will be computed automatically.
            </p>
          </div>
        </SectionCard>
      </div>
    </div>
  );
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function fmt(v: number | null | undefined): string {
  return v != null ? String(v) : '—';
}

function Flag({ tone, title, detail }: { tone: PillTone; title: string; detail: string }) {
  const map: Record<PillTone, string> = {
    brand:   'text-brand-600 bg-brand-50 border-brand-100',
    emerald: 'text-emerald-600 bg-emerald-50 border-emerald-100',
    amber:   'text-amber-600 bg-amber-50 border-amber-100',
    rose:    'text-rose-600 bg-rose-50 border-rose-100',
    sky:     'text-sky-600 bg-sky-50 border-sky-100',
    violet:  'text-violet-600 bg-violet-50 border-violet-100',
    stone:   'text-stone-600 bg-stone-50 border-stone-200',
  };
  return (
    <li className="flex items-start gap-3 rounded-xl border border-stone-100 p-3">
      <span className={cx('w-8 h-8 rounded-lg border flex items-center justify-center flex-shrink-0', map[tone])}>
        <AlertTriangle className="w-4 h-4" />
      </span>
      <div className="min-w-0">
        <p className="text-sm font-bold text-stone-900">{title}</p>
        <p className="text-[11px] text-stone-500 mt-0.5">{detail}</p>
      </div>
    </li>
  );
}

function SignRow({ name, role, status, when }: { name: string; role: string; status: 'approved' | 'pending' | 'locked'; when: string }) {
  const tone: PillTone = status === 'approved' ? 'emerald' : status === 'pending' ? 'amber' : 'stone';
  const Icon = status === 'approved' ? CheckCircle2 : status === 'pending' ? Clock : ShieldCheck;
  return (
    <li className="flex items-center gap-3 rounded-xl border border-stone-100 p-3">
      <div className={cx(
        'w-10 h-10 rounded-full flex items-center justify-center text-white font-bold text-xs flex-shrink-0',
        status === 'approved' ? 'bg-gradient-to-br from-emerald-500 to-green-600' :
        status === 'pending'  ? 'bg-gradient-to-br from-amber-500 to-orange-600' :
                                'bg-gradient-to-br from-stone-300 to-stone-400',
      )}>
        {name.split(' ').map((part) => part[0]).slice(0, 2).join('')}
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-bold text-stone-900 truncate">{name}</p>
        <p className="text-[11px] text-stone-500">{role} · {when}</p>
      </div>
      <Pill tone={tone} icon={Icon}>{status}</Pill>
    </li>
  );
}

function Row({ label, value, tone = 'stone' }: { label: string; value: string; tone?: PillTone }) {
  return (
    <div className="flex items-center justify-between py-2 first:pt-0 last:pb-0 border-b last:border-0 border-stone-100">
      <span className="text-sm text-stone-600">{label}</span>
      <span className="text-sm font-bold text-stone-900 font-mono">{value}</span>
    </div>
  );
}
