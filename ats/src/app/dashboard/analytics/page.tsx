'use client';

import { useEffect, useState, useCallback, useMemo } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { motion } from 'framer-motion';
import {
  BarChart3,
  Users,
  Target,
  Clock,
  TrendingUp,
  Activity,
  Briefcase,
  CheckCircle2,
  RefreshCw,
  Video,
  FileCheck,
  Download,
  Shield,
  Loader2,
  ArrowUpRight,
  ArrowDownRight,
} from 'lucide-react';
import PageHeader from '@/components/ui/PageHeader';
import PageShell from '@/components/ui/PageShell';
import { PremiumSelect } from '@/components/ui/PremiumSelect';
import { useLocale } from '@/components/providers/LocaleProvider';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/components/ui/Toast';
import { PageTour, type PageTourStep } from '@/components/dashboard/PageTour';

const WeeklyChart = dynamic(
  () => import('@/components/charts/DashboardCharts').then((m) => m.WeeklyChart),
  { ssr: false, loading: () => <ChartSkeleton /> },
);
const PipelineDoughnut = dynamic(
  () => import('@/components/charts/DashboardCharts').then((m) => m.PipelineDoughnut),
  { ssr: false, loading: () => <ChartSkeleton /> },
);
const MonthlyTrendChart = dynamic(
  () => import('@/components/charts/DashboardCharts').then((m) => m.MonthlyTrendChart),
  { ssr: false, loading: () => <ChartSkeleton /> },
);
const FunnelChart = dynamic(
  () => import('@/components/charts/DashboardCharts').then((m) => m.FunnelChart),
  { ssr: false, loading: () => <ChartSkeleton height="h-[200px]" /> },
);
const HorizontalRankChart = dynamic(
  () => import('@/components/charts/DashboardCharts').then((m) => m.HorizontalRankChart),
  { ssr: false, loading: () => <ChartSkeleton height="h-[200px]" /> },
);
const SourceDoughnut = dynamic(
  () => import('@/components/charts/DashboardCharts').then((m) => m.SourceDoughnut),
  { ssr: false, loading: () => <ChartSkeleton height="h-[200px]" /> },
);

function ChartSkeleton({ height = 'h-[220px] sm:h-[260px]' }: { height?: string }) {
  return <div className={`${height} w-full rounded-xl bg-stone-50 animate-pulse border border-stone-100`} />;
}

type AnalyticsPayload = {
  period: string;
  generatedAt?: string;
  stats: {
    totalApplicants: number;
    totalCandidates: number;
    hires: number;
    avgTimeToHire: number;
    conversionRate: number;
    interviews: number;
    offersSent: number;
    offerAcceptanceRate: number;
    conversionRates: { stage: string; conversionRate: number }[];
    topSources: { source: string; applicants: number; hires: number }[];
    deltas?: {
      applicants: number | null;
      hires: number | null;
      conversionRate: number | null;
      interviews: number | null;
      candidates?: number | null;
      offers?: number | null;
    };
  };
  funnel: { stage: string; count: number }[];
  pipeline?: { stage: string; count: number }[];
  topPositions: { position: string; count: number }[];
  dailyTrend: { date: string; count: number }[];
  volumeTrend?: { month: string; applicants: number; hires: number }[];
  jobs: { id: string; title: string }[];
};

const EMPTY_STATS: AnalyticsPayload['stats'] = {
  totalApplicants: 0,
  totalCandidates: 0,
  hires: 0,
  avgTimeToHire: 0,
  conversionRate: 0,
  interviews: 0,
  offersSent: 0,
  offerAcceptanceRate: 0,
  conversionRates: [],
  topSources: [],
  deltas: {
    applicants: null,
    hires: null,
    conversionRate: null,
    interviews: null,
    candidates: null,
    offers: null,
  },
};

const PERIODS = [
  { id: '7d', label: '7 days' },
  { id: '30d', label: '30 days' },
  { id: '90d', label: '90 days' },
  { id: '1y', label: '1 year' },
];

