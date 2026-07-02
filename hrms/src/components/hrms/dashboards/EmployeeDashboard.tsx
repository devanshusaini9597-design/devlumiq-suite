'use client';

/**
 * Employee dashboard — warm rose/amber theme, fully self-service.
 * Focus: My profile, my leave balance, my payslips, my tasks, holidays.
 */

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import {
  User, CalendarDays, Clock, Receipt, BookOpen, FileText, Award, Briefcase,
  ClipboardList, Sparkles, ArrowUpRight, Plane, Heart, Target,
} from 'lucide-react';
import { api, getCurrentEmployeeId } from '@/lib/hrms-api';
import { cx } from '@/components/hrms/ui';
import type { DashboardResponse } from '@/lib/hrms-dashboard-types';
import {
  greetingFor, DashboardHero, KpiStrip, ModuleHub, QuickActionsCard,
  UpcomingEventsCard, type KpiCard, type ModuleTile, type QuickAction,
} from './shared';
import AttendanceWidget from './AttendanceWidget';

const MODULES: ModuleTile[] = [
  { href: '/hrms/leave/my',        label: 'My Leave',     icon: CalendarDays, tone: 'from-amber-500 to-orange-600',   tint: 'bg-amber-50/70 border-amber-200/70' },
  { href: '/hrms/attendance/my',   label: 'Attendance',   icon: Clock,        tone: 'from-sky-500 to-blue-600',       tint: 'bg-sky-50/70 border-sky-200/70' },
  { href: '/hrms/timesheets/my',   label: 'Timesheets',   icon: FileText,     tone: 'from-violet-500 to-fuchsia-600', tint: 'bg-violet-50/70 border-violet-200/70' },
  { href: '/hrms/payslips',        label: 'My Payslips',  icon: Receipt,      tone: 'from-emerald-500 to-green-600',  tint: 'bg-emerald-50/70 border-emerald-200/70' },
  { href: '/hrms/training/my',     label: 'Training',     icon: BookOpen,     tone: 'from-indigo-500 to-violet-600',  tint: 'bg-indigo-50/70 border-indigo-200/70' },
  { href: '/hrms/documents/my',    label: 'Documents',    icon: FileText,     tone: 'from-stone-500 to-stone-700',    tint: 'bg-stone-100/70 border-stone-300/70' },
  { href: '/hrms/assets/my',       label: 'My Assets',    icon: Briefcase,    tone: 'from-teal-500 to-cyan-600',      tint: 'bg-teal-50/70 border-teal-200/70' },
  { href: '/hrms/directory',       label: 'Directory',    icon: User,         tone: 'from-rose-500 to-pink-600',      tint: 'bg-rose-50/70 border-rose-200/70' },
];

const QUICK_ACTIONS: QuickAction[] = [
  { href: '/hrms/leave/my',         label: 'Apply for Leave',  icon: Plane,        color: 'from-amber-500 to-orange-600' },
  { href: '/hrms/timesheets/my',    label: 'Submit Timesheet', icon: Clock,        color: 'from-violet-500 to-fuchsia-600' },
  { href: '/hrms/payslips',         label: 'View Payslip',     icon: Receipt,      color: 'from-emerald-500 to-green-600' },
  { href: '/hrms/attendance/my',    label: 'Mark Attendance',  icon: Target,       color: 'from-sky-500 to-blue-600' },
  { href: '/hrms/training/my',      label: 'My Trainings',     icon: BookOpen,     color: 'from-indigo-500 to-violet-600' },
  { href: '/hrms/documents/my',     label: 'My Documents',     icon: FileText,     color: 'from-stone-600 to-stone-800' },
];

interface LeaveBalance {
  id: string;
  totalDays: number;
  usedDays: number;
  remainingDays: number;
  leaveType: { id: string; name: string; code?: string; color?: string | null };
}

