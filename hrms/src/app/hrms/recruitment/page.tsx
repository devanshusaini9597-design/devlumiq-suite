'use client';

/**
 * Recruitment overview — enterprise landing page.
 * Pattern: StatCards → Quick Actions → Needs Attention → Content Tables → Funnel.
 */

import { useCallback, useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Link from 'next/link';
import {
  Briefcase, Users, MessageCircle, ArrowRight, FileText, UserPlus,
  TrendingUp, AlertTriangle, Clock, CheckCircle2, Target, RefreshCw,
  ChevronRight, Zap, MapPin, Star, Plus, Calendar, Lock,
} from 'lucide-react';
import { hasHrmsPermission } from '@/lib/hrms-permissions';
import { HrmsRole } from '@/lib/hrms-db';
import { api, getActiveRole, getCurrentEmployeeId, fetchCurrentEmployee } from '@/lib/hrms-api';
import { useDragScroll } from '@/hooks/useDragScroll';
import {
  PageHeader, SectionCard, StatCard, Pill, LinkButton, Button,
  Skeleton, EmptyState, cx,
} from '@/components/hrms/ui';
import { useLocale } from '@/components/providers/LocaleProvider';

// ─── Types ───────────────────────────────────────────────────────────

interface ReqStats {
  total: number; open: number; onHold: number; filled: number;
  urgent: number; vacancies: number; active: number;
}
interface CandStats {
  total: number; applied: number; screening: number; interview: number;
  offer: number; hired: number; rejected: number;
}
interface IntStats {
  total: number; scheduled: number; completed: number; upcoming: number;
  thisWeek: number; avgRating: number;
}
interface Pipeline {
  applied: number; screening: number; interview: number; offer: number; hired: number;
}
interface ReqItem {
  id: string; title: string; code: string; departmentName: string;
  status: string; priority: string; vacancies: number; filled: number;
  location: string; postedDate: string; targetCloseDate?: string | null;
  pipeline: Pipeline;
}
interface IntItem {
  id: string; round: string; scheduledAt: string; status: string; mode: string;
  candidate: { id: string; firstName: string; lastName: string; email: string; stage: string } | null;
  requisition: { id: string; title: string; code: string } | null;
}

// ─── Helpers ─────────────────────────────────────────────────────────

const STATUS_TONE: Record<string, 'emerald' | 'amber' | 'rose' | 'sky' | 'violet' | 'stone'> = {
  OPEN: 'emerald', ON_HOLD: 'amber', FILLED: 'sky',
  DRAFT: 'stone', CLOSED: 'stone', CANCELLED: 'rose',
};

function fmtDate(d: string | null | undefined) {
  if (!d) return '—';
  try { return new Date(d).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }); }
  catch { return '—'; }
}
function fmtTime(d: string) {
  try { return new Date(d).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }); }
  catch { return ''; }
}
function daysLeft(d: string | null | undefined) {
  if (!d) return null;
  return Math.ceil((new Date(d).getTime() - Date.now()) / 86_400_000);
}
function prettyRound(r: string) {
  return r.split('_').map((p) => p.charAt(0) + p.slice(1).toLowerCase()).join(' ');
}

// ─── Page ────────────────────────────────────────────────────────────

