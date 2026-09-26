'use client';

// =============================================================================
// DASHBOARD PAGE — Section Start
// Role-aware dashboard hub. Fetches real data via API, falls back to EMPTY
// states (never fake/mock data) when the API is unreachable.
// Single generic layout for all roles — banners adapt per role.
// =============================================================================

import { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import Link from 'next/link';
import {
  Users, UserPlus, CalendarDays, Clock, Wallet, ArrowUpRight, ArrowDownRight,
  AlertCircle, Award, ChevronRight, Sparkles, FileText, Code, Palette,
  TrendingUp, Megaphone, Headphones, HeartHandshake, Landmark, Lightbulb,
  UserCheck, Inbox, X, Wand2, Building2,
  Briefcase, BarChart3, Star, CheckCircle2, ListTodo, Receipt, PieChart,
  UserMinus, Target, DollarSign
} from 'lucide-react';
import type { HrmsRole } from '@/lib/hrms-db';
import { useLocale } from '@/components/providers/LocaleProvider';
import type {
  DashboardResponse,
  RecruitmentSummary, PayrollSummary, TeamSummary,
  LeaveBalanceItem, LastPayslip,
} from '@/lib/hrms-dashboard-types';
import { useCurrency } from '@/hooks/useCurrency';
import { fetchCurrentEmployee, getCurrentEmployeeId, api } from '@/lib/hrms-api';
import { hasHrmsPermission } from '@/lib/hrms-permissions';
import { getEmptyDashboardData } from '@/lib/hrms-dashboard-db';
import { DashboardSkeleton } from '@/components/ui/LoadingSkeleton';
import { clientBundleRegisterUrl } from '@/lib/platform-urls';

const REGISTER_URL = clientBundleRegisterUrl();

// --- End Imports -----------------------------------------------------------

const MONTH_KEYS = [
  'hrmsDash.month.jan', 'hrmsDash.month.feb', 'hrmsDash.month.mar', 'hrmsDash.month.apr',
  'hrmsDash.month.may', 'hrmsDash.month.jun', 'hrmsDash.month.jul', 'hrmsDash.month.aug',
  'hrmsDash.month.sep', 'hrmsDash.month.oct', 'hrmsDash.month.nov', 'hrmsDash.month.dec',
] as const;

const colorByType: Record<string, string> = {
  company: 'bg-emerald-100 text-emerald-700',
  deadline: 'bg-amber-100 text-amber-700',
  training: 'bg-purple-100 text-purple-700',
  payroll: 'bg-brand-100 text-brand-700',
  holiday: 'bg-rose-100 text-rose-700',
};

export default function HRMSDashboardPage() {
  const { t } = useLocale();
  const tv = (key: string, params?: Record<string, string | number>) =>
    t(key, params ? Object.fromEntries(Object.entries(params).map(([k, v]) => [k, String(v)])) : undefined);
  const getActivityText = (key: string, field: 'title' | 'description', params?: Record<string, string | number>) =>
    tv(`hrmsDash.activity.${key}.${field}`, params);
  const getTaskText = (key: string, params?: Record<string, string | number>) => {
    const normalizedKey = key === 'task.leave.pending'
      ? 'leavePending'
      : key === 'task.timesheet.pending'
        ? 'timesheetPending'
        : 'reviewPending';
    return tv(`hrmsDash.task.${normalizedKey}`, params);
  };

  const { fmt: fmtCurr, compact: compactCurr } = useCurrency();
  const [userRole, setUserRole] = useState<HrmsRole>('EMPLOYEE');
  const [userName, setUserName] = useState('User');
  const [currentEmployeeId, setCurrentEmployeeIdState] = useState<string | null>(null);
  const [data, setData] = useState<DashboardResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [mounted, setMounted] = useState(false);
  const [bannerDismissed, setBannerDismissed] = useState(false);
  const [profileBannerDismissed, setProfileBannerDismissed] = useState(false);
  const [demoBannerDismissed, setDemoBannerDismissed] = useState(false);

  // Resolve session from localStorage AFTER mount so server & initial client
  // render match (prevents Next.js hydration mismatch).
  useEffect(() => {
    setMounted(true);
    if (typeof window === 'undefined') return;
    try {
      const raw = localStorage.getItem('hrms_session');
      if (raw) {
        const s = JSON.parse(raw);
        const r = (s.role as HrmsRole) ?? 'EMPLOYEE';
        const n = (s.name as string) ?? t('hrmsDash.userFallback');
        if (r !== userRole) setUserRole(r);
        if (n !== userName) setUserName(n);
      }
    } catch {}
    const cachedId = getCurrentEmployeeId();
    if (cachedId) setCurrentEmployeeIdState(cachedId);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const greeting = useMemo(() => {
    const hour = new Date().getHours();
    if (hour < 12) return t('hrmsDash.morning');
    if (hour < 17) return t('hrmsDash.afternoon');
    return t('hrmsDash.evening');
  }, [t]);

  // Resolve current employee asynchronously only when we don't already have a
  // cached id. Org-wide roles (SUPER_ADMIN/HR_ADMIN/HR_MANAGER/PAYROLL_ADMIN)
  // don't need a personal id to render the dashboard, so we skip the lookup
  // for them entirely — this removes one source of post-login lag.
  useEffect(() => {
    const orgWide: HrmsRole[] = ['SUPER_ADMIN', 'HR_ADMIN', 'HR_MANAGER', 'PAYROLL_ADMIN'];
    if (orgWide.includes(userRole)) return;
    if (currentEmployeeId) return;
    fetchCurrentEmployee().then((emp) => {
      if (emp?.id) setCurrentEmployeeIdState(emp.id);
    }).catch(() => {});
  }, [userRole, currentEmployeeId]);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      setIsLoading(true);
      try {
        const res = await fetch(`/api/hrms/dashboard`, { cache: 'no-store' });
        if (cancelled) return;
        if (!res.ok) {
          setData(getEmptyDashboardData(userRole));
          setIsLoading(false);
          return;
        }
        const payload: DashboardResponse = await res.json();
        if (cancelled) return;
        setData(payload);
      } catch {
        if (!cancelled) setData(getEmptyDashboardData(userRole));
      }
      if (!cancelled) setIsLoading(false);
    };
    load();
    return () => { cancelled = true; };
  }, [userRole, currentEmployeeId]);

  if (!mounted || !data || isLoading) {
    return <DashboardSkeleton />;
  }

  const showSetupBanner = userRole === 'SUPER_ADMIN' && data.showSetupWizard === true && !bannerDismissed;

  async function dismissSetupBanner() {
    setBannerDismissed(true);
    try {
      await api.patch('/api/hrms/settings/company', { setupCompleted: true, updatedBy: 'banner-dismiss' });
    } catch { /* non-critical */ }
  }

  const setupBanner = showSetupBanner ? (
    <motion.div
      initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }}
      className="mx-auto max-w-7xl w-full mb-4 sm:mb-5"
    >
      <div className="relative flex flex-col sm:flex-row sm:items-center gap-3 rounded-2xl bg-gradient-to-r from-brand-600 to-teal-600 px-4 sm:px-5 py-4 shadow-md text-white overflow-hidden">
        <div className="pointer-events-none absolute -top-6 -right-6 w-32 h-32 rounded-full bg-white/10 blur-2xl" />
        <div className="flex items-center gap-3 flex-1 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-white/20 flex items-center justify-center flex-shrink-0">
            <Wand2 className="w-4 h-4 text-white" />
          </div>
          <div className="min-w-0">
            <p className="font-semibold text-sm">{t('hrmsDash.setupBannerTitle')}</p>
            <p className="text-xs text-white/80 mt-0.5">{t('hrmsDash.setupBannerDesc')}</p>
          </div>
        </div>
        <div className="flex items-center gap-2 flex-shrink-0">
          <Link
            href="/hrms/setup"
            className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-white text-brand-700 text-xs font-bold hover:bg-brand-50 transition-colors shadow-sm"
          >
            <Wand2 className="w-3.5 h-3.5" /> {t('hrmsDash.completeSetup')}
          </Link>
          <button
            onClick={dismissSetupBanner}
            className="p-1.5 rounded-lg hover:bg-white/20 transition-colors"
            aria-label={t('hrmsDash.dismiss')}
          >
            <X className="w-4 h-4 text-white/80" />
          </button>
        </div>
      </div>
    </motion.div>
  ) : null;

  const showProfileBanner = userRole === 'EMPLOYEE' && data.profileIncomplete === true && !profileBannerDismissed;

  const profileBanner = showProfileBanner ? (
    <motion.div
      initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }}
      className="mx-auto max-w-7xl w-full mb-4 sm:mb-5"
    >
      <div className="relative flex flex-col sm:flex-row sm:items-center gap-3 rounded-2xl bg-gradient-to-r from-amber-500 to-orange-500 px-4 sm:px-5 py-4 shadow-md text-white overflow-hidden">
        <div className="pointer-events-none absolute -top-6 -right-6 w-32 h-32 rounded-full bg-white/10 blur-2xl" />
        <div className="flex items-center gap-3 flex-1 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-white/20 flex items-center justify-center flex-shrink-0">
            <AlertCircle className="w-4 h-4 text-white" />
          </div>
          <div className="min-w-0">
            <p className="font-semibold text-sm">{t('hrmsDash.profileBannerTitle')}</p>
            <p className="text-xs text-white/80 mt-0.5">{t('hrmsDash.profileBannerDesc')}</p>
          </div>
        </div>
        <div className="flex items-center gap-2 flex-shrink-0">
          <Link
            href="/hrms/profile/setup"
            className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-white text-amber-700 text-xs font-bold hover:bg-amber-50 transition-colors shadow-sm"
          >
            {t('hrmsDash.completeProfile')}
          </Link>
          <button
            onClick={() => setProfileBannerDismissed(true)}
            className="p-1.5 rounded-lg hover:bg-white/20 transition-colors"
            aria-label={t('hrmsDash.dismiss')}
          >
            <X className="w-4 h-4 text-white/80" />
          </button>
        </div>
      </div>
    </motion.div>
  ) : null;

  const showDemoBanner = data.isDemo === true && !demoBannerDismissed;
  const demoBanner = showDemoBanner ? (
    <motion.div
      initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }}
      className="mx-auto max-w-7xl w-full mb-4 sm:mb-5"
    >
      <div className="relative flex flex-col sm:flex-row sm:items-center gap-3 rounded-2xl bg-gradient-to-r from-violet-600 to-indigo-600 px-4 sm:px-5 py-4 shadow-md text-white overflow-hidden">
        <div className="pointer-events-none absolute -top-6 -right-6 w-32 h-32 rounded-full bg-white/10 blur-2xl" />
        <div className="flex items-center gap-3 flex-1 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-white/20 flex items-center justify-center flex-shrink-0">
            <Building2 className="w-4 h-4 text-white" />
          </div>
          <div className="min-w-0">
            <p className="font-semibold text-sm">{t('hrmsDash.demoBannerTitle')}</p>
            <p className="text-xs text-white/80 mt-0.5">{t('hrmsDash.demoBannerDesc')}</p>
          </div>
        </div>
        <div className="flex items-center gap-2 flex-shrink-0">
          <Link
            href={REGISTER_URL}
            className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-white text-violet-700 text-xs font-bold hover:bg-violet-50 transition-colors shadow-sm"
          >
            <Building2 className="w-3.5 h-3.5" /> {t('hrmsDash.createCompany')}
          </Link>
          <button
            onClick={() => setDemoBannerDismissed(true)}
            className="p-1.5 rounded-lg hover:bg-white/20 transition-colors"
            aria-label={t('hrmsDash.dismiss')}
          >
            <X className="w-4 h-4 text-white/80" />
          </button>
        </div>
      </div>
    </motion.div>
  ) : null;

  return (
    <>
      {demoBanner}
      {setupBanner}
      {profileBanner}
      <div className="w-full min-w-0 max-w-7xl mx-auto px-3 sm:px-4 lg:px-6">
        <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} className="mb-5 sm:mb-7">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div className="min-w-0">
              <h1 className="text-xl sm:text-2xl md:text-3xl font-bold text-stone-900 break-words">{greeting}, {userName.split(' ')[0]}!</h1>
              <p className="text-stone-500 mt-1 flex items-start sm:items-center gap-2 text-sm sm:text-base">
                <Sparkles className="w-4 h-4 text-amber-500 mt-0.5 sm:mt-0 flex-shrink-0" />
                <span>{
                  userRole === 'EMPLOYEE'
                    ? t('hrmsDash.subtitleEmployee')
                    : userRole === 'MANAGER'
                      ? t('hrmsDash.subtitleManager')
                      : t('hrmsDash.subtitle')
                }</span>
            </p>
          </div>
          <span className="self-start px-3 py-1 bg-brand-100 text-brand-700 rounded-full text-xs sm:text-sm font-medium capitalize border border-brand-200/70 shadow-sm">
            {data.role.toLowerCase().replace('_', ' ')}
          </span>
        </div>
      </motion.div>

      {(() => {
        const isEmployeeView = userRole === 'EMPLOYEE';
        const isManagerView = userRole === 'MANAGER';
        const isPayrollAdmin = userRole === 'PAYROLL_ADMIN';
        const isHrRole = ['SUPER_ADMIN', 'HR_ADMIN', 'HR_MANAGER'].includes(userRole);

        const headcountLabel = isEmployeeView ? (t('hrmsDash.myDepartment')) : isManagerView ? (t('hrmsDash.teamSize')) : t('hrmsDash.totalEmployees');
        const headcountHref = isEmployeeView ? '/hrms/directory' : isManagerView ? '/hrms/team-dashboard' : '/hrms/employees';
        const attendanceLabel = isEmployeeView ? (t('hrmsDash.myAttendance')) : isManagerView ? (t('hrmsDash.teamAttendance')) : t('hrmsDash.attendanceRate');
        const attendanceHref = isEmployeeView ? '/hrms/attendance/my' : '/hrms/attendance';
        const leavesLabel = isEmployeeView ? (t('hrmsDash.myPendingLeaves')) : isManagerView ? (t('hrmsDash.teamPendingLeaves')) : t('hrmsDash.pendingLeaves');
        const leavesHref = isEmployeeView ? '/hrms/leave/my' : '/hrms/leave';

        // 4th stat card data
        const rs = data.recruitmentSummary as RecruitmentSummary | undefined;
        const ps = data.payrollSummary as PayrollSummary | undefined;
        const ts = data.teamSummary as TeamSummary | undefined;
        const lbs = data.leaveBalanceSummary as LeaveBalanceItem[] | undefined;
        const hasFourth = isHrRole || isPayrollAdmin || isManagerView || isEmployeeView;
        const fourthStatNode = (() => {
          if (isHrRole && rs !== undefined) return <StatCard title={t('hrmsDash.openPositions')} value={rs.openPositions} change={tv('hrmsDash.activeApplicants', { count: rs.activeApplicants })} trend="neutral" icon={<Briefcase className="w-5 h-5 text-white" />} color="purple" href="/hrms/settings/jobs" />;
          if (isPayrollAdmin && ps !== undefined) return <StatCard title={t('hrmsDash.netPayLastRun')} value={compactCurr(ps.netPay)} change={ps.lastRunName} trend="up" icon={<DollarSign className="w-5 h-5 text-white" />} color="emerald" href="/hrms/payroll" />;
          if (isManagerView && ts !== undefined) return <StatCard title={t('hrmsDash.teamOnLeaveToday')} value={ts.onLeaveToday} change={tv('hrmsDash.ofMembers', { count: ts.membersTotal })} trend="neutral" icon={<UserMinus className="w-5 h-5 text-white" />} color="amber" href="/hrms/leave" />;
          if (isEmployeeView && lbs) {
            const totalAvail = lbs.reduce((s, b) => s + b.available, 0);
            return <StatCard title={t('hrmsDash.leaveAvailable')} value={Math.floor(totalAvail)} change={t('hrmsDash.acrossLeaveTypes')} trend="up" icon={<CalendarDays className="w-5 h-5 text-white" />} color="purple" href="/hrms/leave/my" />;
          }
          return null;
        })();

        const gridCols = hasFourth && fourthStatNode ? 'grid-cols-1 sm:grid-cols-2 xl:grid-cols-4' : 'grid-cols-1 sm:grid-cols-2 xl:grid-cols-3';

        return (
          <section className={`grid ${gridCols} gap-3 sm:gap-4 mb-6 sm:mb-8`}>
            <StatCard title={headcountLabel} value={data.stats.totalEmployees} change={`+${data.stats.newHires} ${t('hrmsDash.thisMonth')}`} trend="up" icon={<Users className="w-5 h-5 text-white" />} color="brand" href={headcountHref} />
            <StatCard title={attendanceLabel} value={`${data.stats.attendanceRate}%`} change={isEmployeeView ? t('hrmsDash.thisMonth') : t('hrmsDash.vsLastMonth')} trend="up" icon={<Clock className="w-5 h-5 text-white" />} color="emerald" href={attendanceHref} />
            <StatCard title={leavesLabel} value={data.stats.pendingLeaves} change={t('hrmsDash.requiresApproval')} trend="neutral" icon={<CalendarDays className="w-5 h-5 text-white" />} color="amber" href={leavesHref} />
            {fourthStatNode}
          </section>
        );
      })()}


      <section className="grid grid-cols-1 xl:grid-cols-3 gap-4 sm:gap-6">
        <div className="xl:col-span-2 space-y-4 sm:space-y-6 min-w-0 order-2 xl:order-1">

          {/* ── PAYROLL_ADMIN: Payroll run summary ─────────────────────────── */}
          {userRole === 'PAYROLL_ADMIN' && (() => {
            const ps = data.payrollSummary as PayrollSummary | undefined;
            if (!ps) return <DashboardEmpty icon={<Receipt className="w-5 h-5" />} title={t('hrmsDash.noPayrollRuns')} description={t('hrmsDash.noPayrollRunsDesc')} actionHref="/hrms/payroll" actionLabel={t('hrmsDash.goToPayroll')} />;
            const statusColor: Record<string, string> = { DISBURSED: 'text-emerald-600 bg-emerald-50 border-emerald-200', PROCESSING: 'text-amber-600 bg-amber-50 border-amber-200', DRAFT: 'text-stone-600 bg-stone-50 border-stone-200' };
            const sc = statusColor[ps.lastRunStatus] ?? statusColor.DRAFT;
            return (
              <div className="bg-white rounded-2xl p-4 sm:p-6 border border-stone-200 ring-1 ring-inset ring-stone-100 shadow-sm hover:shadow-[0_10px_24px_rgba(0,0,0,0.07)] hover:ring-brand-200/60 transition-all duration-300">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
                  <h3 className="text-base sm:text-lg font-semibold text-stone-900 flex items-center gap-2">
                    <span className="w-8 h-8 rounded-lg bg-gradient-to-br from-emerald-500 to-teal-600 text-white flex items-center justify-center shadow-sm"><Receipt className="w-4 h-4" /></span>
                    {t('hrmsDash.lastPayrollRun')}
                  </h3>
                  <span className={`px-2.5 py-1 rounded-full text-xs font-semibold border ${sc}`}>{ps.lastRunStatus}</span>
                </div>
                <p className="text-sm font-medium text-stone-700 mb-4">{ps.lastRunName} · {tv('hrmsDash.employeesCount', { count: ps.employeeCount })}</p>
                <div className="grid grid-cols-3 gap-3">
                  {[
                    { label: t('hrmsDash.grossPay'), value: compactCurr(ps.gross), color: 'text-brand-700' },
                    { label: t('hrmsDash.deductions'), value: compactCurr(ps.deductions), color: 'text-rose-600' },
                    { label: t('hrmsDash.netPay'), value: compactCurr(ps.netPay), color: 'text-emerald-700' },
                  ].map(m => (
                    <div key={m.label} className="rounded-xl bg-stone-50 border border-stone-200 p-3 text-center">
                      <p className={`text-lg sm:text-xl font-extrabold ${m.color}`}>{m.value}</p>
                      <p className="text-[11px] text-stone-500 mt-0.5 font-medium">{m.label}</p>
                    </div>
                  ))}
                </div>
                <Link href="/hrms/payroll" className="mt-4 inline-flex items-center gap-1 text-sm text-brand-600 font-medium hover:underline">{t('hrmsDash.viewAllPayrollRuns')} <ChevronRight className="w-4 h-4" /></Link>
              </div>
            );
          })()}

          {/* ── PAYROLL_ADMIN: Compliance checklist ─────────────────────── */}
          {userRole === 'PAYROLL_ADMIN' && (() => {
            const ps2 = data.payrollSummary as PayrollSummary | undefined;
            const checks = [
              { label: t('hrmsDash.checkPayrollProcessed'), done: !!ps2, href: '/hrms/payroll' },
              { label: t('hrmsDash.checkDisbursement'), done: ps2?.lastRunStatus === 'DISBURSED', href: '/hrms/payroll' },
              { label: t('hrmsDash.checkActiveOnPayroll'), done: data.stats.totalEmployees > 0, href: '/hrms/employees' },
              { label: t('hrmsDash.checkSalaryStructures'), done: data.stats.totalEmployees > 0, href: '/hrms/compensation' },
            ];
            const doneCount = checks.filter(c => c.done).length;
            return (
              <div className="bg-white rounded-2xl p-4 sm:p-6 border border-stone-200 ring-1 ring-inset ring-stone-100 shadow-sm hover:shadow-[0_10px_24px_rgba(0,0,0,0.07)] hover:ring-brand-200/60 transition-all duration-300">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                  <h3 className="text-base sm:text-lg font-semibold text-stone-900 flex items-center gap-2">
                    <span className="w-8 h-8 rounded-lg bg-gradient-to-br from-teal-500 to-emerald-600 text-white flex items-center justify-center shadow-sm"><CheckCircle2 className="w-4 h-4" /></span>
                    {t('hrmsDash.payrollCompliance')}
                  </h3>
                  <span className={`px-2.5 py-1 rounded-full text-xs font-bold border ${doneCount === checks.length ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-amber-50 text-amber-700 border-amber-200'}`}>
                    {tv('hrmsDash.completeCount', { done: doneCount, total: checks.length })}
                  </span>
                </div>
                <div className="space-y-2">
                  {checks.map(c => (
                    <Link key={c.label} href={c.href} className="flex items-center gap-3 p-3 rounded-xl bg-stone-50 border border-stone-100 hover:bg-stone-100 hover:border-stone-200 transition-colors">
                      <div className={`w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 ${c.done ? 'bg-emerald-100 border border-emerald-300' : 'bg-amber-100 border border-amber-300'}`}>
                        {c.done
                          ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                          : <AlertCircle className="w-3.5 h-3.5 text-amber-600" />
                        }
                      </div>
                      <span className="text-sm text-stone-700 flex-1">{c.label}</span>
                      <ChevronRight className="w-4 h-4 text-stone-400 flex-shrink-0" />
                    </Link>
                  ))}
                </div>
              </div>
            );
          })()}

          {/* ── MANAGER: Team status ────────────────────────────────────────── */}
          {userRole === 'MANAGER' && (() => {
            const ts = data.teamSummary as TeamSummary | undefined;
            if (!ts) return null;
            return (
              <div className="bg-white rounded-2xl p-4 sm:p-6 border border-stone-200 ring-1 ring-inset ring-stone-100 shadow-sm hover:shadow-[0_10px_24px_rgba(0,0,0,0.07)] hover:ring-brand-200/60 transition-all duration-300">
                <h3 className="text-base sm:text-lg font-semibold text-stone-900 flex items-center gap-2 mb-5">
                  <span className="w-8 h-8 rounded-lg bg-gradient-to-br from-violet-500 to-fuchsia-600 text-white flex items-center justify-center shadow-sm"><BarChart3 className="w-4 h-4" /></span>
                  {t('hrmsDash.teamOverview')}
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {[
                    { label: t('hrmsDash.onLeaveToday'), value: ts.onLeaveToday, icon: <UserMinus className="w-4 h-4 text-amber-600" />, bg: 'bg-amber-50 border-amber-200' },
                    { label: t('hrmsDash.avgRating'), value: ts.avgPerformanceRating > 0 ? `${ts.avgPerformanceRating}/5` : '—', icon: <Star className="w-4 h-4 text-violet-600" />, bg: 'bg-violet-50 border-violet-200' },
                    { label: t('hrmsDash.openGoals'), value: ts.pendingGoals, icon: <Target className="w-4 h-4 text-brand-600" />, bg: 'bg-brand-50 border-brand-200' },
                  ].map(m => (
                    <div key={m.label} className={`rounded-xl border p-4 flex flex-col items-center gap-2 ${m.bg}`}>
                      <div className="w-9 h-9 rounded-lg bg-white/80 border border-white flex items-center justify-center shadow-sm">{m.icon}</div>
                      <p className="text-2xl font-extrabold text-stone-900">{m.value}</p>
                      <p className="text-xs text-stone-600 font-medium text-center">{m.label}</p>
                    </div>
                  ))}
                </div>
                {ts.membersTotal > 0 && (
                  <div className="mt-4 p-3.5 rounded-xl bg-stone-50 border border-stone-200">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-semibold text-stone-700">{t('hrmsDash.teamCapacityToday')}</span>
                      <span className="text-xs text-stone-500">{tv('hrmsDash.availableOfTotal', { available: ts.membersTotal - ts.onLeaveToday, total: ts.membersTotal })}</span>
                    </div>
                    <div className="h-2.5 rounded-full bg-stone-200 overflow-hidden">
                      <div className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-500 transition-all" style={{ width: `${Math.round(((ts.membersTotal - ts.onLeaveToday) / Math.max(ts.membersTotal, 1)) * 100)}%` }} />
                    </div>
                    <div className="flex items-center gap-4 mt-2 text-[11px] text-stone-500">
                      <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-emerald-500 inline-block" />{tv('hrmsDash.availableCount', { count: ts.membersTotal - ts.onLeaveToday })}</span>
                      <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-stone-300 inline-block" />{tv('hrmsDash.onLeaveCount', { count: ts.onLeaveToday })}</span>
                    </div>
                  </div>
                )}
                <Link href="/hrms/team-dashboard" className="mt-4 inline-flex items-center gap-1 text-sm text-brand-600 font-medium hover:underline">{t('hrmsDash.viewTeamDashboard')} <ChevronRight className="w-4 h-4" /></Link>
              </div>
            );
          })()}

          {/* ── EMPLOYEE: Leave balance ─────────────────────────────────────── */}
          {userRole === 'EMPLOYEE' && (() => {
            const lbs = data.leaveBalanceSummary as LeaveBalanceItem[] | undefined;
            const slip = data.lastPayslip as LastPayslip | null | undefined;
            const tasksLeft = data.onboardingTasksLeft;
            const months = MONTH_KEYS.map((k) => t(k));
            return (
              <div className="bg-white rounded-2xl p-4 sm:p-6 border border-stone-200 ring-1 ring-inset ring-stone-100 shadow-sm hover:shadow-[0_10px_24px_rgba(0,0,0,0.07)] hover:ring-brand-200/60 transition-all duration-300">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
                  <h3 className="text-base sm:text-lg font-semibold text-stone-900 flex items-center gap-2">
                    <span className="w-8 h-8 rounded-lg bg-gradient-to-br from-amber-500 to-orange-500 text-white flex items-center justify-center shadow-sm"><PieChart className="w-4 h-4" /></span>
                    {t('hrmsDash.myLeaveBalance')}
                  </h3>
                  <Link href="/hrms/leave/my" className="text-brand-600 text-sm font-medium hover:underline inline-flex items-center gap-1">{t('hrmsDash.viewLeaves')} <ChevronRight className="w-4 h-4" /></Link>
                </div>
                {lbs && lbs.length > 0 ? (
                  <div className="space-y-3">
                    {lbs.map((b) => {
                      const pct = b.total > 0 ? Math.round((b.used / b.total) * 100) : 0;
                      const barColor = pct > 80 ? 'bg-rose-500' : pct > 50 ? 'bg-amber-500' : 'bg-emerald-500';
                      return (
                        <div key={b.typeCode}>
                          <div className="flex items-center justify-between text-sm mb-1">
                            <span className="font-medium text-stone-700">{b.typeName}</span>
                            <span className="text-stone-500">{tv('hrmsDash.daysRemaining', { available: b.available, total: b.total })}</span>
                          </div>
                          <div className="h-2 rounded-full bg-stone-100 overflow-hidden">
                            <div className={`h-full rounded-full ${barColor}`} style={{ width: `${Math.min(100, pct)}%` }} />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <DashboardEmpty icon={<CalendarDays className="w-5 h-5" />} title={t('hrmsDash.noLeaveBalances')} description={t('hrmsDash.noLeaveBalancesDesc')} compact />
                )}
                {/* Last payslip mini card */}
                {slip && (
                  <div className="mt-4 flex items-center justify-between rounded-xl bg-emerald-50 border border-emerald-200 p-3.5">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-lg bg-emerald-100 border border-emerald-200 flex items-center justify-center"><Wallet className="w-4 h-4 text-emerald-700" /></div>
                      <div>
                        <p className="text-xs text-stone-500 font-medium">{tv('hrmsDash.lastPayslip', { month: months[slip.month - 1], year: slip.year })}</p>
                        <p className="text-base font-extrabold text-emerald-800">{fmtCurr(slip.netPay)} <span className="text-xs font-normal text-stone-500">{t('hrmsDash.netPayLabel')}</span></p>
                      </div>
                    </div>
                    <Link href="/hrms/payslips" className="text-xs font-semibold text-brand-600 hover:underline">{t('hrmsDash.download')}</Link>
                  </div>
                )}
                {/* Onboarding tasks */}
                {typeof tasksLeft === 'number' && tasksLeft > 0 && (
                  <div className="mt-3 flex items-center gap-3 rounded-xl bg-amber-50 border border-amber-200 p-3.5">
                    <div className="w-9 h-9 rounded-lg bg-amber-100 border border-amber-200 flex items-center justify-center"><ListTodo className="w-4 h-4 text-amber-700" /></div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-amber-800">{tasksLeft > 1 ? tv('hrmsDash.onboardingTasksLeftPlural', { count: tasksLeft }) : tv('hrmsDash.onboardingTasksLeft', { count: tasksLeft })}</p>
                      <p className="text-xs text-amber-700">{t('hrmsDash.completeOnboarding')}</p>
                    </div>
                    <Link href="/hrms/onboarding" className="text-xs font-semibold text-brand-600 hover:underline flex-shrink-0">{t('hrmsDash.view')}</Link>
                  </div>
                )}
                {(() => {
                  const trainingEvts = data.events.filter(e => e.type === 'training').slice(0, 2);
                  if (trainingEvts.length === 0) return null;
                  return (
                    <div className="mt-3">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-stone-500 mb-2">{t('hrmsDash.upcomingTraining')}</p>
                      <div className="space-y-2">
                        {trainingEvts.map(ev => (
                          <div key={ev.id} className="flex items-center gap-3 rounded-xl bg-purple-50 border border-purple-200 p-3">
                            <div className="w-9 h-9 rounded-lg bg-purple-100 border border-purple-200 flex items-center justify-center flex-shrink-0">
                              <Award className="w-4 h-4 text-purple-700" />
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="text-sm font-semibold text-stone-900 truncate">{ev.title}</p>
                              <p className="text-xs text-stone-500">{ev.month} {ev.date} · {ev.time}</p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })()}
              </div>
            );
          })()}

          {/* ── RECRUITER: Hiring pipeline ───────────────────────────────── */}
          {userRole === 'RECRUITER' && (() => {
            const rs = data.recruitmentSummary as RecruitmentSummary | undefined;
            const pipelineStages = [
              { label: t('hrmsDash.openPositions'), value: rs?.openPositions ?? 0, color: 'bg-violet-500', bg: 'bg-violet-50 border-violet-200', icon: <Briefcase className="w-4 h-4 text-violet-600" /> },
              { label: t('hrmsDash.activeCandidates'), value: rs?.activeApplicants ?? 0, color: 'bg-brand-500', bg: 'bg-brand-50 border-brand-200', icon: <UserCheck className="w-4 h-4 text-brand-600" /> },
              { label: t('hrmsDash.interviewsThisWeek'), value: rs?.interviewsThisWeek ?? 0, color: 'bg-emerald-500', bg: 'bg-emerald-50 border-emerald-200', icon: <CalendarDays className="w-4 h-4 text-emerald-600" /> },
            ];
            const maxVal = Math.max(...pipelineStages.map(s => s.value), 1);
            return (
              <div className="bg-white rounded-2xl p-4 sm:p-6 border border-stone-200 ring-1 ring-inset ring-stone-100 shadow-sm hover:shadow-[0_10px_24px_rgba(0,0,0,0.07)] hover:ring-brand-200/60 transition-all duration-300">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
                  <h3 className="text-base sm:text-lg font-semibold text-stone-900 flex items-center gap-2">
                    <span className="w-8 h-8 rounded-lg bg-gradient-to-br from-sky-500 to-cyan-600 text-white flex items-center justify-center shadow-sm"><Briefcase className="w-4 h-4" /></span>
                    {t('hrmsDash.hiringPipeline')}
                  </h3>
                  <Link href="/hrms/recruitment" className="text-brand-600 text-sm font-medium hover:underline inline-flex items-center gap-1">{t('hrmsDash.viewAll')} <ChevronRight className="w-4 h-4" /></Link>
                </div>
                <div className="grid grid-cols-3 gap-3 mb-5">
                  {pipelineStages.map(s => (
                    <div key={s.label} className={`rounded-xl border p-3 sm:p-4 flex flex-col items-center gap-2 text-center ${s.bg}`}>
                      <div className="w-9 h-9 rounded-lg bg-white/80 border border-white flex items-center justify-center shadow-sm">{s.icon}</div>
                      <p className="text-2xl font-extrabold text-stone-900">{s.value}</p>
                      <p className="text-[11px] font-medium text-stone-600 leading-tight">{s.label}</p>
                    </div>
                  ))}
                </div>
                <div className="space-y-2.5 mb-4">
                  {pipelineStages.map(s => (
                    <div key={s.label} className="flex items-center gap-3">
                      <span className="text-xs text-stone-500 w-32 sm:w-36 flex-shrink-0 truncate">{s.label}</span>
                      <div className="flex-1 h-2.5 rounded-full bg-stone-100 overflow-hidden">
                        <div className={`h-full rounded-full ${s.color} transition-all duration-500`} style={{ width: `${Math.round((s.value / maxVal) * 100)}%` }} />
                      </div>
                      <span className="text-sm font-bold text-stone-900 w-6 text-right flex-shrink-0">{s.value}</span>
                    </div>
                  ))}
                </div>
                <div className="flex flex-wrap gap-2">
                  {[
                    { label: t('hrmsDash.requisitions'), href: '/hrms/recruitment/requisitions' },
                    { label: t('hrmsDash.candidates'), href: '/hrms/recruitment/candidates' },
                    { label: t('hrmsDash.interviews'), href: '/hrms/recruitment/interviews' },
                  ].map(l => (
                    <Link key={l.href} href={l.href} className="px-3 py-1.5 rounded-lg bg-stone-50 border border-stone-200 text-xs font-medium text-stone-700 hover:bg-stone-100 transition-colors">
                      {l.label}
                    </Link>
                  ))}
                </div>
              </div>
            );
          })()}

          {/* ── HR / SUPER_ADMIN: Recruitment snapshot (below dept dist) ──── */}
          {['SUPER_ADMIN', 'HR_ADMIN', 'HR_MANAGER'].includes(userRole) && (() => {
            const rs = data.recruitmentSummary as RecruitmentSummary | undefined;
            if (!rs) return null;
            return (
              <div className="bg-white rounded-2xl p-4 sm:p-6 border border-stone-200 ring-1 ring-inset ring-stone-100 shadow-sm hover:shadow-[0_10px_24px_rgba(0,0,0,0.07)] hover:ring-brand-200/60 transition-all duration-300">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
                  <h3 className="text-base sm:text-lg font-semibold text-stone-900 flex items-center gap-2">
                    <span className="w-8 h-8 rounded-lg bg-gradient-to-br from-violet-500 to-fuchsia-600 text-white flex items-center justify-center shadow-sm"><Briefcase className="w-4 h-4" /></span>
                    {t('hrmsDash.recruitmentSnapshot')}
                  </h3>
                  <Link href="/hrms/settings/jobs" className="text-brand-600 text-sm font-medium hover:underline inline-flex items-center gap-1">{t('hrmsDash.viewJobs')} <ChevronRight className="w-4 h-4" /></Link>
                </div>
                <div className="grid grid-cols-3 gap-3">
                  {[
                    { label: t('hrmsDash.openPositions'), value: rs.openPositions, icon: <Briefcase className="w-4 h-4 text-violet-600" />, bg: 'bg-violet-50 border-violet-200' },
                    { label: t('hrmsDash.activeApplicantsLabel'), value: rs.activeApplicants, icon: <UserCheck className="w-4 h-4 text-brand-600" />, bg: 'bg-brand-50 border-brand-200' },
                    { label: t('hrmsDash.interviewsThisWeek'), value: rs.interviewsThisWeek, icon: <CalendarDays className="w-4 h-4 text-emerald-600" />, bg: 'bg-emerald-50 border-emerald-200' },
                  ].map(m => (
                    <div key={m.label} className={`rounded-xl border p-4 flex flex-col items-center gap-2 ${m.bg}`}>
                      <div className="w-9 h-9 rounded-lg bg-white/80 border border-white flex items-center justify-center shadow-sm">{m.icon}</div>
                      <p className="text-2xl font-extrabold text-stone-900">{m.value}</p>
                      <p className="text-xs text-stone-600 font-medium text-center">{m.label}</p>
                    </div>
                  ))}
                </div>
              </div>
            );
          })()}

          {/* ── Dept Distribution (HR/SUPER_ADMIN only) ───────────────────── */}
          {['SUPER_ADMIN', 'HR_ADMIN', 'HR_MANAGER'].includes(userRole) && (
          <div className="bg-white rounded-2xl p-4 sm:p-6 border border-stone-200 ring-1 ring-inset ring-stone-100 shadow-sm hover:shadow-[0_10px_24px_rgba(0,0,0,0.07)] hover:ring-brand-200/60 transition-all duration-300 min-w-0 overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4 sm:mb-6">
              <h3 className="text-base sm:text-lg font-semibold text-stone-900 flex items-center gap-2">
                <span className="w-8 h-8 rounded-lg bg-gradient-to-br from-indigo-500 to-brand-600 text-white flex items-center justify-center shadow-sm">
                  <Users className="w-4 h-4" />
                </span>
                {t('hrmsDash.departmentDistribution')}
              </h3>
              {(hasHrmsPermission(userRole, 'VIEW_HR_ANALYTICS') || hasHrmsPermission(userRole, 'VIEW_ANALYTICS')) && (
                <Link href="/hrms/analytics" className="text-brand-600 text-sm font-medium hover:underline inline-flex items-center gap-1">
                  {t('hrmsDash.viewAnalytics')} <ChevronRight className="w-4 h-4" />
                </Link>
              )}
            </div>
            {data.departments.length > 0 ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-6 gap-3">
                {data.departments.map((dept) => {
                  const deptStyle = getDepartmentStyle(dept.name);
                  return (
                    <div
                      key={dept.name}
                      title={dept.name}
                      className={`p-4 rounded-xl border min-w-0 transition-all duration-300 hover:scale-[1.02] hover:shadow-md ${deptStyle.bg} ${deptStyle.border} ${deptStyle.hoverBg}`}
                    >
                      <div className={`w-10 h-10 rounded-lg ${deptStyle.iconBg} ${deptStyle.iconColor} flex items-center justify-center mb-3`}>
                        {deptStyle.icon}
                      </div>
                      <div className="text-2xl sm:text-3xl font-bold text-stone-900 leading-none">{dept.count}</div>
                      <div className={`mt-1.5 text-xs sm:text-sm font-medium leading-tight line-clamp-2 break-words ${deptStyle.text}`}>{dept.name}</div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <DashboardEmpty icon={<Users className="w-5 h-5" />} title={t('hrmsDash.noDepartments')} description={t('hrmsDash.noDepartmentsDesc')} actionHref="/hrms/departments" actionLabel={t('hrmsDash.addDepartment')} />
            )}
          </div>
          )}

          <div className="bg-white rounded-2xl p-4 sm:p-6 border border-stone-200 ring-1 ring-inset ring-stone-100 shadow-sm hover:shadow-[0_10px_24px_rgba(0,0,0,0.07)] hover:ring-brand-200/60 transition-all duration-300">
            <h3 className="text-base sm:text-lg font-semibold text-stone-900 mb-4 flex items-center gap-2">
              <span className="w-8 h-8 rounded-lg bg-gradient-to-br from-brand-500 to-teal-500 text-white flex items-center justify-center shadow-sm">
                <CalendarDays className="w-4 h-4" />
              </span>
              {t('hrmsDash.upcomingEvents')}
            </h3>
            {data.events.length > 0 ? (
              <div className="space-y-3">
                {data.events.map((event) => (
                  <div key={event.id} className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4 p-3 rounded-xl hover:bg-stone-50 transition-colors border border-transparent hover:border-stone-200">
                    <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-brand-100 to-brand-50 flex flex-col items-center justify-center border border-brand-200/80 flex-shrink-0 shadow-sm">
                      <span className="text-[10px] sm:text-xs font-bold text-brand-600 uppercase tracking-wide">{event.month}</span>
                      <span className="text-lg sm:text-xl font-extrabold text-brand-700 leading-none mt-0.5">{event.date}</span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <h4 className="font-medium text-stone-900 break-words">{(() => { const k = `hrmsDash.event.${event.type}`; const v = t(k); return v === k ? event.title : v; })()}</h4>
                      <p className="text-sm text-stone-500">{event.time}</p>
                    </div>
                    <span className={`px-2 py-1 rounded-full text-xs font-medium self-start sm:self-auto ${colorByType[event.type] ?? 'bg-stone-100 text-stone-700'}`}>
                      {(() => { const k = `hrmsDash.eventType.${event.type}`; const v = t(k); return v === k ? event.type : v; })()}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <DashboardEmpty icon={<CalendarDays className="w-5 h-5" />} title={t('hrmsDash.noUpcomingEvents')} description={t('hrmsDash.noUpcomingEventsDesc')} />
            )}
          </div>
        </div>

        <div className="space-y-4 sm:space-y-6 min-w-0">
          <div className="bg-white rounded-2xl p-4 sm:p-6 border border-stone-200 ring-1 ring-inset ring-stone-100 shadow-sm hover:shadow-[0_10px_24px_rgba(0,0,0,0.07)] hover:ring-brand-200/60 transition-all duration-300">
            <h3 className="text-base sm:text-lg font-semibold text-stone-900 mb-4 flex items-center gap-2">
              <span className="w-8 h-8 rounded-lg bg-gradient-to-br from-amber-500 to-orange-500 text-white flex items-center justify-center shadow-sm">
                <Sparkles className="w-4 h-4" />
              </span>
              {t('hrmsDash.quickActions')}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-1 gap-3">
              {(() => {
                const renderEmpty = (
                  <DashboardEmpty
                    icon={<Sparkles className="w-5 h-5" />}
                    title={t('hrmsDash.noQuickActions')}
                    description={t('hrmsDash.noQuickActionsDesc')}
                    compact
                  />
                );
                // Build a per-role quick-action matrix gated by permissions so
                // each persona sees only actions they can actually perform.
                const actions: React.ReactNode[] = [];
                if (hasHrmsPermission(userRole, 'CREATE_EMPLOYEE')) {
                  actions.push(
                    <QuickActionButton key="add-emp" href="/hrms/employees/new" icon={<UserPlus className="w-5 h-5" />} label={t('hrmsDash.addEmployee')} color="brand" />
                  );
                }
                if (hasHrmsPermission(userRole, 'APPROVE_LEAVE')) {
                  actions.push(
                    <QuickActionButton key="approve-leave" href="/hrms/leave" icon={<CalendarDays className="w-5 h-5" />} label={t('hrmsDash.approveLeave')} color="amber" />
                  );
                }
                if (hasHrmsPermission(userRole, 'PROCESS_PAYROLL')) {
                  actions.push(
                    <QuickActionButton key="process-payroll" href="/hrms/payroll/process" icon={<Wallet className="w-5 h-5" />} label={t('hrmsDash.processPayroll')} color="emerald" />
                  );
                }
                if (hasHrmsPermission(userRole, 'APPROVE_TIMESHEET')) {
                  actions.push(
                    <QuickActionButton key="approve-ts" href="/hrms/timesheets" icon={<FileText className="w-5 h-5" />} label={t('hrmsDash.approveTimesheet')} color="purple" />
                  );
                }
                if (hasHrmsPermission(userRole, 'APPLY_LEAVE')) {
                  actions.push(
                    <QuickActionButton key="apply-leave" href="/hrms/leave/my" icon={<CalendarDays className="w-5 h-5" />} label={t('hrmsDash.applyLeave')} color="amber" />
                  );
                }
                if (hasHrmsPermission(userRole, 'SUBMIT_TIMESHEET')) {
                  actions.push(
                    <QuickActionButton key="submit-ts" href="/hrms/timesheets/my" icon={<FileText className="w-5 h-5" />} label={t('hrmsDash.submitTimesheet')} color="brand" />
                  );
                }
                if (hasHrmsPermission(userRole, 'VIEW_OWN_PAYSLIPS')) {
                  actions.push(
                    <QuickActionButton key="my-payslips" href="/hrms/payslips" icon={<Wallet className="w-5 h-5" />} label={t('hrmsDash.viewPayslips')} color="emerald" />
                  );
                }
                const sliced = actions.slice(0, 4);
                if (sliced.length === 0) return renderEmpty;
                return sliced;
              })()}
            </div>
          </div>

          <div className="bg-white rounded-2xl p-4 sm:p-6 border border-stone-200 ring-1 ring-inset ring-stone-100 shadow-sm hover:shadow-[0_10px_24px_rgba(0,0,0,0.07)] hover:ring-brand-200/60 transition-all duration-300">
            <h3 className="text-base sm:text-lg font-semibold text-stone-900 mb-4 flex items-center gap-2">
              <span className="w-8 h-8 rounded-lg bg-gradient-to-br from-emerald-500 to-teal-600 text-white flex items-center justify-center shadow-sm">
                <Award className="w-4 h-4" />
              </span>
              {t('hrmsDash.recentActivity')}
            </h3>
            {data.activities.length > 0 ? (
              <div className="space-y-3">
                {data.activities.map((activity) => {
                  const activityStyle = getActivityStyle(activity.type, activity.status);
                  return (
                    <div key={activity.id} className="flex gap-3 rounded-xl p-3 -mx-2 hover:bg-stone-50 transition-all duration-200 border border-transparent hover:border-stone-100">
                      <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${activityStyle.bg} ${activityStyle.border} shadow-sm`}>
                        {activityStyle.icon}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-sm font-semibold text-stone-900">{getActivityText(activity.titleKey.replace('activity.', '').replace('.title', ''), 'title', activity.params)}</p>
                          <span className="text-[10px] text-stone-400 whitespace-nowrap">{activity.time}</span>
                        </div>
                        <p className="text-xs text-stone-500 break-words mt-0.5">{getActivityText(activity.descriptionKey.replace('activity.', '').replace('.description', ''), 'description', activity.params)}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <DashboardEmpty icon={<Inbox className="w-5 h-5" />} title={t('hrmsDash.allQuiet')} description={t('hrmsDash.allQuietDesc')} compact />
            )}
          </div>

          <div className="bg-gradient-to-br from-amber-50 to-orange-50 rounded-2xl p-4 sm:p-6 border border-amber-200/80 ring-1 ring-inset ring-amber-100 shadow-sm hover:shadow-[0_10px_24px_rgba(245,158,11,0.18)] hover:ring-amber-300 transition-all duration-300">
            <div className="flex items-center gap-2.5 mb-5">
              <span className="w-8 h-8 rounded-lg bg-white border border-amber-200 flex items-center justify-center shadow-sm">
                <AlertCircle className="w-4 h-4 text-amber-600" />
              </span>
              <h3 className="text-base sm:text-lg font-semibold text-stone-900">{t('hrmsDash.pendingTasks')}</h3>
            </div>
            {data.quickTasks.length > 0 ? (
              <div className="space-y-3">
                {data.quickTasks.map((task) => {
                  const ctaLabel = task.ctaLabel === 'Start' ? t('hrmsDash.start') : t('hrmsDash.review');
                  return (
                    <div key={task.id} className="flex items-center gap-3 p-3.5 bg-white rounded-xl border border-amber-200/70 hover:shadow-sm transition-shadow">
                      <div className="w-2.5 h-2.5 rounded-full bg-gradient-to-br from-amber-400 to-orange-500 flex-shrink-0 shadow-sm" />
                      <span className="flex-1 text-sm text-stone-700 break-words leading-snug">{getTaskText(task.titleKey, task.params)}</span>
                      <Link href={task.href} className="text-xs sm:text-sm font-semibold text-brand-600 hover:text-brand-800 whitespace-nowrap transition-colors bg-brand-50 hover:bg-brand-100 px-2.5 py-1 rounded-lg">
                        {ctaLabel}
                      </Link>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="flex items-center gap-3 p-3.5 bg-white rounded-xl border border-emerald-200/70">
                <div className="w-9 h-9 rounded-lg bg-emerald-50 border border-emerald-200 flex items-center justify-center flex-shrink-0">
                  <Award className="w-4 h-4 text-emerald-600" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-stone-900">{t('hrmsDash.allCaughtUp')}</p>
                  <p className="text-xs text-stone-500">{t('hrmsDash.allCaughtUpDesc')}</p>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
    </>
  );
}

function DashboardEmpty({
  icon, title, description, actionHref, actionLabel, compact,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  actionHref?: string;
  actionLabel?: string;
  compact?: boolean;
}) {
  return (
    <div className={`flex flex-col items-center justify-center text-center rounded-xl border border-dashed border-stone-200 bg-stone-50/40 ${compact ? 'py-6 px-4' : 'py-10 px-6'}`}>
      <div className="w-11 h-11 rounded-xl bg-white border border-stone-200 text-stone-500 flex items-center justify-center mb-3 shadow-sm">
        {icon}
      </div>
      <p className="text-sm font-semibold text-stone-800">{title}</p>
      <p className="text-xs text-stone-500 mt-1 max-w-xs">{description}</p>
      {actionHref && actionLabel && (
        <Link href={actionHref} className="mt-3 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-stone-900 text-white text-xs font-semibold hover:bg-stone-700 transition-colors">
          {actionLabel} <ChevronRight className="w-3.5 h-3.5" />
        </Link>
      )}
    </div>
  );
}

function StatCard({
  title, value, change, trend, icon, color, href
}: {
  title: string;
  value: string | number;
  change: string;
  trend: 'up' | 'down' | 'neutral';
  icon: React.ReactNode;
  color: 'brand' | 'emerald' | 'amber' | 'purple';
  href: string;
}) {
  const colorClasses = {
    brand: 'from-brand-500 to-brand-600',
    emerald: 'from-emerald-500 to-emerald-600',
    amber: 'from-amber-500 to-amber-600',
    purple: 'from-purple-500 to-purple-600',
  };

  return (
    <Link href={href} className="group block min-w-0">
      <motion.div whileHover={{ y: -2 }} transition={{ duration: 0.2 }} className="relative overflow-hidden bg-white rounded-2xl p-4 sm:p-5 border border-stone-200/80 ring-1 ring-inset ring-stone-100 shadow-sm hover:shadow-md hover:border-stone-300 hover:ring-brand-200/60 transition-all h-full">
        <div className={`pointer-events-none absolute -top-8 -right-8 w-28 h-28 rounded-full blur-2xl opacity-30 bg-gradient-to-br ${colorClasses[color]} group-hover:opacity-50 transition-opacity`} />
        <div className="relative">
          <div className="flex items-start justify-between gap-2">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-stone-500 break-words">{title}</p>
            <div className={`w-9 h-9 rounded-xl bg-gradient-to-br ${colorClasses[color]} flex items-center justify-center shadow-sm flex-shrink-0`}>{icon}</div>
          </div>
          <div className="flex items-baseline gap-2 mt-2">
            <h3 className="text-2xl sm:text-[26px] font-extrabold text-stone-900 leading-none break-all">{value}</h3>
            {trend !== 'neutral' && (
              <span className={`inline-flex items-center gap-0.5 text-xs font-bold ${trend === 'up' ? 'text-emerald-600' : 'text-rose-600'}`}>
                {trend === 'up' ? <ArrowUpRight className="w-3 h-3" /> : <ArrowDownRight className="w-3 h-3" />}
              </span>
            )}
          </div>
          <p className="text-xs text-stone-500 mt-1.5 break-words">{change}</p>
        </div>
      </motion.div>
    </Link>
  );
}

function getDepartmentStyle(deptName: string) {
  const styles: Record<string, {
    icon: React.ReactNode;
    bg: string;
    border: string;
    hoverBg: string;
    iconBg: string;
    iconColor: string;
    text: string;
  }> = {
    'Engineering': {
      icon: <Code className="w-5 h-5" />,
      bg: 'bg-gradient-to-br from-brand-50/80 to-teal-50/80',
      border: 'border-brand-200/60',
      hoverBg: 'hover:bg-brand-100/50',
      iconBg: 'bg-gradient-to-br from-brand-500 to-teal-600',
      iconColor: 'text-white',
      text: 'text-brand-700',
    },
    'Product': {
      icon: <Lightbulb className="w-5 h-5" />,
      bg: 'bg-gradient-to-br from-violet-50/80 to-fuchsia-50/80',
      border: 'border-violet-200/60',
      hoverBg: 'hover:bg-violet-100/50',
      iconBg: 'bg-gradient-to-br from-violet-500 to-fuchsia-600',
      iconColor: 'text-white',
      text: 'text-violet-700',
    },
    'Design': {
      icon: <Palette className="w-5 h-5" />,
      bg: 'bg-gradient-to-br from-pink-50/80 to-rose-50/80',
      border: 'border-pink-200/60',
      hoverBg: 'hover:bg-pink-100/50',
      iconBg: 'bg-gradient-to-br from-pink-500 to-rose-600',
      iconColor: 'text-white',
      text: 'text-pink-700',
    },
    'Sales': {
      icon: <TrendingUp className="w-5 h-5" />,
      bg: 'bg-gradient-to-br from-amber-50/80 to-orange-50/80',
      border: 'border-amber-200/60',
      hoverBg: 'hover:bg-amber-100/50',
      iconBg: 'bg-gradient-to-br from-amber-500 to-orange-600',
      iconColor: 'text-white',
      text: 'text-amber-700',
    },
    'Marketing': {
      icon: <Megaphone className="w-5 h-5" />,
      bg: 'bg-gradient-to-br from-emerald-50/80 to-green-50/80',
      border: 'border-emerald-200/60',
      hoverBg: 'hover:bg-emerald-100/50',
      iconBg: 'bg-gradient-to-br from-emerald-500 to-green-600',
      iconColor: 'text-white',
      text: 'text-emerald-700',
    },
    'Customer Success': {
      icon: <Headphones className="w-5 h-5" />,
      bg: 'bg-gradient-to-br from-sky-50/80 to-indigo-50/80',
      border: 'border-sky-200/60',
      hoverBg: 'hover:bg-sky-100/50',
      iconBg: 'bg-gradient-to-br from-sky-500 to-indigo-600',
      iconColor: 'text-white',
      text: 'text-sky-700',
    },
    'People & HR': {
      icon: <HeartHandshake className="w-5 h-5" />,
      bg: 'bg-gradient-to-br from-stone-50/80 to-stone-100/80',
      border: 'border-stone-200/60',
      hoverBg: 'hover:bg-stone-100/50',
      iconBg: 'bg-gradient-to-br from-stone-500 to-stone-700',
      iconColor: 'text-white',
      text: 'text-stone-700',
    },
    'Finance': {
      icon: <Landmark className="w-5 h-5" />,
      bg: 'bg-gradient-to-br from-indigo-50/80 to-purple-50/80',
      border: 'border-indigo-200/60',
      hoverBg: 'hover:bg-indigo-100/50',
      iconBg: 'bg-gradient-to-br from-indigo-500 to-purple-600',
      iconColor: 'text-white',
      text: 'text-indigo-700',
    },
  };

  return styles[deptName] || {
    icon: <Users className="w-5 h-5" />,
    bg: 'bg-stone-50',
    border: 'border-stone-200',
    hoverBg: 'hover:bg-stone-100',
    iconBg: 'bg-stone-500',
    iconColor: 'text-white',
    text: 'text-stone-700',
  };
}

function getActivityStyle(type: string, status: string) {
  const styles: Record<string, { icon: React.ReactNode; bg: string; border: string }> = {
    hire: {
      icon: <UserCheck className="w-5 h-5 text-emerald-600" />,
      bg: 'bg-gradient-to-br from-emerald-50 to-teal-50',
      border: 'border-emerald-200/60',
    },
    leave: {
      icon: <CalendarDays className="w-5 h-5 text-amber-600" />,
      bg: 'bg-gradient-to-br from-amber-50 to-orange-50',
      border: 'border-amber-200/60',
    },
    review: {
      icon: <Award className="w-5 h-5 text-purple-600" />,
      bg: 'bg-gradient-to-br from-purple-50 to-fuchsia-50',
      border: 'border-purple-200/60',
    },
    attendance: {
      icon: <Clock className="w-5 h-5 text-sky-600" />,
      bg: 'bg-gradient-to-br from-sky-50 to-blue-50',
      border: 'border-sky-200/60',
    },
    task: {
      icon: <FileText className="w-5 h-5 text-stone-600" />,
      bg: 'bg-gradient-to-br from-stone-50 to-stone-100',
      border: 'border-stone-200/60',
    },
  };

  // Override based on status for additional emphasis
  if (status === 'success') {
    return styles.hire;
  }
  if (status === 'warning') {
    return styles.review;
  }
  if (status === 'pending') {
    return styles.leave;
  }

  return styles[type] || styles.task;
}

function QuickActionButton({
  href, icon, label, color
}: {
  href: string;
  icon: React.ReactNode;
  label: string;
  color: 'brand' | 'emerald' | 'amber' | 'purple';
}) {
  // Uniform white card + colored icon-disc. Every action has identical
  // height, padding, icon size and typography so the column reads as one
  // cohesive set regardless of accent color.
  const discClasses: Record<'brand' | 'emerald' | 'amber' | 'purple', string> = {
    brand: 'bg-gradient-to-br from-brand-500 to-teal-600 shadow-brand-500/30',
    emerald: 'bg-gradient-to-br from-emerald-500 to-green-600 shadow-emerald-500/30',
    amber: 'bg-gradient-to-br from-amber-500 to-orange-600 shadow-amber-500/30',
    purple: 'bg-gradient-to-br from-violet-500 to-fuchsia-600 shadow-violet-500/30',
  } as const;

  return (
    <Link
      href={href}
      className="group flex items-center gap-3 p-3 rounded-xl border border-stone-200 bg-white shadow-sm hover:shadow-md hover:border-stone-300 hover:-translate-y-0.5 transition-all duration-200"
    >
      <span className={`w-9 h-9 rounded-lg flex items-center justify-center text-white shadow-md flex-shrink-0 ${discClasses[color]}`}>
        {icon}
      </span>
      <span className="flex-1 min-w-0 text-sm font-semibold text-stone-900 truncate">{label}</span>
      <ChevronRight className="w-4 h-4 text-stone-400 group-hover:text-stone-700 group-hover:translate-x-0.5 transition-all flex-shrink-0" />
    </Link>
  );
}
