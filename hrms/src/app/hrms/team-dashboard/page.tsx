'use client';

import { useCallback, useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Users, CalendarDays, FileText, CheckCircle2, Award, Target, Clock, TrendingUp,
  MessageSquare, Mail, MapPin, Sparkles, AlertCircle, Check, X, Loader2,
} from 'lucide-react';
import { PageHeader, StatCard, SectionCard, Pill, Button, Avatar, EmptyState, cx } from '@/components/hrms/ui';
import { api, fetchCurrentEmployee, getCurrentEmployeeId, toastError, toastSuccess } from '@/lib/hrms-api';
import { useLocale } from '@/components/providers/LocaleProvider';

interface Direct {
  id: string;
  employeeCode: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  workLocation: string;
  employmentStatus: string;
  todayStatus: string | null;
  attendance30d: number;
  performance: number | null;
  department?: { id: string; name: string } | null;
  designation?: { id: string; title: string; level: number } | null;
}

interface PendingLeave {
  id: string;
  startDate: string;
  endDate: string;
  days: number;
  reason: string;
  employee: { id: string; firstName: string; lastName: string; employeeCode: string };
  leaveType: { id: string; name: string; code: string };
}

interface PendingTimesheet {
  id: string;
  weekStartDate: string;
  totalHours: number;
  submittedAt: string | null;
  employee: { id: string; firstName: string; lastName: string; employeeCode: string };
}

interface TeamData {
  manager: {
    id: string;
    firstName: string;
    lastName: string;
    employeeCode: string;
    designation?: { title: string } | null;
    department?: { id: string; name: string } | null;
  };
  directReports: Direct[];
  kpis: {
    teamSize: number;
    presentToday: number;
    onLeaveToday: number;
    probation: number;
    avgAttendance: number;
    topPerformer: { id: string; name: string; rating: number | null } | null;
  };
  pendingApprovals: { leaves: PendingLeave[]; timesheets: PendingTimesheet[]; total: number };
}

function relativeTime(iso: string | null) {
  if (!iso) return '—';
  const d = new Date(iso);
  const diffMs = Date.now() - d.getTime();
  const min = Math.floor(diffMs / 60000);
  if (min < 1) return 'just now';
  if (min < 60) return `${min}m ago`;
  const h = Math.floor(min / 60);
  if (h < 24) return `${h}h ago`;
  const day = Math.floor(h / 24);
  if (day === 1) return 'yesterday';
  if (day < 7) return `${day}d ago`;
  return d.toLocaleDateString();
}

