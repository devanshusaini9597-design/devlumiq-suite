'use client';

/**
 * Performance landing — live KPIs sourced from /api/hrms/performance,
 * /api/hrms/performance/goals and /api/hrms/performance/feedback.
 */

import { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Target, Award, Users, TrendingUp, Calendar, CheckCircle2, ArrowRight,
  Star, BarChart3, MessageSquare, Sparkles, AlertTriangle, Clock,
} from 'lucide-react';
import { hasHrmsPermission } from '@/lib/hrms-permissions';
import { HrmsRole } from '@/lib/hrms-db';
import {
  api, getActiveRole, getCurrentEmployeeId, fetchCurrentEmployee,
} from '@/lib/hrms-api';
import {
  PageHeader, SectionCard, StatCard, Pill, LinkButton, Skeleton, cx,
} from '@/components/hrms/ui';
import { useLocale } from '@/components/providers/LocaleProvider';

interface ReviewStats {
  total: number;
  statusBreakdown: { status: string; count: number }[];
  reviewTypeBreakdown: { type: string; count: number }[];
  cycleBreakdown: { cycle: string; count: number }[];
  ratingStats: { average: number; min: number; max: number };
  overdueReviews: number;
}
interface GoalStats {
  total: number;
  avgProgress: number;
  completed: number;
  atRisk: number;
  statusBreakdown: { status: string; count: number }[];
  categoryBreakdown: { category: string; count: number }[];
}
interface FeedbackStats {
  total: number;
  submitted: number;
  pending: number;
  anonymous: number;
  contributors: number;
}

interface ReviewStatsResp { stats?: ReviewStats; filters?: { reviewCycles?: string[] } }
interface GoalStatsResp   { stats?: GoalStats }
interface FeedbackStatsResp { stats?: FeedbackStats }

interface AtRiskGoalItem {
  id: string;
  title: string;
  status: string;
  progressPercentage: number;
  endDate?: string | null;
  category: string;
}
interface PendingFeedbackItem {
  id: string;
  fromEmployee: { firstName: string; lastName: string } | null;
  toEmployee:   { firstName: string; lastName: string } | null;
  relationship: string;
  status: string;
  anonymous: boolean;
}

const COMPLETED_STATUSES = new Set(['COMPLETED', 'CLOSED']);

