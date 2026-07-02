'use client';

/**
 * HR Manager dashboard — teal/sky theme.
 * Focus: people operations & approvals (no settings/payroll-admin powers).
 */

import { useEffect, useState } from 'react';
import {
  UserCog, Users, CalendarDays, Clock, Briefcase, Award, BookOpen, UserCheck,
  Target, Building2, FileText, ClipboardList, HeartHandshake,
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
  { href: '/hrms/employees',   label: 'Employees',   icon: Users,        tone: 'from-teal-500 to-cyan-600',    tint: 'bg-teal-50/70 border-teal-200/70' },
  { href: '/hrms/onboarding',  label: 'Onboarding',  icon: UserCheck,    tone: 'from-emerald-500 to-green-600',tint: 'bg-emerald-50/70 border-emerald-200/70' },
  { href: '/hrms/leave',       label: 'Leave',       icon: CalendarDays, tone: 'from-amber-500 to-orange-600', tint: 'bg-amber-50/70 border-amber-200/70' },
  { href: '/hrms/attendance',  label: 'Attendance',  icon: Clock,        tone: 'from-sky-500 to-blue-600',     tint: 'bg-sky-50/70 border-sky-200/70' },
  { href: '/hrms/performance', label: 'Performance', icon: Award,        tone: 'from-rose-500 to-pink-600',    tint: 'bg-rose-50/70 border-rose-200/70' },
  { href: '/hrms/recruitment', label: 'Recruitment', icon: Briefcase,    tone: 'from-violet-500 to-fuchsia-600', tint: 'bg-violet-50/70 border-violet-200/70' },
  { href: '/hrms/training',    label: 'Training',    icon: BookOpen,     tone: 'from-indigo-500 to-purple-600',tint: 'bg-indigo-50/70 border-indigo-200/70' },
];

const QUICK_ACTIONS: QuickAction[] = [
  { href: '/hrms/leave',           label: 'Approve Leave',     icon: CalendarDays, color: 'from-amber-500 to-orange-600' },
  { href: '/hrms/timesheets',      label: 'Review Timesheets', icon: Clock,        color: 'from-sky-500 to-blue-600' },
  { href: '/hrms/performance',     label: 'Performance Reviews', icon: Award,      color: 'from-rose-500 to-pink-600' },
  { href: '/hrms/recruitment',     label: 'Recruitment Pipeline', icon: Briefcase, color: 'from-violet-500 to-fuchsia-600' },
  { href: '/hrms/onboarding',      label: 'Onboarding',        icon: HeartHandshake, color: 'from-emerald-500 to-green-600' },
  { href: '/hrms/reports',         label: 'Reports',           icon: FileText,     color: 'from-teal-500 to-cyan-600' },
];

export default function HrManagerDashboard({ data, userName }: { data: DashboardResponse; userName: string }) {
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
    { label: 'Total Employees', value: data.stats.totalEmployees, hint: `+${data.stats.newHires} new this month`, href: '/hrms/employees', tone: 'from-teal-500 to-cyan-600', glow: 'bg-teal-400/20', icon: Users },
    { label: 'Pending Leaves', value: data.stats.pendingLeaves, hint: 'Awaiting your approval', href: '/hrms/leave', tone: 'from-amber-500 to-orange-600', glow: 'bg-amber-400/20', icon: CalendarDays },
    { label: 'Pending Timesheets', value: extra?.pendingTs ?? '—', hint: 'Submitted, awaiting review', href: '/hrms/timesheets', tone: 'from-sky-500 to-blue-600', glow: 'bg-sky-400/20', icon: Clock },
    { label: 'Attendance Today', value: `${data.stats.attendanceRate}%`, hint: 'Present / WFH / Half-day', href: '/hrms/attendance', tone: 'from-emerald-500 to-green-600', glow: 'bg-emerald-400/20', icon: Target },
    { label: 'Open Requisitions', value: extra?.openReq ?? '—', hint: 'Active openings', href: '/hrms/recruitment', tone: 'from-violet-500 to-fuchsia-600', glow: 'bg-violet-400/20', icon: Briefcase },
    { label: 'Reviews Due', value: data.quickTasks.find(t => t.titleKey === 'task.review.pending')?.params?.count ?? 0, hint: 'Performance reviews', href: '/hrms/performance', tone: 'from-rose-500 to-pink-600', glow: 'bg-rose-400/20', icon: Award },
  ];

  return (
    <div className="w-full min-w-0 max-w-7xl mx-auto px-3 sm:px-4 lg:px-6 pb-10 space-y-6">
      <DashboardHero
        greeting={word}
        firstName={firstName}
        subtitle="People operations — approvals, hiring & performance for your scope."
        themeBg="from-teal-900 via-cyan-900 to-stone-900"
        haloA="bg-teal-500/20"
        haloB="bg-sky-500/15"
        badges={[
          { icon: UserCog, text: 'HR Manager', tone: 'teal' },
          { icon: HeartHandshake, text: 'People Ops', tone: 'emerald' },
        ]}
        pendingCount={data.quickTasks.length}
        pendingHref="/hrms/leave"
      />

      <KpiStrip kpis={kpis} />

      <AttendanceWidget />

      <ModuleHub title="People Modules" modules={MODULES} />

      <div className="grid lg:grid-cols-3 gap-4 sm:gap-5">
        <div className="lg:col-span-2 space-y-4">
          <PendingApprovalsCard title="Pending Approvals" tasks={data.quickTasks} iconTone="from-teal-500 to-cyan-600" />
          <RecentActivityCard activities={data.activities} viewAllHref="/hrms/analytics" iconTone="from-teal-500 to-emerald-600" />
        </div>
        <div className="space-y-4">
          <QuickActionsCard
            title="Manager Shortcuts"
            actions={QUICK_ACTIONS}
            iconTone="from-teal-600 to-cyan-700"
            iconColor="text-white"
            Icon={ClipboardList}
          />
          <OrgSnapshotCard
            title="Headcount Map"
            departments={data.departments}
            iconTone="from-teal-500 to-cyan-600"
            barTone="from-teal-500 to-cyan-500"
            viewAllHref="/hrms/employees"
          />
        </div>
      </div>
    </div>
  );
}
