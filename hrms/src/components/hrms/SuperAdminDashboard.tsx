'use client';

import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import Link from 'next/link';
import {
  Crown, Users, Building2, CalendarDays, Clock, Wallet, Award,
  Settings, BarChart3, Briefcase, BookOpen, UserCog, ClipboardList,
  ChevronRight, AlertCircle, ArrowUpRight, Target, ShieldCheck,
  FileText, Layers,
} from 'lucide-react';
import { cx } from '@/components/hrms/ui';
import { api } from '@/lib/hrms-api';
import type { DashboardResponse } from '@/lib/hrms-dashboard-types';
import AttendanceWidget from '@/components/hrms/dashboards/AttendanceWidget';
import { KpiStrip, ModuleHub } from '@/components/hrms/dashboards/shared';

// ─── Types ───────────────────────────────────────────────────────────────────
interface SAExtra {
  openRequisitions: number;
  pendingTimesheets: number;
}

// ─── Module Hub config ───────────────────────────────────────────────────────
const MODULES = [
  { href: '/hrms/employees',        label: 'Employees',    icon: Users,         tone: 'from-teal-500 to-emerald-600',    tint: 'bg-teal-50/70 border-teal-200/70' },
  { href: '/hrms/leave',            label: 'Leave',        icon: CalendarDays,  tone: 'from-amber-500 to-orange-600',    tint: 'bg-amber-50/70 border-amber-200/70' },
  { href: '/hrms/payroll',          label: 'Payroll',      icon: Wallet,        tone: 'from-emerald-500 to-green-600',   tint: 'bg-emerald-50/70 border-emerald-200/70' },
  { href: '/hrms/attendance',       label: 'Attendance',   icon: Clock,         tone: 'from-sky-500 to-blue-600',        tint: 'bg-sky-50/70 border-sky-200/70' },
  { href: '/hrms/performance',      label: 'Performance',  icon: Award,         tone: 'from-rose-500 to-pink-600',       tint: 'bg-rose-50/70 border-rose-200/70' },
  { href: '/hrms/recruitment',      label: 'Recruitment',  icon: Briefcase,     tone: 'from-violet-500 to-fuchsia-600',  tint: 'bg-violet-50/70 border-violet-200/70' },
  { href: '/hrms/training',         label: 'Training',     icon: BookOpen,      tone: 'from-indigo-500 to-purple-600',   tint: 'bg-indigo-50/70 border-indigo-200/70' },
  { href: '/hrms/analytics',        label: 'Analytics',    icon: BarChart3,     tone: 'from-cyan-500 to-teal-600',       tint: 'bg-cyan-50/70 border-cyan-200/70' },
  { href: '/hrms/departments',      label: 'Departments',  icon: Building2,     tone: 'from-stone-500 to-stone-700',     tint: 'bg-stone-100/70 border-stone-300/70' },
  { href: '/hrms/settings/company', label: 'Settings',     icon: Settings,      tone: 'from-stone-700 to-stone-900',     tint: 'bg-stone-100/70 border-stone-300/70' },
];

// ─── Admin quick-action config ────────────────────────────────────────────────
const QUICK_ACTIONS = [
  { href: '/hrms/employees/new',     label: 'Add Employee',      icon: Users,         color: 'from-teal-500 to-emerald-600' },
  { href: '/hrms/settings/users',   label: 'Manage Users',       icon: UserCog,       color: 'from-violet-500 to-fuchsia-600' },
  { href: '/hrms/payroll/process',  label: 'Run Payroll',        icon: Wallet,        color: 'from-emerald-500 to-green-600' },
  { href: '/hrms/leave',            label: 'Approve Leave',      icon: CalendarDays,  color: 'from-amber-500 to-orange-600' },
  { href: '/hrms/reports',          label: 'Reports',            icon: FileText,      color: 'from-sky-500 to-blue-600' },
  { href: '/hrms/settings/company', label: 'Company Settings',   icon: Settings,      color: 'from-stone-600 to-stone-900' },
] as const;

