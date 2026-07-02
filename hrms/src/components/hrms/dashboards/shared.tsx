'use client';

/**
 * Shared building blocks for the role-specific dashboards.
 * Every component is drop-in, fully responsive (320px → 4K) and themed via
 * Tailwind tokens that match the rest of the HRMS design system.
 */

import { motion } from 'framer-motion';
import Link from 'next/link';
import {
  AlertCircle, ArrowUpRight, Award, BarChart3, Building2, CalendarDays,
  ChevronRight, Clock, Layers, Sparkles, Users, type LucideIcon,
} from 'lucide-react';
import { cx } from '@/components/hrms/ui';
import type { DashboardResponse } from '@/lib/hrms-dashboard-types';

// ─── Greeting helper ──────────────────────────────────────────────────────────
export function greetingFor(name: string) {
  const hour = new Date().getHours();
  const word = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
  return { word, firstName: name.split(' ')[0] || name };
}

// ─── Hero ─────────────────────────────────────────────────────────────────────
export interface HeroBadge { icon: LucideIcon; text: string; tone: 'amber' | 'teal' | 'violet' | 'sky' | 'emerald' | 'rose' | 'indigo' | 'stone' }
const BADGE_CLS: Record<HeroBadge['tone'], string> = {
  amber:   'bg-amber-500/20 border-amber-500/30 text-amber-300',
  teal:    'bg-teal-500/20 border-teal-500/30 text-teal-300',
  violet:  'bg-violet-500/20 border-violet-500/30 text-violet-300',
  sky:     'bg-sky-500/20 border-sky-500/30 text-sky-300',
  emerald: 'bg-emerald-500/20 border-emerald-500/30 text-emerald-300',
  rose:    'bg-rose-500/20 border-rose-500/30 text-rose-300',
  indigo:  'bg-indigo-500/20 border-indigo-500/30 text-indigo-300',
  stone:   'bg-stone-500/20 border-stone-500/30 text-stone-200',
};

export function DashboardHero({
  greeting, firstName, subtitle, themeBg, haloA, haloB, badges,
  pendingCount = 0, pendingHref = '#', pendingLabel = 'pending action',
}: {
  greeting: string;
  firstName: string;
  subtitle: string;
  themeBg: string;     // tailwind gradient classes
  haloA: string;       // tailwind bg-{color}/x for halo blob A
  haloB: string;
  badges: HeroBadge[];
  pendingCount?: number;
  pendingHref?: string;
  pendingLabel?: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      className={cx('relative overflow-hidden rounded-3xl p-5 sm:p-7 shadow-xl border border-stone-700/50 bg-gradient-to-br', themeBg)}
    >
      <div className={cx('pointer-events-none absolute -top-16 -right-16 w-64 h-64 rounded-full blur-3xl', haloA)} />
      <div className={cx('pointer-events-none absolute -bottom-20 -left-10 w-72 h-72 rounded-full blur-3xl', haloB)} />

      <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2 mb-2">
            {badges.map((b, i) => {
              const Icon = b.icon;
              return (
                <span key={i} className={cx('inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[11px] font-bold tracking-wide uppercase', BADGE_CLS[b.tone])}>
                  <Icon className="w-3 h-3" /> {b.text}
                </span>
              );
            })}
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white">{greeting}, {firstName}!</h1>
          <p className="text-stone-400 mt-1 text-sm">{subtitle}</p>
        </div>
        {pendingCount > 0 && (
          <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ delay: 0.15 }} className="flex-shrink-0">
            <Link href={pendingHref} className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-rose-500/20 border border-rose-500/30 text-rose-300 text-sm font-bold hover:bg-rose-500/30 transition">
              <AlertCircle className="w-4 h-4" />
              {pendingCount} {pendingLabel}{pendingCount !== 1 ? 's' : ''}
              <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </motion.div>
        )}
      </div>
    </motion.div>
  );
}

// ─── KPI strip ────────────────────────────────────────────────────────────────
export interface KpiCard {
  label: string;
  value: string | number;
  hint: string;
  href: string;
  tone: string;        // gradient classes "from-x to-y"
  glow: string;        // halo color class
  icon: LucideIcon;
}