const TOUR_STEPS: PageTourStep[] = [
  {
    id: 'header',
    title: 'Hiring analytics',
    body: 'Monitor applicants, hires, conversion, and time-to-hire for any date range or role. Metrics refresh from live pipeline data.',
    target: '[data-tour="an-header"]',
  },
  {
    id: 'kpis',
    title: 'Key performance indicators',
    body: 'Primary hiring KPIs with period-over-period change. Open any card to jump into candidates or reports.',
    target: '[data-tour="an-kpis"]',
  },
  {
    id: 'secondary',
    title: 'Operational metrics',
    body: 'Interviews, offers, acceptance rate, and new candidates for the selected period.',
    target: '[data-tour="an-secondary"]',
  },
  {
    id: 'charts',
    title: 'Volume and pipeline',
    body: 'Application volume and stage distribution update when you change the period or job filter.',
    target: '[data-tour="an-charts-1"]',
  },
  {
    id: 'funnel',
    title: 'Trend and funnel',
    body: 'Compare applicants versus hires over time, and review cumulative funnel conversion between stages.',
    target: '[data-tour="an-charts-2"]',
  },
  {
    id: 'sources',
    title: 'Roles and sources',
    body: 'See which positions attract volume and which sources deliver applicants into the pipeline.',
    target: '[data-tour="an-charts-3"]',
  },
];

function DeltaBadge({ value }: { value: number | null | undefined }) {
  if (value === null || value === undefined) {
    return <span className="text-[10px] font-medium text-stone-400">vs prior</span>;
  }
  const up = value >= 0;
  const Icon = up ? ArrowUpRight : ArrowDownRight;
  return (
    <span
      className={`inline-flex items-center gap-0.5 text-[10px] font-bold tabular-nums ${
        up ? 'text-emerald-600' : 'text-red-600'
      }`}
    >
      <Icon className="w-3 h-3" />
      {up ? '+' : ''}
      {value}%
    </span>
  );
}

function normalizePayload(raw: unknown): AnalyticsPayload | null {
  if (!raw || typeof raw !== 'object') return null;
  const p = raw as Partial<AnalyticsPayload>;
  return {
    period: typeof p.period === 'string' ? p.period : '30d',
    generatedAt: p.generatedAt,
    stats: { ...EMPTY_STATS, ...(p.stats || {}) },
    funnel: Array.isArray(p.funnel) ? p.funnel : [],
    pipeline: Array.isArray(p.pipeline) ? p.pipeline : undefined,
    topPositions: Array.isArray(p.topPositions) ? p.topPositions : [],
    dailyTrend: Array.isArray(p.dailyTrend) ? p.dailyTrend : [],
    volumeTrend: Array.isArray(p.volumeTrend) ? p.volumeTrend : [],
    jobs: Array.isArray(p.jobs) ? p.jobs : [],
  };
}