export default function PerformanceLandingPage() {
  const { t } = useLocale();
  const [role, setRole] = useState<HrmsRole | null>(null);
  const [reviewStats, setReviewStats] = useState<ReviewStats | null>(null);
  const [goalStats, setGoalStats] = useState<GoalStats | null>(null);
  const [feedbackStats, setFeedbackStats] = useState<FeedbackStats | null>(null);
  const [activeCycle, setActiveCycle] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [atRiskGoals, setAtRiskGoals] = useState<AtRiskGoalItem[]>([]);
  const [pendingFeedbackItems, setPendingFeedbackItems] = useState<PendingFeedbackItem[]>([]);

  // Resolve role + ensure currentUserId is cached so role-scoped APIs work.
  useEffect(() => {
    if (typeof window === 'undefined') return;
    setRole(getActiveRole());
    if (!getCurrentEmployeeId()) {
      void fetchCurrentEmployee();
    }
  }, []);

  // Fetch live stats whenever role is known.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      setError(null);
      try {
        const [r, g, f, gItems, fItems] = await Promise.all([
          api.get<ReviewStatsResp>('/api/hrms/performance', {
            includeStats: 'true', limit: 1, page: 1,
          }),
          api.get<GoalStatsResp>('/api/hrms/performance/goals', {
            includeStats: 'true', limit: 1, page: 1,
          }),
          api.get<FeedbackStatsResp>('/api/hrms/performance/feedback', {
            includeStats: 'true', limit: 1, page: 1,
          }),
          // Real item lists for action-item section
          api.get<{ data: AtRiskGoalItem[] }>('/api/hrms/performance/goals', {
            status: 'ACTIVE', limit: 5, page: 1,
          }),
          api.get<{ data: PendingFeedbackItem[] }>('/api/hrms/performance/feedback', {
            status: 'PENDING', limit: 5, page: 1,
          }),
        ]);
        if (cancelled) return;
        setReviewStats(r.stats ?? null);
        setGoalStats(g.stats ?? null);
        setFeedbackStats(f.stats ?? null);
        const today = new Date();
        setAtRiskGoals((gItems.data ?? []).filter((gl) => gl.endDate && new Date(gl.endDate) < today));
        setPendingFeedbackItems(fItems.data ?? []);
        // Pick the most-active cycle as "current".
        const cycles = r.filters?.reviewCycles ?? [];
        setActiveCycle(cycles[0] ?? null);
      } catch (err) {
        if (!cancelled) setError((err as Error).message || 'Failed to load performance data');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [role]);

  const canConfigureCycles = hasHrmsPermission(role, 'CONFIGURE_REVIEW_CYCLES');
  const canViewReviews     = hasHrmsPermission(role, 'VIEW_PERFORMANCE_REVIEWS');

  // Derived metrics
  const reviewTotal      = reviewStats?.total ?? 0;
  const reviewsCompleted = (reviewStats?.statusBreakdown ?? [])
    .filter((s) => COMPLETED_STATUSES.has(s.status))
    .reduce((acc, s) => acc + s.count, 0);
  const reviewsActive    = reviewTotal - reviewsCompleted;
  const completionPct    = reviewTotal ? Math.round((reviewsCompleted / reviewTotal) * 100) : 0;
  const avgRating        = reviewStats?.ratingStats.average ?? 0;

  const goalTotal     = goalStats?.total ?? 0;
  const goalAvg       = goalStats?.avgProgress ?? 0;
  const goalsAtRisk   = goalStats?.atRisk ?? 0;
  const goalsDone     = goalStats?.completed ?? 0;

  const feedbackTotal     = feedbackStats?.total ?? 0;
  const feedbackPending   = feedbackStats?.pending ?? 0;
  const feedbackAnonymous = feedbackStats?.anonymous ?? 0;

  const cycleStats = useMemo(() => {
    const breakdown = reviewStats?.statusBreakdown ?? [];
    const byStatus = (s: string) => breakdown.find((b) => b.status === s)?.count ?? 0;
    return {
      selfReview:    byStatus('SELF_REVIEW') + byStatus('MANAGER_REVIEW') + byStatus('CALIBRATION') + byStatus('COMPLETED') + byStatus('CLOSED'),
      managerReview: byStatus('MANAGER_REVIEW') + byStatus('CALIBRATION') + byStatus('COMPLETED') + byStatus('CLOSED'),
      calibration:   byStatus('CALIBRATION') + byStatus('COMPLETED') + byStatus('CLOSED'),
    };
  }, [reviewStats]);

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-5 sm:space-y-6">
      <PageHeader
        eyebrow={t('performance.eyebrow')}
        title={t('performance.title')}
        description={t('performance.description')}
        icon={Award}
        accent="rose"
        breadcrumbs={[{ label: 'HRMS', href: '/hrms/dashboard' }, { label: 'Performance' }]}
        actions={
          canViewReviews ? (
            <LinkButton href="/hrms/performance/reviews" variant="primary" iconRight={ArrowRight}>
              Open reviews
            </LinkButton>
          ) : undefined
        }
      />

      {error && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 flex-shrink-0" />
          <div className="min-w-0">
            <p className="font-bold">Could not load performance data</p>
            <p className="text-rose-600">{error}</p>
          </div>
        </div>
      )}

      {/* KPI tiles */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {loading ? (
          Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-[112px] rounded-2xl" />)
        ) : (
          <>
            <StatCard
              label="Active reviews" value={reviewsActive} icon={Award} accent="rose"
              hint={`${reviewTotal} total · ${reviewStats?.overdueReviews ?? 0} overdue`}
            />
            <StatCard
              label="Goals tracked" value={goalTotal} icon={Target} accent="violet"
              hint={`${goalsDone} completed · ${goalsAtRisk} at risk`}
            />
            <StatCard
              label="Avg rating" value={avgRating ? avgRating.toFixed(1) : '—'} icon={Star} accent="amber"
              hint={avgRating ? 'Calibrated mean' : 'No ratings yet'}
            />
            <StatCard
              label="Completion" value={`${completionPct}%`} icon={TrendingUp} accent="emerald"
              hint={`${reviewsCompleted} of ${reviewTotal} cycles closed`}
            />
          </>
        )}
      </div>

      {/* Quick actions */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <ActionCard
          href="/hrms/performance/reviews"
          icon={Award}
          tone="from-rose-500 to-pink-600"
          title="Performance reviews"
          sub={`${reviewTotal} total · ${reviewsActive} in progress`}
          enabled={canViewReviews}
        />
        <ActionCard
          href="/hrms/performance/goals"
          icon={Target}
          tone="from-violet-500 to-fuchsia-600"
          title="Goals & OKRs"
          sub={`${goalTotal} tracked · ${goalAvg.toFixed(0)}% avg progress`}
        />
        <ActionCard
          href="/hrms/performance/feedback"
          icon={MessageSquare}
          tone="from-brand-500 to-teal-600"
          title="360° feedback"
          sub={`${feedbackTotal} total · ${feedbackPending} pending`}
        />
        {canConfigureCycles && (
          <ActionCard
            href="/hrms/performance/cycles"
            icon={Calendar}
            tone="from-sky-500 to-indigo-600"
            title="Review cycles"
            sub="Configure cycle cadence"
          />
        )}
      </div>

      {/* ── Needs your attention ─────────────────────────────────────── */}
      {!loading && (atRiskGoals.length > 0 || pendingFeedbackItems.length > 0) && (
        <SectionCard
          title="Needs your attention"
          description="Live action items scoped to your role — overdue goals and unreviewed feedback"
          actions={
            <Pill tone="rose" icon={AlertTriangle}>
              {atRiskGoals.length + pendingFeedbackItems.length} item{atRiskGoals.length + pendingFeedbackItems.length !== 1 ? 's' : ''}
            </Pill>
          }
        >
          <div className="space-y-2">
            {atRiskGoals.map((gl) => {
              const daysOver = gl.endDate
                ? Math.abs(Math.ceil((new Date(gl.endDate).getTime() - Date.now()) / 86400000))
                : null;
              return (
                <a key={gl.id} href="/hrms/performance/goals"
                  className="flex items-center gap-3 p-3 rounded-xl border border-amber-200/60 bg-amber-50/60 backdrop-blur-sm hover:shadow-sm hover:-translate-y-px transition-all">
                  <span className="w-8 h-8 rounded-lg bg-gradient-to-br from-amber-500 to-orange-600 flex items-center justify-center flex-shrink-0 shadow-sm">
                    <Target className="w-4 h-4 text-white" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold text-stone-900 truncate">{gl.title}</p>
                    <p className="text-[11px] text-stone-500">{gl.category} · {Math.round(gl.progressPercentage)}% complete</p>
                  </div>
                  <Pill tone="amber">{daysOver !== null ? `${daysOver}d overdue` : 'Overdue'}</Pill>
                </a>
              );
            })}
            {pendingFeedbackItems.map((fb) => (
              <a key={fb.id} href="/hrms/performance/feedback"
                className="flex items-center gap-3 p-3 rounded-xl border border-sky-200/60 bg-sky-50/60 backdrop-blur-sm hover:shadow-sm hover:-translate-y-px transition-all">
                <span className="w-8 h-8 rounded-lg bg-gradient-to-br from-sky-500 to-indigo-600 flex items-center justify-center flex-shrink-0 shadow-sm">
                  <MessageSquare className="w-4 h-4 text-white" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-bold text-stone-900 truncate">
                    {fb.anonymous
                      ? 'Anonymous feedback pending'
                      : `${fb.fromEmployee?.firstName ?? '?'} ${fb.fromEmployee?.lastName ?? ''} → ${fb.toEmployee?.firstName ?? '?'} ${fb.toEmployee?.lastName ?? ''}`}
                  </p>
                  <p className="text-[11px] text-stone-500">{prettyStatus(fb.relationship)} · Awaiting review</p>
                </div>
                <Pill tone="sky">Pending</Pill>
              </a>
            ))}
          </div>
        </SectionCard>
      )}

      {/* Active cycle progress */}
      <SectionCard
        title={activeCycle ? `Cycle · ${activeCycle}` : 'Cycle progress'}
        description={
          activeCycle
            ? `Live participation across the ${activeCycle} review cycle`
            : 'No active cycle yet — create one from the reviews page.'
        }
        actions={
          loading ? (
            <Skeleton className="h-6 w-20 rounded-full" />
          ) : reviewTotal === 0 ? (
            <Pill tone="stone" icon={Clock}>No reviews</Pill>
          ) : completionPct >= 100 ? (
            <Pill tone="emerald" icon={CheckCircle2}>Closed</Pill>
          ) : (
            <Pill tone="amber" icon={Clock}>In progress</Pill>
          )
        }
      >
        {loading ? (
          <div className="grid sm:grid-cols-3 gap-3 sm:gap-4">
            <Skeleton className="h-24 rounded-xl" />
            <Skeleton className="h-24 rounded-xl" />
            <Skeleton className="h-24 rounded-xl" />
          </div>
        ) : reviewTotal === 0 ? (
          <p className="text-sm text-stone-500">
            Once reviews are scheduled they will roll up here automatically.
          </p>
        ) : (
          <>
            <div className="grid sm:grid-cols-3 gap-3 sm:gap-4">
              <CycleStage
                label="Self reviews"
                count={cycleStats.selfReview}
                total={reviewTotal}
                tone="from-emerald-500 to-green-600"
                icon={CheckCircle2}
              />
              <CycleStage
                label="Manager reviews"
                count={cycleStats.managerReview}
                total={reviewTotal}
                tone="from-rose-500 to-pink-600"
                icon={Users}
              />
              <CycleStage
                label="Calibration"
                count={cycleStats.calibration}
                total={reviewTotal}
                tone="from-violet-500 to-fuchsia-600"
                icon={BarChart3}
              />
            </div>
            <div className="mt-5">
              <div className="flex items-center justify-between text-xs font-semibold text-stone-500">
                <span>Overall completion</span>
                <span className="font-mono text-stone-700">{completionPct}%</span>
              </div>
              <div className="mt-1.5 h-2 rounded-full bg-stone-100 overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${completionPct}%` }}
                  transition={{ duration: 0.8 }}
                  className="h-full rounded-full bg-gradient-to-r from-rose-500 via-amber-500 to-emerald-500"
                />
              </div>
            </div>
          </>
        )}
      </SectionCard>

      {/* Goals + Feedback dual */}
      <div className="grid lg:grid-cols-2 gap-4 sm:gap-6">
        <SectionCard
          title="Goals health"
          description="Status mix across all tracked goals"
          actions={
            loading ? (
              <Skeleton className="h-6 w-16 rounded-full" />
            ) : (
              <Pill tone={goalsAtRisk > 0 ? 'amber' : 'emerald'} icon={Sparkles}>
                {goalAvg.toFixed(0)}% avg
              </Pill>
            )
          }
        >
          {loading ? (
            <Skeleton className="h-32 rounded-xl" />
          ) : goalStats && goalStats.statusBreakdown.length > 0 ? (
            <ul className="space-y-3">
              {goalStats.statusBreakdown
                .sort((a, b) => b.count - a.count)
                .map((g) => {
                  const pct = goalTotal ? Math.round((g.count / goalTotal) * 100) : 0;
                  const tone =
                    g.status === 'COMPLETED' ? 'from-emerald-500 to-green-600' :
                    g.status === 'ACTIVE' ? 'from-violet-500 to-fuchsia-600' :
                    g.status === 'ON_HOLD' ? 'from-amber-500 to-orange-600' :
                    g.status === 'CANCELLED' ? 'from-rose-500 to-pink-600' :
                    'from-stone-400 to-stone-600';
                  return (
                    <li key={g.status}>
                      <div className="flex items-center justify-between text-xs font-semibold mb-1">
                        <span className="text-stone-700">{prettyStatus(g.status)}</span>
                        <span className="font-mono text-stone-500">
                          {g.count} · {pct}%
                        </span>
                      </div>
                      <div className="h-1.5 rounded-full bg-stone-100 overflow-hidden">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${pct}%` }}
                          transition={{ duration: 0.6 }}
                          className={cx('h-full rounded-full bg-gradient-to-r', tone)}
                        />
                      </div>
                    </li>
                  );
                })}
            </ul>
          ) : (
            <p className="text-sm text-stone-500">No goals tracked yet.</p>
          )}
        </SectionCard>

        <SectionCard
          title="Feedback pulse"
          description="360° feedback engagement across the org"
          actions={
            loading ? (
              <Skeleton className="h-6 w-16 rounded-full" />
            ) : (
              <Pill tone="brand" icon={MessageSquare}>
                {feedbackTotal} total
              </Pill>
            )
          }
        >
          {loading ? (
            <Skeleton className="h-32 rounded-xl" />
          ) : feedbackStats ? (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <MiniMetric label="Submitted"   value={feedbackStats.submitted}   tone="emerald" />
              <MiniMetric label="Pending"     value={feedbackStats.pending}     tone="amber" />
              <MiniMetric label="Anonymous"   value={feedbackAnonymous}         tone="violet" />
              <MiniMetric label="Contributors" value={feedbackStats.contributors} tone="sky" />
            </div>
          ) : (
            <p className="text-sm text-stone-500">No feedback captured yet.</p>
          )}
        </SectionCard>
      </div>
    </div>
  );
}

function ActionCard({
  href, icon: Icon, tone, title, sub, enabled = true,
}: { href: string; icon: typeof Target; tone: string; title: string; sub: string; enabled?: boolean }) {
  if (!enabled) return null;
  return (
    <a
      href={href}
      className="group relative overflow-hidden rounded-2xl border border-stone-200/50 bg-white/80 backdrop-blur-sm p-4 sm:p-5 shadow-sm hover:shadow-lg hover:-translate-y-0.5 hover:border-stone-300 transition-all duration-300"
    >
      <div className={cx('absolute -top-10 -right-10 w-28 h-28 rounded-full blur-2xl opacity-25 bg-gradient-to-br group-hover:opacity-40 transition-opacity duration-300', tone)} />
      <div className="relative flex items-start gap-3">
        <span className={cx('w-10 h-10 rounded-xl bg-gradient-to-br flex items-center justify-center shadow-sm flex-shrink-0', tone)}>
          <Icon className="w-5 h-5 text-white" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-bold text-stone-900 truncate">{title}</p>
          <p className="text-[11px] text-stone-500 truncate">{sub}</p>
        </div>
        <ArrowRight className="w-4 h-4 text-stone-400 group-hover:text-stone-700 group-hover:translate-x-0.5 transition-all" />
      </div>
    </a>
  );
}

function CycleStage({
  label, count, total, tone, icon: Icon,
}: { label: string; count: number; total: number; tone: string; icon: typeof CheckCircle2 }) {
  const pct = total ? Math.round((count / total) * 100) : 0;
  return (
    <div className="group rounded-xl border border-stone-200/50 bg-white/80 backdrop-blur-sm p-4 shadow-sm hover:shadow-md transition-all duration-200">
      <div className="flex items-center gap-2">
        <span className={cx('w-8 h-8 rounded-lg bg-gradient-to-br flex items-center justify-center shadow-sm', tone)}>
          <Icon className="w-4 h-4 text-white" />
        </span>
        <span className="text-sm font-bold text-stone-900">{label}</span>
      </div>
      <p className="mt-3 text-2xl font-extrabold text-stone-900 leading-none font-mono">{pct}%</p>
      <p className="text-[11px] text-stone-500 mt-0.5">{count} of {total} completed</p>
    </div>
  );
}

function MiniMetric({ label, value, tone }: { label: string; value: number; tone: 'emerald' | 'amber' | 'violet' | 'sky' }) {
  const tones: Record<typeof tone, string> = {
    emerald: 'bg-emerald-50 border-emerald-100 text-emerald-700',
    amber:   'bg-amber-50 border-amber-100 text-amber-700',
    violet:  'bg-violet-50 border-violet-100 text-violet-700',
    sky:     'bg-sky-50 border-sky-100 text-sky-700',
  };
  return (
    <div className={cx('rounded-xl border px-3 py-2.5 transition-all duration-200 hover:shadow-sm', tones[tone])}>
      <p className="text-[10px] font-bold uppercase tracking-wider opacity-80">{label}</p>
      <p className="text-xl font-extrabold font-mono leading-tight mt-0.5">{value}</p>
    </div>
  );
}

function prettyStatus(s: string) {
  return s
    .split('_')
    .map((p) => p.charAt(0) + p.slice(1).toLowerCase())
    .join(' ');
}
