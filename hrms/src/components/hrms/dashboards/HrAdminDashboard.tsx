'use client';

/**
 * HR Administrator dashboard — violet/indigo theme.
 * Focus: full HR operations (employees, leave, payroll, performance, hiring).
 */

import { useEffect, useState } from 'react';
import {
  Shield, ShieldCheck, Users, CalendarDays, Wallet, Clock, Briefcase, Award,
  Settings, BookOpen, UserCheck, Building2, Target, FileText, UserPlus,
  ClipboardList,
} from 'lucide-react';
import { api } from '@/lib/hrms-api';
import type { DashboardResponse } from '@/lib/hrms-dashboard-types';
import {
  greetingFor, DashboardHero, KpiStrip, ModuleHub, PendingApprovalsCard,
  RecentActivityCard, QuickActionsCard, OrgSnapshotCard,
  type KpiCard, type ModuleTile, type QuickAction,
} from './shared';
import AttendanceWidget from './AttendanceWidget';

const MODULES: ModuleTile[] = [
  { href: '/hrms/employees',    label: 'Employees',   icon: Users,        tone: 'from-violet-500 to-purple-600',  tint: 'bg-violet-50/70 border-violet-200/70' },
  { href: '/hrms/onboarding',   label: 'Onboarding',  icon: UserCheck,    tone: 'from-emerald-500 to-green-600',  tint: 'bg-emerald-50/70 border-emerald-200/70' },
  { href: '/hrms/leave',        label: 'Leave',       icon: CalendarDays, tone: 'from-amber-500 to-orange-600',   tint: 'bg-amber-50/70 border-amber-200/70' },
  { href: '/hrms/attendance',   label: 'Attendance',  icon: Clock,        tone: 'from-sky-500 to-blue-600',       tint: 'bg-sky-50/70 border-sky-200/70' },
  { href: '/hrms/payroll',      label: 'Payroll',     icon: Wallet,       tone: 'from-emerald-500 to-teal-600',   tint: 'bg-emerald-50/70 border-emerald-200/70' },
  { href: '/hrms/performance',  label: 'Performance', icon: Award,        tone: 'from-rose-500 to-pink-600',      tint: 'bg-rose-50/70 border-rose-200/70' },
  { href: '/hrms/recruitment',  label: 'Recruitment', icon: Briefcase,    tone: 'from-fuchsia-500 to-purple-600', tint: 'bg-fuchsia-50/70 border-fuchsia-200/70' },
  { href: '/hrms/training',     label: 'Training',    icon: BookOpen,     tone: 'from-indigo-500 to-violet-600',  tint: 'bg-indigo-50/70 border-indigo-200/70' },
  { href: '/hrms/departments',  label: 'Departments', icon: Building2,    tone: 'from-stone-500 to-stone-700',    tint: 'bg-stone-100/70 border-stone-300/70' },
];

const QUICK_ACTIONS: QuickAction[] = [
  { href: '/hrms/employees/new',   label: 'Add Employee',   icon: UserPlus,     color: 'from-violet-500 to-purple-600' },
  { href: '/hrms/leave',           label: 'Approve Leave',  icon: CalendarDays, color: 'from-amber-500 to-orange-600' },
  { href: '/hrms/payroll/process', label: 'Run Payroll',    icon: Wallet,       color: 'from-emerald-500 to-teal-600' },
  { href: '/hrms/recruitment',     label: 'Post Job',       icon: Briefcase,    color: 'from-fuchsia-500 to-purple-600' },
  { href: '/hrms/performance',     label: 'Reviews',        icon: Award,        color: 'from-rose-500 to-pink-600' },
  { href: '/hrms/reports',         label: 'Reports',        icon: FileText,     color: 'from-sky-500 to-blue-600' },
];

export default function HrAdminDashboard({ data, userName }: { data: DashboardResponse; userName: string }) {
  const { word, firstName } = greetingFor(userName);
  const [extra, setExtra] = useState<{ openReq: number; pendingTs: number } | null>(null);

  useEffect(() => {
    (async () => {
      const [req, ts] = await Promise.allSettled([
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        api.get<any>('/api/hrms/recruitment/requisitions'),
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        api.get<any>('/api/hrms/timesheets', { status: 'SUBMITTED', limit: 1 }),
      ]);
      setExtra({
        openReq: req.status === 'fulfilled' ? (req.value?.stats?.open ?? req.value?.stats?.active ?? 0) : 0,
        pendingTs: ts.status === 'fulfilled' ? (ts.value?.pagination?.total ?? ts.value?.total ?? 0) : 0,
      });
    })();
  }, []);

  const kpis: KpiCard[] = [
    { label: 'Total Employees', value: data.stats.totalEmployees, hint: `+${data.stats.newHires} new this month`, href: '/hrms/employees', tone: 'from-violet-500 to-purple-600', glow: 'bg-violet-400/20', icon: Users },
    { label: 'New Hires (MTD)', value: data.stats.newHires, hint: 'Joined this month', href: '/hrms/onboarding', tone: 'from-emerald-500 to-green-600', glow: 'bg-emerald-400/20', icon: UserCheck },
    { label: 'Pending Leaves', value: data.stats.pendingLeaves, hint: 'Awaiting approval', href: '/hrms/leave', tone: 'from-amber-500 to-orange-600', glow: 'bg-amber-400/20', icon: CalendarDays },
    { label: 'Pending Timesheets', value: extra?.pendingTs ?? '—', hint: 'Submitted, awaiting review', href: '/hrms/timesheets', tone: 'from-sky-500 to-blue-600', glow: 'bg-sky-400/20', icon: Clock },
    { label: 'Attendance Today', value: `${data.stats.attendanceRate}%`, hint: 'Present / WFH / Half-day', href: '/hrms/attendance', tone: 'from-teal-500 to-emerald-600', glow: 'bg-teal-400/20', icon: Target },
    { label: 'Open Requisitions', value: extra?.openReq ?? '—', hint: 'Active job openings', href: '/hrms/recruitment', tone: 'from-fuchsia-500 to-purple-600', glow: 'bg-fuchsia-400/20', icon: Briefcase },
  ];

  return (
    <div className="w-full min-w-0 max-w-7xl mx-auto px-3 sm:px-4 lg:px-6 pb-10 space-y-6">
      <DashboardHero
        greeting={word}
        firstName={firstName}
        subtitle="HR control room — workforce, leave, payroll & performance at a glance."
        themeBg="from-violet-900 via-purple-900 to-stone-900"
        haloA="bg-violet-500/20"
        haloB="bg-fuchsia-500/15"
        badges={[
          { icon: Shield, text: 'HR Admin', tone: 'violet' },
          { icon: ShieldCheck, text: 'Operations', tone: 'emerald' },
        ]}
        pendingCount={data.quickTasks.length}
        pendingHref="/hrms/leave"
      />

      <KpiStrip kpis={kpis} />

      <AttendanceWidget />

      <ModuleHub title="HR Modules" modules={MODULES} />

      <div className="grid lg:grid-cols-3 gap-4 sm:gap-5">
        <div className="lg:col-span-2 space-y-4">
          <PendingApprovalsCard tasks={data.quickTasks} />
          <RecentActivityCard activities={data.activities} viewAllHref="/hrms/analytics" />
        </div>
        <div className="space-y-4">
          <QuickActionsCard
            title="HR Shortcuts"
            actions={QUICK_ACTIONS}
            iconTone="from-violet-600 to-purple-700"
            iconColor="text-white"
            Icon={ClipboardList}
          />
          <OrgSnapshotCard departments={data.departments} />
        </div>
      </div>
    </div>
  );
}