export default function AnalyticsPage() {
  const { t } = useLocale();
  const toast = useToast();
  const { hasPermission, loading: authLoading } = useAuth();
  const canView = hasPermission('VIEW_ANALYTICS');

  const [data, setData] = useState<AnalyticsPayload | null>(null);
  const [period, setPeriod] = useState('30d');
  const [jobId, setJobId] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [clientReady, setClientReady] = useState(false);

  useEffect(() => {
    setClientReady(true);
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams({ period });
      if (jobId) params.set('jobId', jobId);
      const res = await fetch(`/api/analytics/dashboard?${params}`, {
        credentials: 'include',
        cache: 'no-store',
      });
      const payload = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(payload.error || 'Failed to load analytics');
      }
      const normalized = normalizePayload(payload);
      if (!normalized) throw new Error('Invalid analytics response');
      setData(normalized);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not load analytics');
      setData(null);
    } finally {
      setLoading(false);
    }
  }, [period, jobId]);

  useEffect(() => {
    if (canView) void load();
    else setLoading(false);
  }, [load, canView]);

  const jobOptions = useMemo(
    () => (data?.jobs ?? []).map((j) => ({ value: j.id, label: j.title })),
    [data?.jobs],
  );

  const exportCsv = () => {
    if (!data) return;
    try {
      const rows: string[][] = [
        ['Metric', 'Value', 'Period'],
        ['Applicants', String(data.stats.totalApplicants), data.period],
        ['Hires', String(data.stats.hires), data.period],
        ['Conversion %', String(data.stats.conversionRate), data.period],
        ['Avg time to hire (days)', String(data.stats.avgTimeToHire), data.period],
        ['Interviews', String(data.stats.interviews), data.period],
        ['Offers sent', String(data.stats.offersSent), data.period],
        ['Offer accept %', String(data.stats.offerAcceptanceRate), data.period],
        ['New candidates', String(data.stats.totalCandidates), data.period],
        [],
        ['Funnel stage', 'Reached'],
        ...data.funnel.map((f) => [f.stage, String(f.count)]),
        [],
        ['Top position', 'Applicants'],
        ...data.topPositions.map((p) => [p.position, String(p.count)]),
        [],
        ['Source', 'Applicants', 'Hires'],
        ...data.stats.topSources.map((s) => [s.source, String(s.applicants), String(s.hires)]),
      ];
      const csv = rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n');
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `analytics-${data.period}-${new Date().toISOString().slice(0, 10)}.csv`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success('Export ready', 'Analytics CSV downloaded.');
    } catch {
      toast.error('Export failed', 'Could not generate CSV.');
    }
  };

  if (authLoading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh] text-stone-500 gap-2">
        <Loader2 className="w-5 h-5 animate-spin" />
        <span className="text-sm">Loading…</span>
      </div>
    );
  }

  if (!canView) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4 text-center px-4">
        <div className="p-4 bg-red-50 rounded-2xl border border-red-100">
          <Shield className="w-8 h-8 text-red-400" />
        </div>
        <h2 className="text-lg font-bold text-stone-900">Access restricted</h2>
        <p className="text-stone-500 text-sm max-w-sm">
          Analytics requires view permission. Contact your organisation admin if you need access.
        </p>
      </div>
    );
  }

  if (loading && !data) {
    return (
      <div className="space-y-5 animate-pulse">
        <div className="h-10 w-48 rounded-xl bg-stone-200" />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-32 rounded-2xl bg-stone-100" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="h-64 rounded-2xl bg-stone-100" />
          <div className="h-64 rounded-2xl bg-stone-100" />
        </div>
      </div>
    );
  }

  if (error && !data) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[50vh] gap-4 px-4">
        <p className="text-stone-600 font-medium text-center max-w-md">{error}</p>
        <button
          type="button"
          onClick={() => void load()}
          className="px-4 py-2 rounded-xl bg-brand-600 text-white text-sm font-semibold flex items-center gap-2"
        >
          <RefreshCw className="w-4 h-4" /> Retry
        </button>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="flex items-center justify-center min-h-[40vh] text-stone-500 text-sm">
        No analytics data available.
      </div>
    );
  }

  const stats = data.stats || EMPTY_STATS;
  const pipeline = (data.pipeline?.length ? data.pipeline : data.funnel) || [];
  const dailyTrend = data.dailyTrend || [];
  const volumeTrend =
    data.volumeTrend && data.volumeTrend.length > 0
      ? data.volumeTrend
      : dailyTrend.map((x) => ({ month: x.date, applicants: x.count, hires: 0 }));

  const statCards = [
    {
      label: 'Applicants',
      value: String(stats.totalApplicants ?? 0),
      icon: Users,
      href: '/dashboard/candidates',
      delta: stats.deltas?.applicants,
      gradient: 'bg-gradient-to-br from-blue-50 to-indigo-100',
      blob: 'bg-indigo-300',
      iconBg: 'bg-blue-100',
      iconColor: 'text-blue-600',
    },
    {
      label: 'Hires',
      value: String(stats.hires ?? 0),
      icon: CheckCircle2,
      href: '/dashboard/candidates',
      delta: stats.deltas?.hires,
      gradient: 'bg-gradient-to-br from-teal-50 to-emerald-100',
      blob: 'bg-teal-200',
      iconBg: 'bg-teal-100',
      iconColor: 'text-teal-600',
    },
    {
      label: 'Conversion',
      value: `${stats.conversionRate ?? 0}%`,
      icon: Target,
      href: '/dashboard/reports',
      delta: stats.deltas?.conversionRate,
      gradient: 'bg-gradient-to-br from-violet-50 to-purple-100',
      blob: 'bg-violet-200',
      iconBg: 'bg-violet-100',
      iconColor: 'text-violet-600',
    },
    {
      label: 'Avg Time to Hire',
      value: stats.avgTimeToHire ? `${stats.avgTimeToHire}d` : '—',
      icon: Clock,
      href: '/dashboard/reports',
      delta: null as number | null,
      gradient: 'bg-gradient-to-br from-amber-50 to-orange-100',
      blob: 'bg-amber-200',
      iconBg: 'bg-amber-100',
      iconColor: 'text-amber-600',
    },
  ];

  return (
    <PageShell>
      {clientReady && (
        <PageTour steps={TOUR_STEPS} storageKey="ats-analytics-tour-seen-v1" buttonLabel="Analytics guide" />
      )}

      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.22 }}
        className="space-y-5"
      >
        <div
          data-tour="an-header"
          className="flex flex-col lg:flex-row lg:items-end justify-between gap-4"
        >
          <PageHeader icon={BarChart3} title={t('analytics.title')} subtitle={t('analytics.subtitle')} />
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1 p-1 rounded-xl bg-stone-100 border border-stone-200">
              {PERIODS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setPeriod(p.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                    period === p.id
                      ? 'bg-white text-brand-700 shadow-sm'
                      : 'text-stone-500 hover:text-stone-800'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
            {jobOptions.length > 0 && (
              <div className="w-[180px]">
                <PremiumSelect
                  value={jobId}
                  onChange={setJobId}
                  options={jobOptions}
                  allowEmpty
                  emptyLabel="All roles"
                  placeholder="All roles"
                />
              </div>
            )}
            <button
              type="button"
              onClick={exportCsv}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-stone-200 bg-white text-stone-600 text-xs font-semibold hover:bg-stone-50"
            >
              <Download className="w-3.5 h-3.5" />
              Export
            </button>
            <button
              type="button"
              onClick={() => void load()}
              disabled={loading}
              className="p-2 rounded-xl border border-stone-200 bg-white text-stone-500 hover:bg-stone-50 disabled:opacity-50"
              title="Refresh"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {error && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
            {error}
          </div>
        )}

        <div data-tour="an-kpis" className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          {statCards.map((s, i) => {
            const Icon = s.icon;
            return (
              <Link key={s.label} href={s.href} className="block min-w-0">
                <motion.div
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.06 }}
                  whileHover={{ y: -3, scale: 1.01 }}
                  className={`relative overflow-hidden rounded-2xl p-4 sm:p-5 ${s.gradient} cursor-pointer transition-all h-full`}
                >
                  <div
                    className={`absolute -top-6 -right-6 w-28 h-28 rounded-full ${s.blob} opacity-35 blur-sm pointer-events-none`}
                  />
                  <div
                    className={`relative w-9 h-9 sm:w-10 sm:h-10 rounded-xl ${s.iconBg} flex items-center justify-center mb-2 sm:mb-3 shadow-sm`}
                  >
                    <Icon className={`w-4 h-4 sm:w-5 sm:h-5 ${s.iconColor}`} />
                  </div>
                  <p className="text-xl sm:text-2xl font-extrabold text-stone-800 tabular-nums tracking-tight leading-none">
                    {s.value}
                  </p>
                  <div className="flex items-center justify-between gap-2 mt-1">
                    <p className="text-[11px] sm:text-sm font-medium text-stone-500 leading-tight">
                      {s.label}
                    </p>
                    <DeltaBadge value={s.delta} />
                  </div>
                </motion.div>
              </Link>
            );
          })}
        </div>

        <div data-tour="an-secondary" className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {[
            {
              label: 'Interviews',
              value: stats.interviews ?? 0,
              icon: Video,
              href: '/dashboard/calendar',
              delta: stats.deltas?.interviews,
            },
            {
              label: 'Offers Sent',
              value: stats.offersSent ?? 0,
              icon: FileCheck,
              href: '/dashboard/premium/offers',
              delta: stats.deltas?.offers,
            },
            {
              label: 'Offer Accept %',
              value: `${stats.offerAcceptanceRate ?? 0}%`,
              icon: TrendingUp,
              href: '/dashboard/premium/offers',
              delta: null as number | null,
            },
            {
              label: 'New Candidates',
              value: stats.totalCandidates ?? 0,
              icon: Activity,
              href: '/dashboard/candidates',
              delta: stats.deltas?.candidates,
            },
          ].map((k) => {
            const Icon = k.icon;
            return (
              <Link
                key={k.label}
                href={k.href}
                className="rounded-2xl border border-stone-200/80 bg-white p-4 flex items-center gap-3 hover:border-brand-200 hover:shadow-sm transition-all"
              >
                <div className="w-9 h-9 rounded-xl bg-stone-50 flex items-center justify-center">
                  <Icon className="w-4 h-4 text-stone-600" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-lg font-bold text-stone-900 tabular-nums">{k.value}</p>
                    <DeltaBadge value={k.delta} />
                  </div>
                  <p className="text-xs text-stone-500">{k.label}</p>
                </div>
              </Link>
            );
          })}
        </div>

        <div data-tour="an-charts-1" className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-5">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            className="rounded-2xl border border-stone-200/80 bg-white p-5 sm:p-6 shadow-[var(--shadow-card)]"
          >
            <div className="flex items-center gap-2.5 mb-5">
              <div className="w-9 h-9 rounded-xl bg-brand-50 flex items-center justify-center">
                <BarChart3 className="w-4 h-4 text-brand-600" />
              </div>
              <h2 className="text-base font-bold text-stone-900">Application Volume</h2>
            </div>
            <WeeklyChart dailySubmissions={dailyTrend} />
          </motion.div>
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            className="rounded-2xl border border-stone-200/80 bg-white p-5 sm:p-6 shadow-[var(--shadow-card)]"
          >
            <div className="flex items-center gap-2.5 mb-5">
              <div className="w-9 h-9 rounded-xl bg-violet-50 flex items-center justify-center">
                <Target className="w-4 h-4 text-violet-600" />
              </div>
              <h2 className="text-base font-bold text-stone-900">Pipeline Distribution</h2>
            </div>
            <PipelineDoughnut pipeline={pipeline} />
          </motion.div>
        </div>

        <div data-tour="an-charts-2" className="grid grid-cols-1 xl:grid-cols-3 gap-4 sm:gap-5">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            className="xl:col-span-2 rounded-2xl border border-stone-200/80 bg-white p-5 sm:p-6 shadow-[var(--shadow-card)]"
          >
            <div className="flex items-center gap-2.5 mb-5">
              <div className="w-9 h-9 rounded-xl bg-teal-50 flex items-center justify-center">
                <TrendingUp className="w-4 h-4 text-teal-600" />
              </div>
              <h2 className="text-base font-bold text-stone-900">Volume Trend</h2>
            </div>
            <MonthlyTrendChart monthlyTrend={volumeTrend} />
          </motion.div>
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            className="rounded-2xl border border-stone-200/80 bg-white p-5 sm:p-6 shadow-[var(--shadow-card)]"
          >
            <div className="flex items-center gap-2.5 mb-5">
              <div className="w-9 h-9 rounded-xl bg-amber-50 flex items-center justify-center">
                <Activity className="w-4 h-4 text-amber-600" />
              </div>
              <h2 className="text-base font-bold text-stone-900">Hiring Funnel</h2>
            </div>
            <FunnelChart funnel={data.funnel || []} />
            {(stats.conversionRates?.length ?? 0) > 0 && (
              <div className="mt-4 pt-3 border-t border-stone-100 space-y-1.5">
                {stats.conversionRates.map((c) => (
                  <div key={c.stage} className="flex justify-between text-xs">
                    <span className="text-stone-500">{c.stage} pass-through</span>
                    <span className="font-bold text-stone-800">{c.conversionRate}%</span>
                  </div>
                ))}
              </div>
            )}
          </motion.div>
        </div>

        <div data-tour="an-charts-3" className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            className="rounded-2xl border border-stone-200/80 bg-white p-5 sm:p-6 shadow-[var(--shadow-card)]"
          >
            <div className="flex items-center gap-2.5 mb-5">
              <div className="w-9 h-9 rounded-xl bg-blue-50 flex items-center justify-center">
                <Briefcase className="w-4 h-4 text-blue-600" />
              </div>
              <h2 className="text-base font-bold text-stone-900">{t('analytics.topPositions')}</h2>
            </div>
            <HorizontalRankChart
              items={(data.topPositions ?? []).map((p) => ({ label: p.position, count: p.count }))}
              color="#0d9488"
              emptyLabel="No positions data yet"
            />
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            className="rounded-2xl border border-stone-200/80 bg-white p-5 sm:p-6 shadow-[var(--shadow-card)]"
          >
            <div className="flex items-center gap-2.5 mb-5">
              <div className="w-9 h-9 rounded-xl bg-emerald-50 flex items-center justify-center">
                <TrendingUp className="w-4 h-4 text-emerald-600" />
              </div>
              <h2 className="text-base font-bold text-stone-900">{t('analytics.topSources')}</h2>
            </div>
            <SourceDoughnut
              sources={(stats.topSources ?? []).map((s) => ({
                source: s.source,
                count: s.applicants,
              }))}
            />
          </motion.div>
        </div>
      </motion.div>
    </PageShell>
  );
}