export function KpiStrip({ kpis, cols = 6 }: { kpis: KpiCard[]; cols?: 4 | 6 }) {
  const colsCls = cols === 4
    ? 'grid-cols-2 sm:grid-cols-4'
    : 'grid-cols-2 sm:grid-cols-3 xl:grid-cols-6';
  return (
    <div className={cx('grid gap-3', colsCls)}>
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
                  <p className="text-2xl font-extrabold text-stone-900 leading-none break-words">{k.value}</p>
                  <p className="text-[10px] text-stone-400 mt-1.5 leading-tight">{k.hint}</p>
                </div>
              </div>
            </Link>
          </motion.div>
        );
      })}
    </div>
  );
}

// ─── Module Hub ───────────────────────────────────────────────────────────────
export interface ModuleTile { href: string; label: string; icon: LucideIcon; tone: string; tint: string }

export function ModuleHub({ title = 'Modules', modules }: { title?: string; modules: ModuleTile[] }) {
  // 2 cols on phones, expands so tiles never overflow regardless of count.
  const cols =
    modules.length >= 9 ? 'grid-cols-2 xs:grid-cols-3 sm:grid-cols-5 xl:grid-cols-9' :
    modules.length >= 7 ? 'grid-cols-2 xs:grid-cols-3 sm:grid-cols-4 xl:grid-cols-7' :
    modules.length >= 5 ? 'grid-cols-2 xs:grid-cols-3 sm:grid-cols-5' :
                          'grid-cols-2 sm:grid-cols-4';
  return (
    <div>
      <div className="flex items-center gap-2 mb-3">
        <Layers className="w-4 h-4 text-stone-400" />
        <h2 className="text-xs font-bold uppercase tracking-wider text-stone-400">{title}</h2>
      </div>
      <div className={cx('grid gap-2 sm:gap-2.5', cols)}>
        {modules.map((m, i) => {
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
  );
}

// ─── Pending approvals card ───────────────────────────────────────────────────
function taskLabel(titleKey: string, count: number) {
  if (titleKey === 'task.leave.pending')     return `${count} leave request${count !== 1 ? 's' : ''} pending`;
  if (titleKey === 'task.timesheet.pending') return `${count} timesheet${count !== 1 ? 's' : ''} awaiting review`;
  if (titleKey === 'task.review.pending')    return `${count} performance review${count !== 1 ? 's' : ''} due`;
  return titleKey;
}

export function PendingApprovalsCard({
  title = 'Pending Approvals',
  tasks,
  emptyText = 'All clear — no pending approvals',
  iconTone = 'from-amber-500 to-orange-600',
}: {
  title?: string;
  tasks: DashboardResponse['quickTasks'];
  emptyText?: string;
  iconTone?: string;
}) {
  return (
    <div className="bg-white rounded-2xl border border-stone-200 shadow-sm overflow-hidden">
      <div className="flex items-center gap-2.5 px-5 py-4 border-b border-stone-100">
        <span className={cx('w-7 h-7 rounded-lg bg-gradient-to-br flex items-center justify-center shadow-sm flex-shrink-0', iconTone)}>
          <AlertCircle className="w-3.5 h-3.5 text-white" />
        </span>
        <h3 className="text-sm font-bold text-stone-900">{title}</h3>
        {tasks.length > 0 && (
          <span className="ml-auto inline-flex items-center px-2 py-0.5 rounded-full bg-rose-100 text-rose-700 text-[11px] font-bold">{tasks.length}</span>
        )}
      </div>
      <div className="p-4 space-y-2.5">
        {tasks.length > 0 ? tasks.map((task) => (
          <div key={task.id} className="flex items-center gap-3 p-3 rounded-xl bg-amber-50/60 border border-amber-100 hover:bg-amber-50 transition">
            <div className="w-2 h-2 rounded-full bg-amber-500 flex-shrink-0" />
            <span className="flex-1 text-sm text-stone-700 leading-snug">
              {taskLabel(task.titleKey, Number(task.params?.count ?? 0))}
            </span>
            <Link href={task.href} className="inline-flex items-center gap-1 text-xs font-bold text-amber-700 bg-amber-100 hover:bg-amber-200 px-2.5 py-1 rounded-lg transition whitespace-nowrap">
              {task.ctaLabel} <ArrowUpRight className="w-3 h-3" />
            </Link>
          </div>
        )) : (
          <div className="flex items-center gap-3 p-3 rounded-xl bg-emerald-50 border border-emerald-100">
            <span className="w-8 h-8 rounded-lg bg-emerald-100 border border-emerald-200 flex items-center justify-center flex-shrink-0">
              <Award className="w-4 h-4 text-emerald-600" />
            </span>
            <p className="text-sm font-semibold text-emerald-800">{emptyText}</p>
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Recent activity card ─────────────────────────────────────────────────────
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

export function RecentActivityCard({
  title = 'Recent Activity',
  activities,
  viewAllHref,
  viewAllLabel = 'View analytics',
  iconTone = 'from-teal-500 to-emerald-600',
  emptyText = 'No activity in the last 24 hours.',
}: {
  title?: string;
  activities: DashboardResponse['activities'];
  viewAllHref?: string;
  viewAllLabel?: string;
  iconTone?: string;
  emptyText?: string;
}) {
  return (
    <div className="bg-white rounded-2xl border border-stone-200 shadow-sm overflow-hidden">
      <div className="flex items-center gap-2.5 px-5 py-4 border-b border-stone-100">
        <span className={cx('w-7 h-7 rounded-lg bg-gradient-to-br flex items-center justify-center shadow-sm flex-shrink-0', iconTone)}>
          <BarChart3 className="w-3.5 h-3.5 text-white" />
        </span>
        <h3 className="text-sm font-bold text-stone-900">{title}</h3>
        {viewAllHref && (
          <Link href={viewAllHref} className="ml-auto text-xs font-semibold text-teal-600 hover:text-teal-800 transition">{viewAllLabel} →</Link>
        )}
      </div>
      <div className="p-4 space-y-2">
        {activities.length > 0 ? activities.map((a) => (
          <div key={a.id} className="flex items-center gap-3 p-3 rounded-xl hover:bg-stone-50 transition border border-transparent hover:border-stone-100">
            <span className={cx('w-8 h-8 rounded-lg border flex items-center justify-center flex-shrink-0', activityTone(a.status))}>
              {activityIcon(a.type)}
            </span>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-stone-900 truncate">{activityLabel(a)}</p>
              <p className="text-[11px] text-stone-400 mt-0.5">{a.time}</p>
            </div>
          </div>
        )) : (
          <p className="text-sm text-stone-500 py-6 text-center">{emptyText}</p>
        )}
      </div>
    </div>
  );
}

// ─── Quick action shortcuts card ──────────────────────────────────────────────
export interface QuickAction { href: string; label: string; icon: LucideIcon; color: string }

export function QuickActionsCard({
  title = 'Shortcuts',
  actions,
  iconTone = 'from-stone-700 to-stone-900',
  iconColor = 'text-amber-400',
  Icon = Sparkles,
}: {
  title?: string;
  actions: QuickAction[];
  iconTone?: string;
  iconColor?: string;
  Icon?: LucideIcon;
}) {
  return (
    <div className="bg-white rounded-2xl border border-stone-200 shadow-sm overflow-hidden">
      <div className="flex items-center gap-2.5 px-5 py-4 border-b border-stone-100">
        <span className={cx('w-7 h-7 rounded-lg bg-gradient-to-br flex items-center justify-center shadow-sm flex-shrink-0', iconTone)}>
          <Icon className={cx('w-3.5 h-3.5', iconColor)} />
        </span>
        <h3 className="text-sm font-bold text-stone-900">{title}</h3>
      </div>
      <div className="p-3 space-y-1.5">
        {actions.map((action) => {
          const A = action.icon;
          return (
            <Link
              key={action.href}
              href={action.href}
              className="group flex items-center gap-3 p-2.5 rounded-xl border border-stone-100 hover:border-stone-200 hover:bg-stone-50 hover:-translate-y-0.5 hover:shadow-sm transition-all duration-150"
            >
              <span className={cx('w-8 h-8 rounded-lg bg-gradient-to-br flex items-center justify-center text-white shadow-sm flex-shrink-0', action.color)}>
                <A className="w-4 h-4" />
              </span>
              <span className="flex-1 text-sm font-semibold text-stone-800 truncate">{action.label}</span>
              <ChevronRight className="w-4 h-4 text-stone-300 group-hover:text-stone-600 group-hover:translate-x-0.5 transition-all flex-shrink-0" />
            </Link>
          );
        })}
      </div>
    </div>
  );
}

// ─── Org snapshot (department headcount bars) ────────────────────────────────
export function OrgSnapshotCard({
  title = 'Org Snapshot',
  viewAllHref = '/hrms/departments',
  departments,
  iconTone = 'from-indigo-500 to-violet-600',
  barTone = 'from-indigo-500 to-violet-500',
}: {
  title?: string;
  viewAllHref?: string;
  departments: DashboardResponse['departments'];
  iconTone?: string;
  barTone?: string;
}) {
  if (!departments?.length) return null;
  const maxCount = Math.max(...departments.map((x) => x.count), 1);
  return (
    <div className="bg-white rounded-2xl border border-stone-200 shadow-sm overflow-hidden">
      <div className="flex items-center justify-between px-5 py-4 border-b border-stone-100">
        <div className="flex items-center gap-2.5">
          <span className={cx('w-7 h-7 rounded-lg bg-gradient-to-br flex items-center justify-center shadow-sm flex-shrink-0', iconTone)}>
            <Building2 className="w-3.5 h-3.5 text-white" />
          </span>
          <h3 className="text-sm font-bold text-stone-900">{title}</h3>
        </div>
        <Link href={viewAllHref} className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 transition">View all →</Link>
      </div>
      <div className="p-4 space-y-3">
        {departments.slice(0, 7).map((d) => {
          const pct = Math.round((d.count / maxCount) * 100);
          return (
            <div key={d.name}>
              <div className="flex items-center justify-between text-xs mb-1">
                <span className="font-semibold text-stone-700 truncate max-w-[70%]">{d.name}</span>
                <span className="font-mono text-stone-400 tabular-nums">{d.count}</span>
              </div>
              <div className="h-1.5 rounded-full bg-stone-100 overflow-hidden">
                <motion.div initial={{ width: 0 }} animate={{ width: `${pct}%` }} transition={{ duration: 0.6, ease: 'easeOut' }} className={cx('h-full rounded-full bg-gradient-to-r', barTone)} />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ─── Upcoming events card (holidays / training) ───────────────────────────────
export function UpcomingEventsCard({
  events,
  iconTone = 'from-sky-500 to-blue-600',
  emptyText = 'No upcoming events scheduled.',
}: {
  events: DashboardResponse['events'];
  iconTone?: string;
  emptyText?: string;
}) {
  return (
    <div className="bg-white rounded-2xl border border-stone-200 shadow-sm overflow-hidden">
      <div className="flex items-center gap-2.5 px-5 py-4 border-b border-stone-100">
        <span className={cx('w-7 h-7 rounded-lg bg-gradient-to-br flex items-center justify-center shadow-sm flex-shrink-0', iconTone)}>
          <CalendarDays className="w-3.5 h-3.5 text-white" />
        </span>
        <h3 className="text-sm font-bold text-stone-900">Upcoming Events</h3>
      </div>
      <div className="p-4 space-y-2">
        {events.length > 0 ? events.slice(0, 5).map((e) => (
          <div key={e.id} className="flex items-center gap-3 p-3 rounded-xl border border-stone-100 hover:bg-stone-50 transition">
            <div className="flex-shrink-0 w-12 h-12 rounded-xl bg-gradient-to-br from-stone-100 to-stone-200 border border-stone-200 flex flex-col items-center justify-center">
              <span className="text-[9px] font-bold uppercase text-stone-500 tracking-wider leading-none">{e.month}</span>
              <span className="text-base font-extrabold text-stone-800 leading-none mt-0.5">{e.date}</span>
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-stone-900 truncate">{e.title}</p>
              <p className="text-[11px] text-stone-400 mt-0.5 capitalize">{e.type} · {e.time}</p>
            </div>
          </div>
        )) : (
          <p className="text-sm text-stone-500 py-6 text-center">{emptyText}</p>
        )}
      </div>
    </div>
  );
}