export default function TeamDashboardPage() {
  const { t } = useLocale();
  const [data, setData] = useState<TeamData | null>(null);
  const [loading, setLoading] = useState(true);
  const [actingOn, setActingOn] = useState<string | null>(null);

  const fetchTeam = useCallback(async () => {
    if (typeof window === 'undefined') return;
    setLoading(true);
    try {
      // Resolve current employee via the canonical session helper
      let myId = getCurrentEmployeeId();
      if (!myId) {
        const me = await fetchCurrentEmployee();
        myId = me?.id ?? null;
      }
      if (!myId) {
        toastError('Sign in required', 'Please sign in to load your team.');
        setData(null);
        return;
      }
      const team = await api.get<{ data: TeamData }>('/api/hrms/team', { managerId: myId });
      setData(team.data);
    } catch (err) {
      toastError('Failed to load team', (err as Error).message);
      setData(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchTeam(); }, [fetchTeam]);

  async function approveLeave(id: string, decision: 'APPROVED' | 'REJECTED') {
    setActingOn(id);
    try {
      const action = decision === 'APPROVED' ? 'approve' : 'reject';
      const body: Record<string, unknown> = { action };
      if (action === 'reject') body.approverComments = 'Rejected by manager';
      const url = `/api/hrms/leave/${id}`;
      await api.put(url, body);
      toastSuccess(`Leave ${decision.toLowerCase()}`);
      await fetchTeam();
    } catch (err) {
      toastError('Action failed', (err as Error).message);
    } finally {
      setActingOn(null);
    }
  }

  async function approveTimesheet(id: string, decision: 'APPROVED' | 'REJECTED') {
    setActingOn(id);
    try {
      await api.put(`/api/hrms/timesheets/${id}`, { status: decision, approvedBy: data?.manager.id });
      toastSuccess(`Timesheet ${decision.toLowerCase()}`);
      await fetchTeam();
    } catch (err) {
      toastError('Action failed', (err as Error).message);
    } finally {
      setActingOn(null);
    }
  }

  const directs = data?.directReports ?? [];
  const kpis = data?.kpis;
  const approvalsCount = data?.pendingApprovals.total ?? 0;

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-5 sm:space-y-6">
      <PageHeader
        eyebrow={t('teamDashboard.eyebrow')}
        title={t('teamDashboard.title')}
        description={t('teamDashboard.description')}
        icon={Users}
        accent="violet"
        breadcrumbs={[{ label: 'HRMS', href: '/hrms/dashboard' }, { label: 'Team' }]}
        actions={
          <>
            <Button variant="secondary" size="md" icon={MessageSquare} onClick={() => toastSuccess('Coming soon', 'Team announcements will be available shortly.')}>Announce</Button>
            <Button variant="primary" size="md" icon={Sparkles} onClick={() => toastSuccess('Coming soon', '1:1 scheduling launches in the next release.')}>1:1 scheduler</Button>
          </>
        }
      />

      {/* KPI row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
        <StatCard label="Team size"        value={kpis?.teamSize ?? 0}                icon={Users}         accent="violet" hint={`${kpis?.probation ?? 0} on probation`} />
        <StatCard label="Present today"    value={`${kpis?.presentToday ?? 0}/${kpis?.teamSize ?? 0}`} icon={CheckCircle2} accent="emerald" />
        <StatCard label="On leave"         value={kpis?.onLeaveToday ?? 0}            icon={CalendarDays}  accent="amber"  hint="Today" />
        <StatCard label="Avg attendance"   value={`${kpis?.avgAttendance ?? 0}%`}     icon={Clock}         accent="brand"  hint="Last 30 days" />
      </div>

      <div className="grid lg:grid-cols-3 gap-5 sm:gap-6">
        {/* Team roster */}
        <SectionCard
          className="lg:col-span-2"
          title="Direct reports"
          description={loading ? 'Loading…' : `Status, attendance and performance of everyone reporting to you.`}
          padding="none"
        >
          {loading ? (
            <div className="flex items-center justify-center py-12 text-stone-500">
              <Loader2 className="w-5 h-5 animate-spin mr-2" /> Loading team…
            </div>
          ) : directs.length === 0 ? (
            <EmptyState icon={Users} title="No direct reports" description="Once employees report to you, they will appear here." />
          ) : (
            <ul className="divide-y divide-stone-100">
              {directs.map((m, i) => {
                const fullName = `${m.firstName} ${m.lastName}`;
                const tone = m.todayStatus === 'PRESENT' ? 'emerald' : m.todayStatus === 'ON_LEAVE' ? 'amber' : m.todayStatus === 'WORK_FROM_HOME' ? 'sky' : 'stone';
                const dot = m.todayStatus === 'PRESENT' ? 'bg-emerald-500' : m.todayStatus === 'ON_LEAVE' ? 'bg-amber-500' : m.todayStatus === 'WORK_FROM_HOME' ? 'bg-sky-500' : 'bg-stone-300';
                const att = m.attendance30d;
                const perf = m.performance ?? 0;
                return (
                  <motion.li
                    key={m.id}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.03, duration: 0.3 }}
                    className="group flex items-center gap-3 sm:gap-4 px-4 sm:px-5 py-3.5 hover:bg-gradient-to-r hover:from-brand-50/30 hover:to-transparent transition-all duration-200"
                  >
                    <div className="relative flex-shrink-0">
                      <Avatar name={fullName} size={42} />
                      <span className={cx('absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border-2 border-white', dot)} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="font-semibold text-stone-900 truncate group-hover:text-brand-700 transition-colors">{fullName}</p>
                        <Pill tone={tone as 'emerald' | 'amber' | 'sky' | 'stone'}>{m.todayStatus ? m.todayStatus.replace(/_/g, ' ') : 'No record'}</Pill>
                      </div>
                      <p className="text-xs text-stone-500 truncate">{m.designation?.title ?? '—'} · {m.department?.name ?? '—'}</p>
                      <div className="hidden sm:flex items-center gap-3 mt-1 text-[11px] text-stone-400">
                        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-stone-50"><MapPin className="w-3 h-3" />{m.workLocation}</span>
                        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-stone-50"><Mail className="w-3 h-3" />{m.email}</span>
                      </div>
                    </div>
                    <div className="hidden md:flex flex-col items-end gap-1.5 w-44">
                      <div className="flex items-center gap-2 w-full">
                        <div className="flex-1 h-2 rounded-full bg-stone-100 overflow-hidden ring-1 ring-stone-50">
                          <motion.div
                            initial={{ width: 0 }}
                            animate={{ width: `${att}%` }}
                            transition={{ delay: 0.3 + i * 0.05, duration: 0.6, ease: 'easeOut' }}
                            className={cx('h-full rounded-full', att >= 95 ? 'bg-emerald-500' : att >= 85 ? 'bg-amber-500' : 'bg-rose-500')}
                          />
                        </div>
                        <span className="text-[11px] font-bold text-stone-700 w-9 text-right tabular-nums">{att}%</span>
                      </div>
                      <div className="flex items-center gap-0.5 text-amber-500" aria-label={`Performance ${perf} of 5`}>
                        {Array.from({ length: 5 }).map((_, si) => (
                          <Award key={si} className={cx('w-3 h-3', si < Math.round(perf) ? 'fill-amber-400 text-amber-500' : 'text-stone-200')} />
                        ))}
                      </div>
                    </div>
                  </motion.li>
                );
              })}
            </ul>
          )}
        </SectionCard>

        {/* Right rail */}
        <div className="space-y-5 sm:space-y-6">
          {/* Pending approvals */}
          <SectionCard
            title="Pending approvals"
            description={`${approvalsCount} awaiting you`}
            actions={approvalsCount > 0 ? <Pill tone="amber" icon={AlertCircle}>Action needed</Pill> : undefined}
            padding="none"
          >
            <AnimatePresence initial={false}>
              {approvalsCount === 0 ? (
                <motion.div key="empty" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="px-5 py-8 text-center">
                  <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto mb-2" />
                  <p className="text-sm font-semibold text-stone-700">All caught up</p>
                  <p className="text-xs text-stone-500">No pending approvals.</p>
                </motion.div>
              ) : (
                <ul className="divide-y divide-stone-100">
                  {data?.pendingApprovals.leaves.map((a, i) => {
                    const fullName = `${a.employee.firstName} ${a.employee.lastName}`;
                    const summary = `${a.leaveType.name} · ${a.days} day${a.days !== 1 ? 's' : ''} (${new Date(a.startDate).toLocaleDateString()} → ${new Date(a.endDate).toLocaleDateString()})`;
                    return (
                      <motion.li key={a.id} initial={{ opacity: 0, x: 8 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -12, height: 0 }} transition={{ delay: i * 0.04 }} className="group px-4 sm:px-5 py-3 hover:bg-stone-50/60 transition-colors">
                        <div className="flex items-start gap-3">
                          <Avatar name={fullName} size={36} />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="text-sm font-semibold text-stone-900 truncate group-hover:text-brand-700 transition-colors">{fullName}</span>
                              <Pill tone="amber">Leave</Pill>
                            </div>
                            <p className="text-xs text-stone-500 mt-0.5">{summary}</p>
                            <p className="text-[11px] text-stone-400 mt-0.5 italic">{a.reason}</p>
                          </div>
                        </div>
                        <div className="flex flex-wrap items-center gap-2 mt-3">
                          <Button size="sm" variant="primary" icon={Check} disabled={actingOn === a.id} onClick={() => approveLeave(a.id, 'APPROVED')}>Approve</Button>
                          <Button size="sm" variant="danger" icon={X} disabled={actingOn === a.id} onClick={() => approveLeave(a.id, 'REJECTED')}>Decline</Button>
                        </div>
                      </motion.li>
                    );
                  })}
                  {data?.pendingApprovals.timesheets.map((a, i) => {
                    const fullName = `${a.employee.firstName} ${a.employee.lastName}`;
                    return (
                      <motion.li key={a.id} initial={{ opacity: 0, x: 8 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -12, height: 0 }} transition={{ delay: i * 0.04 }} className="group px-4 sm:px-5 py-3 hover:bg-stone-50/60 transition-colors">
                        <div className="flex items-start gap-3">
                          <Avatar name={fullName} size={36} />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="text-sm font-semibold text-stone-900 truncate group-hover:text-brand-700 transition-colors">{fullName}</span>
                              <Pill tone="brand">Timesheet</Pill>
                            </div>
                            <p className="text-xs text-stone-500 mt-0.5">Week of {new Date(a.weekStartDate).toLocaleDateString()} · {a.totalHours.toFixed(1)}h logged</p>
                            <p className="text-[11px] text-stone-400 mt-0.5 inline-flex items-center gap-1"><Clock className="w-3 h-3" />Submitted {relativeTime(a.submittedAt)}</p>
                          </div>
                        </div>
                        <div className="flex flex-wrap items-center gap-2 mt-3">
                          <Button size="sm" variant="primary" icon={Check} disabled={actingOn === a.id} onClick={() => approveTimesheet(a.id, 'APPROVED')}>Approve</Button>
                          <Button size="sm" variant="danger" icon={X} disabled={actingOn === a.id} onClick={() => approveTimesheet(a.id, 'REJECTED')}>Decline</Button>
                        </div>
                      </motion.li>
                    );
                  })}
                </ul>
              )}
            </AnimatePresence>
          </SectionCard>

          {/* Team pulse */}
          <SectionCard title="Team pulse" description="Signals from your team">
            <div className="space-y-3">
              <PulseRow icon={TrendingUp} label="Avg attendance"      value={`${kpis?.avgAttendance ?? 0}%`}        hint="Last 30 days" tone="emerald" />
              <PulseRow icon={Target}     label="Probation"            value={`${kpis?.probation ?? 0}`}             hint="Direct reports under probation" tone="amber" />
              <PulseRow icon={FileText}   label="Timesheet approvals"  value={`${data?.pendingApprovals.timesheets.length ?? 0}`} hint="Awaiting your action" tone="brand" />
              <PulseRow icon={Award}      label="Top performer"        value={kpis?.topPerformer?.name ?? '—'}       hint={kpis?.topPerformer?.rating ? `Rating ${kpis.topPerformer.rating.toFixed(1)}/5` : 'No reviews yet'} tone="violet" />
            </div>
          </SectionCard>
        </div>
      </div>
    </div>
  );
}