export default function RecruitmentOverviewPage() {
  const { t } = useLocale();
  const [role, setRole] = useState<HrmsRole | null>(null);
  const [reqData, setReqData] = useState<ReqItem[]>([]);
  const [reqStats, setReqStats] = useState<ReqStats | null>(null);
  const [candStats, setCandStats] = useState<CandStats | null>(null);
  const [intData, setIntData] = useState<IntItem[]>([]);
  const [intStats, setIntStats] = useState<IntStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    setRole(getActiveRole());
    if (!getCurrentEmployeeId()) void fetchCurrentEmployee();
  }, []);

  const loadData = useCallback(async () => {
    setLoading(true); setError(null);
    try {
      const [r, c, i] = await Promise.all([
        api.get<{ data: ReqItem[]; stats: ReqStats }>('/api/hrms/recruitment/requisitions'),
        api.get<{ stats: CandStats }>('/api/hrms/recruitment/candidates'),
        api.get<{ data: IntItem[]; stats: IntStats }>('/api/hrms/recruitment/interviews'),
      ]);
      setReqData(r.data ?? []);
      setReqStats(r.stats ?? null);
      setCandStats(c.stats ?? null);
      setIntData(i.data ?? []);
      setIntStats(i.stats ?? null);
    } catch (err) {
      setError((err as Error).message || 'Failed to load recruitment data');
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { void loadData(); }, [loadData]);

  const canView = hasHrmsPermission(role, 'VIEW_RECRUITMENT');
  const canManageReqs = hasHrmsPermission(role, 'MANAGE_REQUISITIONS');
  const funnelRef = useDragScroll<HTMLDivElement>();

  const activeCands = (candStats?.applied ?? 0) + (candStats?.screening ?? 0) + (candStats?.interview ?? 0) + (candStats?.offer ?? 0);
  const convPct = candStats && candStats.total ? Math.round((candStats.hired / candStats.total) * 100) : 0;

  const urgentReqs = useMemo(() => reqData.filter((r) => r.priority === 'URGENT' && r.status === 'OPEN').slice(0, 5), [reqData]);
  const upcomingInts = useMemo(() => {
    const now = Date.now(), week = now + 7 * 86_400_000;
    return intData.filter((i) => i.status === 'SCHEDULED' && new Date(i.scheduledAt).getTime() >= now && new Date(i.scheduledAt).getTime() <= week).slice(0, 5);
  }, [intData]);
  const attentionCount = urgentReqs.length + (candStats?.offer ?? 0) + upcomingInts.length;

  const stages: Array<{ key: keyof CandStats; label: string; tone: string; icon: typeof Users }> = [
    { key: 'applied',   label: 'Applied',   tone: 'from-stone-400 to-stone-600',    icon: UserPlus },
    { key: 'screening', label: 'Screening', tone: 'from-sky-500 to-blue-600',      icon: FileText },
    { key: 'interview', label: 'Interview', tone: 'from-violet-500 to-fuchsia-600', icon: MessageCircle },
    { key: 'offer',     label: 'Offer',     tone: 'from-amber-500 to-orange-600',  icon: Target },
    { key: 'hired',     label: 'Hired',     tone: 'from-emerald-500 to-green-600', icon: CheckCircle2 },
  ];

  if (role && !canView) {
    return (
      <div className="p-4 sm:p-6 lg:p-8 max-w-3xl mx-auto">
        <EmptyState icon={Lock} title="Recruitment is restricted" description="You don't have permission to view recruitment data." />
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-5 sm:space-y-6">
      <PageHeader
        eyebrow={t('recruitment.eyebrow')} title={t('recruitment.title')}
        description={t('recruitment.description')}
        icon={Briefcase} accent="violet"
        breadcrumbs={[{ label: 'HRMS', href: '/hrms/dashboard' }, { label: 'Recruitment' }]}
        actions={
          <>
            <LinkButton href="/hrms/recruitment/requisitions" variant="secondary" icon={FileText}>Requisitions</LinkButton>
            {canManageReqs && <LinkButton href="/hrms/recruitment/requisitions" variant="primary" icon={Plus}>New requisition</LinkButton>}
          </>
        }
      />

      {/* Error banner */}
      <AnimatePresence>
        {error && (
          <motion.div initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }}
            className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700 flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 flex-shrink-0 mt-0.5" />
            <div className="min-w-0 flex-1"><p className="font-bold">Could not load recruitment data</p><p className="text-rose-600">{error}</p></div>
            <Button variant="secondary" size="sm" onClick={() => void loadData()} icon={RefreshCw}>Retry</Button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {loading ? (
          Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-[112px] rounded-2xl" />)
        ) : (
          <>
            <StatCard label="Open requisitions" value={reqStats?.open ?? 0} icon={FileText} accent="violet"
              hint={`${reqStats?.urgent ?? 0} urgent · ${reqStats?.onHold ?? 0} on hold`} />
            <StatCard label="Active candidates" value={activeCands} icon={Users} accent="sky"
              hint={`${candStats?.hired ?? 0} hired · ${candStats?.rejected ?? 0} rejected`} />
            <StatCard label="Upcoming interviews" value={intStats?.upcoming ?? 0} icon={MessageCircle} accent="amber"
              hint={`${intStats?.thisWeek ?? 0} this week`} />
            <StatCard label="Conversion rate" value={`${convPct}%`} icon={TrendingUp} accent="emerald"
              hint={`${candStats?.hired ?? 0} of ${candStats?.total ?? 0}`} />
          </>
        )}
      </div>

      {/* Quick actions */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <QuickAction href="/hrms/recruitment/requisitions" icon={FileText} tone="bg-violet-500" label="Requisitions" sub={`${reqStats?.open ?? 0} open`} />
        <QuickAction href="/hrms/recruitment/candidates" icon={UserPlus} tone="bg-sky-500" label="Candidates" sub={`${activeCands} active`} />
        <QuickAction href="/hrms/recruitment/interviews" icon={MessageCircle} tone="bg-emerald-500" label="Interviews" sub={`${intStats?.upcoming ?? 0} upcoming`} />
        {canManageReqs && <QuickAction href="/hrms/recruitment/requisitions" icon={Plus} tone="bg-brand-500" label="New requisition" sub="Post a role" />}
      </div>

      {/* Needs attention */}
      {!loading && attentionCount > 0 && (
        <SectionCard
          title="Needs your attention"
          description="Urgent requisitions, candidates in offer stage, and upcoming interviews"
          actions={<Pill tone="rose" icon={AlertTriangle}>{attentionCount} item{attentionCount !== 1 ? 's' : ''}</Pill>}
        >
          <div className="space-y-2">
            {urgentReqs.map((r) => {
              const dl = daysLeft(r.targetCloseDate);
              return (
                <Link key={r.id} href="/hrms/recruitment/requisitions"
                  className="flex items-center gap-3 p-3 rounded-xl border border-rose-200/60 bg-rose-50/60 hover:shadow-sm hover:-translate-y-px transition-all">
                  <span className="w-8 h-8 rounded-lg bg-gradient-to-br from-rose-500 to-pink-600 flex items-center justify-center flex-shrink-0 shadow-sm"><Zap className="w-4 h-4 text-white" /></span>
                  <div className="min-w-0 flex-1 overflow-hidden">
                    <p className="text-sm font-bold text-stone-900 truncate">{r.title}</p>
                    <p className="text-[11px] text-stone-500 truncate">{r.code} · {r.departmentName} · {r.vacancies} vacancy{r.vacancies !== 1 ? 'ies' : ''}</p>
                  </div>
                  <Pill tone="rose">{dl !== null && dl < 0 ? `${Math.abs(dl)}d overdue` : dl !== null ? `${dl}d left` : 'Urgent'}</Pill>
                </Link>
              );
            })}
            {(candStats?.offer ?? 0) > 0 && (
              <Link href="/hrms/recruitment/candidates"
                className="flex items-center gap-3 p-3 rounded-xl border border-amber-200/60 bg-amber-50/60 hover:shadow-sm hover:-translate-y-px transition-all">
                <span className="w-8 h-8 rounded-lg bg-gradient-to-br from-amber-500 to-orange-600 flex items-center justify-center flex-shrink-0 shadow-sm"><Star className="w-4 h-4 text-white" /></span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-bold text-stone-900">{candStats!.offer} candidate{candStats!.offer !== 1 ? 's' : ''} in offer stage</p>
                  <p className="text-[11px] text-stone-500">Awaiting final decision — review and extend or decline</p>
                </div>
                <Pill tone="amber">Offer stage</Pill>
              </Link>
            )}
            {upcomingInts.map((i) => (
              <Link key={i.id} href="/hrms/recruitment/interviews"
                className="flex items-center gap-3 p-3 rounded-xl border border-sky-200/60 bg-sky-50/60 hover:shadow-sm hover:-translate-y-px transition-all">
                <span className="w-8 h-8 rounded-lg bg-gradient-to-br from-sky-500 to-indigo-600 flex items-center justify-center flex-shrink-0 shadow-sm"><Calendar className="w-4 h-4 text-white" /></span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-bold text-stone-900 truncate">{i.candidate ? `${i.candidate.firstName} ${i.candidate.lastName}` : '—'} · {prettyRound(i.round)}</p>
                  <p className="text-[11px] text-stone-500">{fmtDate(i.scheduledAt)} {fmtTime(i.scheduledAt)} · {i.mode}</p>
                </div>
                <Pill tone="sky">This week</Pill>
              </Link>
            ))}
          </div>
        </SectionCard>
      )}

      {/* Recent requisitions */}
      <SectionCard
        title="Recent requisitions"
        description="Latest open roles and their pipeline status"
        actions={<LinkButton href="/hrms/recruitment/requisitions" variant="secondary" size="sm" iconRight={ArrowRight}>View all</LinkButton>}
      >
        {loading ? (
          <div className="space-y-2">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-16 rounded-xl" />)}</div>
        ) : reqData.length === 0 ? (
          <EmptyState icon={FileText} title="No requisitions yet" description="Once HR creates requisitions they will appear here."
            action={canManageReqs ? <LinkButton href="/hrms/recruitment/requisitions" variant="primary" icon={Plus}>Create first requisition</LinkButton> : undefined} />
        ) : (
          <>
            {/* Desktop table */}
            <div className="hidden md:block overflow-x-auto scrollbar-thin scrollbar-thumb-stone-200 scrollbar-track-transparent">
              <div className="min-w-[640px]">
                <div className="grid grid-cols-[1.5fr_0.8fr_0.5fr_0.4fr_0.4fr_1fr_0.5fr] gap-2 px-4 py-3 border-b border-stone-200 bg-stone-50/60 text-[11px] font-bold uppercase tracking-wider text-stone-500">
                  <span>Requisition</span><span>Department</span><span>Status</span>
                  <span className="text-right">Vac.</span><span className="text-right">Filled</span>
                  <span>Pipeline</span><span className="text-right">Closing</span>
                </div>
                <ul>
                  {reqData.slice(0, 5).map((r, idx) => (
                    <motion.li key={r.id} layout initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ delay: idx * 0.03 }}
                      className="grid grid-cols-[1.5fr_0.8fr_0.5fr_0.4fr_0.4fr_1fr_0.5fr] gap-2 px-4 py-3 items-center border-b last:border-0 border-stone-100 hover:bg-stone-50/60 transition-colors">
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-stone-900 truncate">{r.title}</p>
                        <p className="text-[11px] text-stone-500 font-mono">{r.code}</p>
                      </div>
                      <div className="text-sm text-stone-700 truncate">{r.departmentName}</div>
                      <div><Pill tone={STATUS_TONE[r.status] ?? 'stone'}>{r.status.replace('_', ' ')}</Pill></div>
                      <div className="text-sm font-semibold text-stone-700 font-mono text-right">{r.vacancies}</div>
                      <div className="text-sm font-semibold text-stone-700 font-mono text-right">{r.filled}</div>
                      <div className="flex items-center gap-1 min-w-0 flex-wrap overflow-hidden">
                        <PipeBadge count={r.pipeline.applied} label="applied" tone="stone" />
                        <PipeBadge count={r.pipeline.screening} label="scr" tone="sky" />
                        <PipeBadge count={r.pipeline.interview} label="int" tone="violet" />
                        <PipeBadge count={r.pipeline.offer} label="offer" tone="amber" />
                        <PipeBadge count={r.pipeline.hired} label="hired" tone="emerald" />
                      </div>
                      <div className="text-right text-[11px] text-stone-500">{fmtDate(r.targetCloseDate)}</div>
                    </motion.li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Mobile cards */}
            <ul className="md:hidden divide-y divide-stone-100">
              {reqData.slice(0, 5).map((r) => (
                <li key={r.id} className="p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-bold text-stone-900 truncate">{r.title}</p>
                      <p className="text-[11px] text-stone-500 font-mono">{r.code}</p>
                    </div>
                    <Pill tone={STATUS_TONE[r.status] ?? 'stone'}>{r.status.replace('_', ' ')}</Pill>
                  </div>
                  <div className="mt-2 flex items-center gap-2 text-xs text-stone-600 min-w-0">
                    <span className="truncate">{r.departmentName}</span>
                    <span className="text-stone-300 flex-shrink-0">·</span>
                    <span className="flex items-center gap-1 min-w-0 truncate"><MapPin className="w-3 h-3 flex-shrink-0" />{r.location}</span>
                  </div>
                  <div className="mt-3 flex items-center justify-between">
                    <div className="flex items-center gap-1 flex-wrap">
                      <PipeBadge count={r.pipeline.applied} label="applied" tone="stone" />
                      <PipeBadge count={r.pipeline.screening} label="scr" tone="sky" />
                      <PipeBadge count={r.pipeline.interview} label="int" tone="violet" />
                      <PipeBadge count={r.pipeline.offer} label="offer" tone="amber" />
                      <PipeBadge count={r.pipeline.hired} label="hired" tone="emerald" />
                    </div>
                    <span className="text-[11px] text-stone-500 flex-shrink-0">{fmtDate(r.targetCloseDate)}</span>
                  </div>
                </li>
              ))}
            </ul>
          </>
        )}
      </SectionCard>

      {/* This week's interviews */}
      <SectionCard
        title="This week's interviews"
        description="Scheduled interviews in the next 7 days"
        actions={<LinkButton href="/hrms/recruitment/interviews" variant="secondary" size="sm" iconRight={ArrowRight}>View all</LinkButton>}
      >
        {loading ? (
          <div className="space-y-2">{Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-16 rounded-xl" />)}</div>
        ) : upcomingInts.length === 0 ? (
          <EmptyState icon={Calendar} title="No interviews this week" description="Scheduled interviews will appear here." />
        ) : (
          <ul className="divide-y divide-stone-100">
            {upcomingInts.map((i) => (
              <li key={i.id} className="flex items-center gap-3 px-4 py-3 hover:bg-stone-50/60 transition-colors">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-sky-500 to-indigo-600 flex items-center justify-center flex-shrink-0 shadow-sm">
                  <Calendar className="w-5 h-5 text-white" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-bold text-stone-900 truncate">{i.candidate ? `${i.candidate.firstName} ${i.candidate.lastName}` : '—'}</p>
                  <p className="text-[11px] text-stone-500">{prettyRound(i.round)} · {fmtDate(i.scheduledAt)} {fmtTime(i.scheduledAt)} · {i.mode}</p>
                </div>
                <Pill tone="sky">{i.requisition?.code ?? '—'}</Pill>
              </li>
            ))}
          </ul>
        )}
      </SectionCard>

      {/* Pipeline funnel */}
      <SectionCard
        title="Pipeline funnel"
        description="How candidates are progressing across stages"
        actions={
          loading ? <Skeleton className="h-6 w-20 rounded-full" />
            : !candStats || candStats.total === 0 ? <Pill tone="stone" icon={Clock}>No candidates yet</Pill>
            : <Pill tone="violet" icon={TrendingUp}>{convPct}% conversion</Pill>
        }
      >
        {loading ? (
          <div className="flex gap-3">{Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-[130px] flex-1 rounded-xl" />)}</div>
        ) : !candStats || candStats.total === 0 ? (
          <p className="text-sm text-stone-500">Once candidates are added they will appear in the pipeline.</p>
        ) : (
          <div ref={funnelRef} className="overflow-x-auto -mx-1 px-1 pb-1 select-none">
            <div className="flex items-stretch gap-0 min-w-[480px]">
              {stages.map((s, i) => {
                const count = candStats[s.key] ?? 0;
                const pct = candStats.total ? (count / candStats.total) * 100 : 0;
                const Icon = s.icon;
                return (
                  <div key={s.key} className="flex items-center flex-1 gap-0">
                    <motion.div initial={{ opacity: 0, scale: 0.94 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.2, delay: i * 0.07 }}
                      className="flex-1 rounded-xl bg-white border border-stone-200/80 p-4 shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all duration-200">
                      <div className={cx('w-9 h-9 rounded-xl bg-gradient-to-br text-white flex items-center justify-center shadow-sm', s.tone)}><Icon className="w-4 h-4" /></div>
                      <p className="mt-3 text-[10px] font-bold uppercase tracking-widest text-stone-400">{s.label}</p>
                      <p className="mt-0.5 text-3xl font-black text-stone-900 leading-none">{count}</p>
                      <p className="mt-0.5 text-[11px] text-stone-400">{pct.toFixed(0)}% of total</p>
                      <div className="mt-3 h-1.5 rounded-full bg-stone-100 overflow-hidden">
                        <motion.div className={cx('h-full rounded-full bg-gradient-to-r', s.tone)} initial={{ width: 0 }} animate={{ width: `${pct}%` }} transition={{ duration: 0.7, delay: 0.2 + i * 0.1, ease: 'easeOut' }} />
                      </div>
                    </motion.div>
                    {i < stages.length - 1 && (
                      <div className="w-8 flex items-center justify-center flex-shrink-0"><ChevronRight className="w-5 h-5 text-stone-300" /></div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </SectionCard>
    </div>
  );
}

// ─── Sub-components ──────────────────────────────────────────────────

function QuickAction({ href, icon: Icon, tone, label, sub }: { href: string; icon: typeof FileText; tone: string; label: string; sub: string }) {
  return (
    <Link href={href} className="group flex items-center gap-3 p-3 rounded-xl border border-stone-200/80 bg-white hover:bg-stone-50/80 hover:-translate-y-0.5 hover:shadow-sm transition-all">
      <div className={cx('w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 shadow-sm', tone)}>
        <Icon className="w-5 h-5 text-white" />
      </div>
      <div className="min-w-0 flex-1 overflow-hidden">
        <p className="text-sm font-bold text-stone-900 truncate">{label}</p>
        <p className="text-[11px] text-stone-500 truncate">{sub}</p>
      </div>
      <ArrowRight className="w-4 h-4 text-stone-300 group-hover:text-stone-500 group-hover:translate-x-0.5 transition-all ml-auto flex-shrink-0" />
    </Link>
  );
}

function PipeBadge({ count, label, tone }: { count: number; label: string; tone: 'stone' | 'sky' | 'violet' | 'amber' | 'emerald' }) {
  const active = count > 0;
  const tones: Record<string, string> = {
    stone:   active ? 'bg-stone-200 text-stone-800' : 'bg-stone-100 text-stone-500',
    sky:     active ? 'bg-sky-100 text-sky-800'     : 'bg-sky-50 text-sky-600',
    violet:  active ? 'bg-violet-100 text-violet-800' : 'bg-violet-50 text-violet-600',
    amber:   active ? 'bg-amber-100 text-amber-800'   : 'bg-amber-50 text-amber-600',
    emerald: active ? 'bg-emerald-100 text-emerald-800' : 'bg-emerald-50 text-emerald-600',
  };
  return (
    <span className={cx('inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[10px] font-bold', tones[tone])}>
      {count} {label}
    </span>
  );
}
