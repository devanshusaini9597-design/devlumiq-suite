'use client';

/**
 * Manager dashboard — sky/blue theme.
 * Focus: My team — approvals, attendance, performance for direct reports.
 */

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import {
  Users, UserCircle, CalendarDays, Clock, Award, Target, ClipboardList,
  HeartHandshake, MessageSquare, ChevronRight, FileText,
} from 'lucide-react';
import { api } from '@/lib/hrms-api';
import { cx } from '@/components/hrms/ui';
import type { DashboardResponse } from '@/lib/hrms-dashboard-types';
import {
  greetingFor, DashboardHero, KpiStrip, ModuleHub, PendingApprovalsCard,
  RecentActivityCard, QuickActionsCard,
  type KpiCard, type ModuleTile, type QuickAction,
} from './shared';
import AttendanceWidget from './AttendanceWidget';

const MODULES: ModuleTile[] = [
  { href: '/hrms/team-dashboard', label: 'My Team',   icon: Users,        tone: 'from-sky-500 to-blue-600',     tint: 'bg-sky-50/70 border-sky-200/70' },
  { href: '/hrms/leave',        label: 'Leave',       icon: CalendarDays, tone: 'from-amber-500 to-orange-600', tint: 'bg-amber-50/70 border-amber-200/70' },
  { href: '/hrms/attendance',   label: 'Attendance',  icon: Clock,        tone: 'from-cyan-500 to-sky-600',     tint: 'bg-cyan-50/70 border-cyan-200/70' },
  { href: '/hrms/timesheets',   label: 'Timesheets',  icon: FileText,     tone: 'from-violet-500 to-fuchsia-600', tint: 'bg-violet-50/70 border-violet-200/70' },
  { href: '/hrms/performance',  label: 'Performance', icon: Award,        tone: 'from-rose-500 to-pink-600',    tint: 'bg-rose-50/70 border-rose-200/70' },
  { href: '/hrms/training',     label: 'Training',    icon: HeartHandshake, tone: 'from-indigo-500 to-violet-600', tint: 'bg-indigo-50/70 border-indigo-200/70' },
];

const QUICK_ACTIONS: QuickAction[] = [
  { href: '/hrms/leave',        label: 'Approve Leaves',     icon: CalendarDays, color: 'from-amber-500 to-orange-600' },
  { href: '/hrms/timesheets',   label: 'Review Timesheets',  icon: Clock,        color: 'from-violet-500 to-fuchsia-600' },
  { href: '/hrms/performance',  label: 'Run 1:1s & Reviews', icon: Award,        color: 'from-rose-500 to-pink-600' },
  { href: '/hrms/team-dashboard', label: 'View My Team',     icon: Users,        color: 'from-sky-500 to-blue-600' },
  { href: '/hrms/performance/feedback', label: 'Give Feedback', icon: MessageSquare, color: 'from-emerald-500 to-teal-600' },
];

interface TeamMember {
  id: string;
  firstName: string;
  lastName: string;
  email?: string;
  designation?: { title?: string } | null;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  [k: string]: any;
}