function PulseRow({ icon: Icon, label, value, hint, tone }: { icon: typeof Users; label: string; value: string; hint: string; tone: 'emerald' | 'amber' | 'brand' | 'violet' }) {
  const config = {
    emerald: { bg: 'bg-gradient-to-br from-emerald-50 to-emerald-100/50', text: 'text-emerald-600', ring: 'ring-emerald-200/50' },
    amber:   { bg: 'bg-gradient-to-br from-amber-50 to-amber-100/50',   text: 'text-amber-600',   ring: 'ring-amber-200/50' },
    brand:   { bg: 'bg-gradient-to-br from-brand-50 to-brand-100/50',   text: 'text-brand-600',   ring: 'ring-brand-200/50' },
    violet:  { bg: 'bg-gradient-to-br from-violet-50 to-violet-100/50', text: 'text-violet-600',  ring: 'ring-violet-200/50' },
  }[tone];
  return (
    <div className="group flex items-start gap-3 p-2 -mx-2 rounded-xl hover:bg-stone-50/60 transition-colors">
      <div className={cx('w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 shadow-sm ring-1', config.bg, config.text, config.ring)}>
        <Icon className="w-4 h-4" />
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-1 sm:gap-2">
          <p className="text-sm font-semibold text-stone-800 truncate group-hover:text-brand-700 transition-colors">{label}</p>
          <p className="text-sm font-extrabold text-stone-900 flex-shrink-0">{value}</p>
        </div>
        <p className="text-xs text-stone-500 leading-snug">{hint}</p>
      </div>
    </div>
  );
}