export default function EmployeeDashboard({ data, userName }: { data: DashboardResponse; userName: string }) {
  const { word, firstName } = greetingFor(userName);
  const [balances, setBalances] = useState<LeaveBalance[] | null>(null);

  useEffect(() => {
    const empId = getCurrentEmployeeId();
    if (!empId) return;
    (async () => {
      try {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const res = await api.get<any>('/api/hrms/leave/balances', { employeeId: empId });
        setBalances((res?.data ?? []) as LeaveBalance[]);
      } catch {
        setBalances([]);
      }
    })();
  }, []);

  const totalLeaveRemaining = balances?.reduce((sum, b) => sum + (b.remainingDays || 0), 0) ?? null;
  const nextHoliday = data.events.find((e) => e.type === 'holiday') ?? data.events[0];

  const kpis: KpiCard[] = [
    { label: 'Leave Balance', value: totalLeaveRemaining ?? '—', hint: 'Days remaining', href: '/hrms/leave/my', tone: 'from-amber-500 to-orange-600', glow: 'bg-amber-400/20', icon: CalendarDays },
    { label: 'Attendance', value: `${data.stats.attendanceRate}%`, hint: 'This month', href: '/hrms/attendance/my', tone: 'from-sky-500 to-blue-600', glow: 'bg-sky-400/20', icon: Clock },
    { label: 'My Tasks', value: data.quickTasks.length, hint: 'Pending action items', href: '#tasks', tone: 'from-rose-500 to-pink-600', glow: 'bg-rose-400/20', icon: ClipboardList },
    { label: 'Next Holiday', value: nextHoliday ? `${nextHoliday.date} ${nextHoliday.month}` : '—', hint: nextHoliday?.title ?? 'No upcoming', href: '/hrms/leave/my', tone: 'from-emerald-500 to-green-600', glow: 'bg-emerald-400/20', icon: Sparkles },
  ];

  return (
    <div className="w-full min-w-0 max-w-7xl mx-auto px-3 sm:px-4 lg:px-6 pb-10 space-y-6">
      <DashboardHero
        greeting={word}
        firstName={firstName}
        subtitle="Your personal HR space — leave, payslips, attendance & more."
        themeBg="from-rose-900 via-pink-900 to-stone-900"
        haloA="bg-rose-500/20"
        haloB="bg-amber-500/15"
        badges={[
          { icon: User, text: 'Employee', tone: 'rose' },
          { icon: Heart, text: 'Self Service', tone: 'amber' },
        ]}
        pendingCount={data.quickTasks.length}
        pendingHref="#tasks"
        pendingLabel="task"
      />

      <KpiStrip kpis={kpis} cols={4} />

      <AttendanceWidget />

      <ModuleHub title="My Workspace" modules={MODULES} />

      <div className="grid lg:grid-cols-3 gap-4 sm:gap-5">
        {/* Left 2/3: leave balances + my tasks */}
        <div className="lg:col-span-2 space-y-4">
          {/* Leave balance breakdown */}
          <div className="bg-white rounded-2xl border border-stone-200 shadow-sm overflow-hidden">
            <div className="flex items-center gap-2.5 px-5 py-4 border-b border-stone-100">
              <span className="w-7 h-7 rounded-lg bg-gradient-to-br from-amber-500 to-orange-600 flex items-center justify-center shadow-sm">
                <CalendarDays className="w-3.5 h-3.5 text-white" />
              </span>
              <h3 className="text-sm font-bold text-stone-900">My Leave Balance</h3>
              <Link href="/hrms/leave/my" className="ml-auto text-xs font-semibold text-amber-700 hover:text-amber-800 transition">
                Apply leave →
              </Link>
            </div>
            <div className="p-5">
              {balances === null ? (
                <div className="grid sm:grid-cols-2 gap-3">
                  {Array.from({ length: 4 }).map((_, i) => (
                    <div key={i} className="h-20 bg-stone-50 rounded-xl animate-pulse" />
                  ))}
                </div>
              ) : balances.length === 0 ? (
                <p className="text-sm text-stone-500 py-4 text-center">No leave allocations yet. Contact HR to set them up.</p>
              ) : (
                <div className="grid sm:grid-cols-2 gap-3">
                  {balances.slice(0, 4).map((b, i) => {
                    const total = b.totalDays || 1;
                    const used = b.usedDays || 0;
                    const pct = Math.round((used / total) * 100);
                    return (
                      <motion.div
                        key={b.id}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: i * 0.05 }}
                        className="rounded-xl border border-stone-200 bg-stone-50/40 p-4 hover:bg-stone-50 transition"
                      >
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-xs font-bold text-stone-700 truncate">{b.leaveType.name}</span>
                          <span className="text-[10px] font-mono text-stone-400 tabular-nums">{used}/{total}</span>
                        </div>
                        <p className="text-2xl font-extrabold text-stone-900 tabular-nums">{b.remainingDays}</p>
                        <p className="text-[10px] text-stone-400 mb-2">days remaining</p>
                        <div className="h-1.5 rounded-full bg-stone-200 overflow-hidden">
                          <motion.div
                            initial={{ width: 0 }}
                            animate={{ width: `${pct}%` }}
                            transition={{ duration: 0.6, ease: 'easeOut' }}
                            className="h-full rounded-full bg-gradient-to-r from-amber-500 to-orange-500"
                          />
                        </div>
                      </motion.div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* My personal tasks */}
          <div id="tasks" className="bg-white rounded-2xl border border-stone-200 shadow-sm overflow-hidden">
            <div className="flex items-center gap-2.5 px-5 py-4 border-b border-stone-100">
              <span className="w-7 h-7 rounded-lg bg-gradient-to-br from-rose-500 to-pink-600 flex items-center justify-center shadow-sm">
                <ClipboardList className="w-3.5 h-3.5 text-white" />
              </span>
              <h3 className="text-sm font-bold text-stone-900">My Tasks</h3>
              {data.quickTasks.length > 0 && (
                <span className="ml-auto inline-flex items-center px-2 py-0.5 rounded-full bg-rose-100 text-rose-700 text-[11px] font-bold">{data.quickTasks.length}</span>
              )}
            </div>
            <div className="p-4 space-y-2.5">
              {data.quickTasks.length > 0 ? data.quickTasks.map((task) => (
                <div key={task.id} className="flex items-center gap-3 p-3 rounded-xl bg-rose-50/60 border border-rose-100 hover:bg-rose-50 transition">
                  <div className="w-2 h-2 rounded-full bg-rose-500 flex-shrink-0" />
                  <span className="flex-1 text-sm text-stone-700 leading-snug">
                    {task.titleKey === 'task.timesheet.pending' && `Submit ${task.params?.count} draft timesheet${task.params?.count !== 1 ? 's' : ''}`}
                    {task.titleKey === 'task.review.pending' && `Complete ${task.params?.count} performance review${task.params?.count !== 1 ? 's' : ''}`}
                    {task.titleKey === 'task.leave.pending' && `${task.params?.count} leave request${task.params?.count !== 1 ? 's' : ''} pending`}
                  </span>
                  <Link href={task.href} className="inline-flex items-center gap-1 text-xs font-bold text-rose-700 bg-rose-100 hover:bg-rose-200 px-2.5 py-1 rounded-lg transition whitespace-nowrap">
                    {task.ctaLabel} <ArrowUpRight className="w-3 h-3" />
                  </Link>
                </div>
              )) : (
                <div className="flex items-center gap-3 p-3 rounded-xl bg-emerald-50 border border-emerald-100">
                  <span className="w-8 h-8 rounded-lg bg-emerald-100 border border-emerald-200 flex items-center justify-center flex-shrink-0">
                    <Award className="w-4 h-4 text-emerald-600" />
                  </span>
                  <p className="text-sm font-semibold text-emerald-800">All caught up — no pending tasks!</p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right 1/3: shortcuts + upcoming events */}
        <div className="space-y-4">
          <QuickActionsCard
            title="Quick Actions"
            actions={QUICK_ACTIONS}
            iconTone="from-rose-500 to-pink-600"
            iconColor="text-white"
            Icon={Sparkles}
          />
          <UpcomingEventsCard events={data.events} iconTone="from-amber-500 to-orange-600" />
        </div>
      </div>
    </div>
  );
}