export default function ManagerDashboard({ data, userName }: { data: DashboardResponse; userName: string }) {
  const { word, firstName } = greetingFor(userName);
  const [team, setTeam] = useState<TeamMember[]>([]);
  const [loadingTeam, setLoadingTeam] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const res = await api.get<any>('/api/hrms/team');
        setTeam((res?.data ?? res?.team ?? []) as TeamMember[]);
      } catch {
        setTeam([]);
      } finally {
        setLoadingTeam(false);
      }
    })();
  }, []);

  const kpis: KpiCard[] = [
    { label: 'My Team', value: data.stats.totalEmployees, hint: 'Direct reports + me', href: '/hrms/team-dashboard', tone: 'from-sky-500 to-blue-600', glow: 'bg-sky-400/20', icon: Users },
    { label: 'Pending Leaves', value: data.stats.pendingLeaves, hint: 'Awaiting approval', href: '/hrms/leave', tone: 'from-amber-500 to-orange-600', glow: 'bg-amber-400/20', icon: CalendarDays },
    { label: 'Pending Timesheets', value: data.quickTasks.find(t => t.titleKey === 'task.timesheet.pending')?.params?.count ?? 0, hint: 'Submitted', href: '/hrms/timesheets', tone: 'from-violet-500 to-fuchsia-600', glow: 'bg-violet-400/20', icon: Clock },
    { label: 'Team Attendance', value: `${data.stats.attendanceRate}%`, hint: 'Today', href: '/hrms/attendance', tone: 'from-emerald-500 to-green-600', glow: 'bg-emerald-400/20', icon: Target },
  ];

  return (
    <div className="w-full min-w-0 max-w-7xl mx-auto px-3 sm:px-4 lg:px-6 pb-10 space-y-6">
      <DashboardHero
        greeting={word}
        firstName={firstName}
        subtitle="Team command — your direct reports at a glance."
        themeBg="from-sky-900 via-blue-900 to-stone-900"
        haloA="bg-sky-500/20"
        haloB="bg-cyan-500/15"
        badges={[
          { icon: UserCircle, text: 'Manager', tone: 'sky' },
          { icon: HeartHandshake, text: 'Team Lead', tone: 'emerald' },
        ]}
        pendingCount={data.quickTasks.length}
        pendingHref="/hrms/leave"
      />

      <KpiStrip kpis={kpis} cols={4} />

      <AttendanceWidget />

      <ModuleHub title="Team Tools" modules={MODULES} />

      <div className="grid lg:grid-cols-3 gap-4 sm:gap-5">
        <div className="lg:col-span-2 space-y-4">
          <PendingApprovalsCard
            title="Team Approvals"
            tasks={data.quickTasks}
            iconTone="from-sky-500 to-blue-600"
            emptyText="All clear — your team has no pending approvals."
          />
          <RecentActivityCard
            title="Team Activity"
            activities={data.activities}
            iconTone="from-cyan-500 to-sky-600"
            emptyText="No recent activity from your team."
            viewAllHref="/hrms/team-dashboard"
            viewAllLabel="View team"
          />
        </div>

        <div className="space-y-4">
          {/* Team roster preview */}
          <div className="bg-white rounded-2xl border border-stone-200 shadow-sm overflow-hidden">
            <div className="flex items-center gap-2.5 px-5 py-4 border-b border-stone-100">
              <span className="w-7 h-7 rounded-lg bg-gradient-to-br from-sky-500 to-blue-600 flex items-center justify-center shadow-sm">
                <Users className="w-3.5 h-3.5 text-white" />
              </span>
              <h3 className="text-sm font-bold text-stone-900">My Team</h3>
              <Link href="/hrms/team-dashboard" className="ml-auto text-xs font-semibold text-sky-600 hover:text-sky-800 transition">View all →</Link>
            </div>
            <div className="p-3 space-y-1.5">
              {loadingTeam ? (
                Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className="flex items-center gap-3 p-2.5 animate-pulse">
                    <div className="w-9 h-9 rounded-full bg-stone-100" />
                    <div className="flex-1 space-y-1.5">
                      <div className="h-3 w-3/4 rounded bg-stone-100" />
                      <div className="h-2 w-1/2 rounded bg-stone-100" />
                    </div>
                  </div>
                ))
              ) : team.length > 0 ? team.slice(0, 6).map((m) => {
                const initials = `${m.firstName?.[0] ?? ''}${m.lastName?.[0] ?? ''}`.toUpperCase() || 'U';
                return (
                  <Link key={m.id} href={`/hrms/employees/${m.id}`} className="group flex items-center gap-3 p-2.5 rounded-xl hover:bg-stone-50 transition border border-transparent hover:border-stone-100">
                    <span className={cx('w-9 h-9 rounded-full bg-gradient-to-br from-sky-500 to-blue-600 text-white text-xs font-bold flex items-center justify-center flex-shrink-0 shadow-sm')}>
                      {initials}
                    </span>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-stone-900 truncate">{m.firstName} {m.lastName}</p>
                      <p className="text-[11px] text-stone-400 truncate">{m.designation?.title || 'Team member'}</p>
                    </div>
                    <ChevronRight className="w-4 h-4 text-stone-300 group-hover:text-stone-600 group-hover:translate-x-0.5 transition-all flex-shrink-0" />
                  </Link>
                );
              }) : (
                <p className="text-sm text-stone-500 py-6 text-center">No direct reports yet.</p>
              )}
            </div>
          </div>

          <QuickActionsCard
            title="Manager Shortcuts"
            actions={QUICK_ACTIONS}
            iconTone="from-sky-600 to-blue-700"
            iconColor="text-white"
            Icon={ClipboardList}
          />
        </div>
      </div>
    </div>
  );
}