// ─── Activity icon helper ────────────────────────────────────────────────────
function activityIcon(type: string) {
  if (type === 'hire') return <Users className="w-4 h-4" />;
  if (type === 'leave') return <CalendarDays className="w-4 h-4" />;
  if (type === 'review') return <Award className="w-4 h-4" />;
  return <Clock className="w-4 h-4" />;
}
function activityTone(status: string) {
  if (status === 'success') return 'bg-emerald-50 border-emerald-200 text-emerald-700';
  if (status === 'pending') return 'bg-amber-50 border-amber-200 text-amber-700';
  return 'bg-stone-50 border-stone-200 text-stone-500';
}
function activityLabel(a: DashboardResponse['activities'][number]) {
  if (a.params?.employee) return `${a.params.employee} joined ${a.params.department}`;
  if (a.type === 'leave') return `${a.params?.count ?? ''} leave requests pending`;
  if (a.type === 'review') return `${a.params?.count ?? ''} performance reviews due`;
  return a.titleKey;
}

// ─── Component ───────────────────────────────────────────────────────────────
export default function SuperAdminDashboard({
  data,
  userName,
}: {
  data: DashboardResponse;
  userName: string;
}) {
  const [extra, setExtra] = useState<SAExtra | null>(null);

  useEffect(() => {
    (async () => {
      const [req, ts] = await Promise.allSettled([
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        api.get<any>('/api/hrms/recruitment/requisitions'),
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        api.get<any>('/api/hrms/timesheets', { status: 'SUBMITTED', limit: 1 }),
      ]);
      setExtra({
        openRequisitions: req.status === 'fulfilled' ? (req.value?.stats?.open ?? req.value?.stats?.active ?? 0) : 0,
        pendingTimesheets: ts.status === 'fulfilled' ? (ts.value?.pagination?.total ?? ts.value?.total ?? 0) : 0,
      });
    })();
  }, []);

  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
  const firstName = userName.split(' ')[0];

  const kpis = [
    {
      label: 'Total Employees', value: data.stats.totalEmployees,
      hint: `+${data.stats.newHires} new this month`, href: '/hrms/employees',
      tone: 'from-teal-500 to-emerald-600', glow: 'bg-teal-400/20', icon: Users,
    },
    {
      label: 'Departments', value: data.departments.length,
      hint: 'Org structure units', href: '/hrms/departments',
      tone: 'from-violet-500 to-purple-600', glow: 'bg-violet-400/20', icon: Building2,
    },
    {
      label: 'Pending Leaves', value: data.stats.pendingLeaves,
      hint: 'Awaiting approval', href: '/hrms/leave',
      tone: 'from-amber-500 to-orange-600', glow: 'bg-amber-400/20', icon: CalendarDays,
    },
    {
      label: 'Pending Timesheets', value: extra?.pendingTimesheets ?? '—',
      hint: 'Submitted, awaiting review', href: '/hrms/timesheets',
      tone: 'from-sky-500 to-blue-600', glow: 'bg-sky-400/20', icon: Clock,
    },
    {
      label: 'Attendance Today', value: `${data.stats.attendanceRate}%`,
      hint: 'Present / WFH / Half-day', href: '/hrms/attendance',
      tone: 'from-emerald-500 to-green-600', glow: 'bg-emerald-400/20', icon: Target,
    },
    {
      label: 'Open Requisitions', value: extra?.openRequisitions ?? '—',
      hint: 'Active job openings', href: '/hrms/recruitment',
      tone: 'from-rose-500 to-pink-600', glow: 'bg-rose-400/20', icon: Briefcase,
    },
  ];

  return (
    <div className="w-full min-w-0 max-w-7xl mx-auto px-3 sm:px-4 lg:px-6 pb-10 space-y-6">

      {/* ── Hero Greeting ─────────────────────────────────────────────────── */}
      <motion.div
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-stone-900 via-stone-800 to-stone-900 p-5 sm:p-7 shadow-xl border border-stone-700/50"
      >
        {/* decorative halos */}
        <div className="pointer-events-none absolute -top-16 -right-16 w-64 h-64 rounded-full bg-amber-500/10 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-20 -left-10 w-72 h-72 rounded-full bg-teal-500/10 blur-3xl" />

        <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-500/20 border border-amber-500/30 text-amber-300 text-[11px] font-bold tracking-wide uppercase">
                <Crown className="w-3 h-3" /> Super Admin
              </span>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-teal-500/20 border border-teal-500/30 text-teal-300 text-[11px] font-bold tracking-wide">
                <ShieldCheck className="w-3 h-3" /> Full access
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-white">{greeting}, {firstName}!</h1>
            <p className="text-stone-400 mt-1 text-sm">Command centre — here's your organisation at a glance.</p>
          </div>
          {data.quickTasks.length > 0 && (
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: 0.15 }}
              className="flex-shrink-0"
            >
              <Link
                href="/hrms/leave"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-rose-500/20 border border-rose-500/30 text-rose-300 text-sm font-bold hover:bg-rose-500/30 transition"
              >
                <AlertCircle className="w-4 h-4" />
                {data.quickTasks.length} pending action{data.quickTasks.length !== 1 ? 's' : ''}
                <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>
            </motion.div>
          )}
        </div>
      </motion.div>

      {/* ── KPI Strip ─────────────────────────────────────────────────────── */}
      <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-3">
        {kpis.map((k, i) => {
          const Icon = k.icon;
          return (
            <motion.div key={k.label} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 + i * 0.06 }}>
              <Link href={k.href} className="group block h-full">
                <div className="relative overflow-hidden bg-white rounded-2xl p-4 border border-stone-200/80 shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 h-full">
                  <div className={cx('pointer-events-none absolute -top-8 -right-8 w-24 h-24 rounded-full blur-2xl opacity-30 group-hover:opacity-50 transition-opacity', k.glow)} />
                  <div className="relative">
                    <div className={cx('w-9 h-9 rounded-xl bg-gradient-to-br flex items-center justify-center shadow-sm mb-3', k.tone)}>
                      <Icon className="w-4 h-4 text-white" />
                    </div>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-stone-400 leading-tight mb-1">{k.label}</p>
                    <p className="text-2xl font-extrabold text-stone-900 leading-none">{k.value}</p>
                    <p className="text-[10px] text-stone-400 mt-1.5 leading-tight">{k.hint}</p>
                  </div>
                </div>
              </Link>
            </motion.div>
          );
        })}
      </div>

      {/* ── Module Hub ────────────────────────────────────────────────────── */}
      <div>
        <div className="flex items-center gap-2 mb-3">
          <Layers className="w-4 h-4 text-stone-400" />
          <h2 className="text-xs font-bold uppercase tracking-wider text-stone-400">HRMS Modules</h2>
        </div>
        <div className="grid grid-cols-2 xs:grid-cols-3 sm:grid-cols-5 xl:grid-cols-10 gap-2 sm:gap-2.5">
          {MODULES.map((m, i) => {
            const Icon = m.icon;
            return (
              <motion.div key={m.href} initial={{ opacity: 0, scale: 0.92 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.15 + i * 0.03 }}>
                <Link href={m.href} className={cx('group flex flex-col items-center gap-2 p-3 rounded-2xl border transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md', m.tint)}>
                  <span className={cx('w-10 h-10 rounded-xl bg-gradient-to-br flex items-center justify-center shadow-sm', m.tone)}>
                    <Icon className="w-5 h-5 text-white" />
                  </span>
                  <span className="text-[11px] font-semibold text-stone-700 text-center leading-tight">{m.label}</span>
                </Link>
              </motion.div>
            );
          })}
        </div>
      </div>

      {/* ── Lower split ───────────────────────────────────────────────────── */}
      <div className="grid lg:grid-cols-3 gap-4 sm:gap-5">

        {/* Left 2/3: Pending approvals + Activity */}
        <div className="lg:col-span-2 space-y-4">

          {/* Pending approvals */}
          <div className="bg-white rounded-2xl border border-stone-200 shadow-sm overflow-hidden">
            <div className="flex items-center gap-2.5 px-5 py-4 border-b border-stone-100">
              <span className="w-7 h-7 rounded-lg bg-gradient-to-br from-amber-500 to-orange-600 flex items-center justify-center shadow-sm flex-shrink-0">
                <AlertCircle className="w-3.5 h-3.5 text-white" />
              </span>
              <h3 className="text-sm font-bold text-stone-900">Pending Approvals</h3>
              {data.quickTasks.length > 0 && (
                <span className="ml-auto inline-flex items-center px-2 py-0.5 rounded-full bg-rose-100 text-rose-700 text-[11px] font-bold">
                  {data.quickTasks.length}
                </span>
              )}
            </div>
            <div className="p-4 space-y-2.5">
              {data.quickTasks.length > 0 ? (
                data.quickTasks.map((task) => (
                  <div key={task.id} className="flex items-center gap-3 p-3 rounded-xl bg-amber-50/60 border border-amber-100 hover:bg-amber-50 transition">
                    <div className="w-2 h-2 rounded-full bg-amber-500 flex-shrink-0" />
                    <span className="flex-1 text-sm text-stone-700 leading-snug">
                      {task.titleKey === 'task.leave.pending' && `${task.params?.count} leave request${task.params?.count !== 1 ? 's' : ''} pending`}
                      {task.titleKey === 'task.timesheet.pending' && `${task.params?.count} timesheet${task.params?.count !== 1 ? 's' : ''} awaiting review`}
                      {task.titleKey === 'task.review.pending' && `${task.params?.count} performance review${task.params?.count !== 1 ? 's' : ''} due`}
                    </span>
                    <Link href={task.href} className="inline-flex items-center gap-1 text-xs font-bold text-amber-700 bg-amber-100 hover:bg-amber-200 px-2.5 py-1 rounded-lg transition whitespace-nowrap">
                      Review <ArrowUpRight className="w-3 h-3" />
                    </Link>
                  </div>
                ))
              ) : (
                <div className="flex items-center gap-3 p-3 rounded-xl bg-emerald-50 border border-emerald-100">
                  <span className="w-8 h-8 rounded-lg bg-emerald-100 border border-emerald-200 flex items-center justify-center flex-shrink-0">
                    <Award className="w-4 h-4 text-emerald-600" />
                  </span>
                  <p className="text-sm font-semibold text-emerald-800">All clear — no pending approvals</p>
                </div>
              )}
            </div>
          </div>

          {/* Recent org activity */}
          <div className="bg-white rounded-2xl border border-stone-200 shadow-sm overflow-hidden">
            <div className="flex items-center gap-2.5 px-5 py-4 border-b border-stone-100">
              <span className="w-7 h-7 rounded-lg bg-gradient-to-br from-teal-500 to-emerald-600 flex items-center justify-center shadow-sm flex-shrink-0">
                <BarChart3 className="w-3.5 h-3.5 text-white" />
              </span>
              <h3 className="text-sm font-bold text-stone-900">Recent Org Activity</h3>
              <Link href="/hrms/analytics" className="ml-auto text-xs font-semibold text-teal-600 hover:text-teal-800 transition">
                View analytics →
              </Link>
            </div>
            <div className="p-4 space-y-2">
              {data.activities.length > 0 ? (
                data.activities.map((a) => (
                  <div key={a.id} className="flex items-center gap-3 p-3 rounded-xl hover:bg-stone-50 transition border border-transparent hover:border-stone-100">
                    <span className={cx('w-8 h-8 rounded-lg border flex items-center justify-center flex-shrink-0', activityTone(a.status))}>
                      {activityIcon(a.type)}
                    </span>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-stone-900 truncate">{activityLabel(a)}</p>
                      <p className="text-[11px] text-stone-400 mt-0.5">{a.time}</p>
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-sm text-stone-500 py-6 text-center">No activity in the last 24 hours.</p>
              )}
            </div>
          </div>
        </div>

        {/* Right 1/3: Quick actions + Org snapshot */}
        <div className="space-y-4">
          <KpiStrip kpis={kpis} cols={4} />
          <AttendanceWidget />
          <ModuleHub title="Admin modules" modules={MODULES} />
          {/* Admin shortcuts */}
          <div className="bg-white rounded-2xl border border-stone-200 shadow-sm overflow-hidden">
            <div className="flex items-center gap-2.5 px-5 py-4 border-b border-stone-100">
              <span className="w-7 h-7 rounded-lg bg-gradient-to-br from-stone-700 to-stone-900 flex items-center justify-center shadow-sm flex-shrink-0">
                <Crown className="w-3.5 h-3.5 text-amber-400" />
              </span>
              <h3 className="text-sm font-bold text-stone-900">Admin Shortcuts</h3>
            </div>
            <div className="p-3 space-y-1.5">
              {QUICK_ACTIONS.map((action) => {
                const Icon = action.icon;
                return (
                  <Link
                    key={action.href}
                    href={action.href}
                    className="group flex items-center gap-3 p-2.5 rounded-xl border border-stone-100 hover:border-stone-200 hover:bg-stone-50 hover:-translate-y-0.5 hover:shadow-sm transition-all duration-150"
                  >
                    <span className={cx('w-8 h-8 rounded-lg bg-gradient-to-br flex items-center justify-center text-white shadow-sm flex-shrink-0', action.color)}>
                      <Icon className="w-4 h-4" />
                    </span>
                    <span className="flex-1 text-sm font-semibold text-stone-800 truncate">{action.label}</span>
                    <ChevronRight className="w-4 h-4 text-stone-300 group-hover:text-stone-600 group-hover:translate-x-0.5 transition-all flex-shrink-0" />
                  </Link>
                );
              })}
            </div>
          </div>

          {/* Org snapshot */}
          {data.departments.length > 0 && (
            <div className="bg-white rounded-2xl border border-stone-200 shadow-sm overflow-hidden">
              <div className="flex items-center justify-between px-5 py-4 border-b border-stone-100">
                <div className="flex items-center gap-2.5">
                  <span className="w-7 h-7 rounded-lg bg-gradient-to-br from-indigo-500 to-violet-600 flex items-center justify-center shadow-sm flex-shrink-0">
                    <Building2 className="w-3.5 h-3.5 text-white" />
                  </span>
                  <h3 className="text-sm font-bold text-stone-900">Org Snapshot</h3>
                </div>
                <Link href="/hrms/departments" className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 transition">
                  View all →
                </Link>
              </div>
              <div className="p-4 space-y-3">
                {data.departments.slice(0, 7).map((d) => {
                  const maxCount = Math.max(...data.departments.map((x) => x.count), 1);
                  const pct = Math.round((d.count / maxCount) * 100);
                  return (
                    <div key={d.name}>
                      <div className="flex items-center justify-between text-xs mb-1">
                        <span className="font-semibold text-stone-700 truncate max-w-[70%]">{d.name}</span>
                        <span className="font-mono text-stone-400 tabular-nums">{d.count}</span>
                      </div>
                      <div className="h-1.5 rounded-full bg-stone-100 overflow-hidden">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${pct}%` }}
                          transition={{ duration: 0.6, ease: 'easeOut' }}
                          className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-violet-500"
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

      </div>
    </div>
  );
}
