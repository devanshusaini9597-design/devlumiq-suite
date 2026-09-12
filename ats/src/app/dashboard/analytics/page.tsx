'use client';

import { useEffect, useState, useCallback } from 'react';
import { motion } from 'framer-motion';
import {
  BarChart3, Users, Target, Clock, TrendingUp,
  Activity, Briefcase, CheckCircle2, RefreshCw, Video, FileCheck
} from 'lucide-react';
import PageHeader from '@/components/ui/PageHeader';
import { useLocale } from '@/components/providers/LocaleProvider';
import {
  WeeklyChart,
  PipelineDoughnut,
  MonthlyTrendChart,
  FunnelChart,
  HorizontalRankChart,
  SourceDoughnut,
} from '@/components/charts/DashboardCharts';

type AnalyticsPayload = {
  period: string;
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
  };
  funnel: { stage: string; count: number }[];
  topPositions: { position: string; count: number }[];
  dailyTrend: { date: string; count: number }[];
  jobs: { id: string; title: string }[];
};

const PERIODS = [
  { id: '7d', label: '7 days' },
  { id: '30d', label: '30 days' },
  { id: '90d', label: '90 days' },
  { id: '1y', label: '1 year' },
];

export default function AnalyticsPage() {
  const { t } = useLocale();
  const [data, setData] = useState<AnalyticsPayload | null>(null);
  const [period, setPeriod] = useState('30d');
  const [jobId, setJobId] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(false);
    try {
      const params = new URLSearchParams({ period });
      if (jobId) params.set('jobId', jobId);
      const res = await fetch(`/api/analytics/dashboard?${params}`, {
        credentials: 'include',
        cache: 'no-store',
      });
      if (!res.ok) {
        // Fallback to summary if analytics module gated
        const sum = await fetch('/api/dashboard/summary', { credentials: 'include', cache: 'no-store' });
        if (!sum.ok) throw new Error('Failed');
        const s = await sum.json();
        setData({
          period,
          stats: {
            totalApplicants: s.activeApplications ?? s.totalCandidates ?? 0,
            totalCandidates: s.totalCandidates ?? 0,
            hires: s.thisMonthHires ?? 0,
            avgTimeToHire: s.avgTimeToHire ?? 0,
            conversionRate: s.conversionRate ?? 0,
            interviews: s.interviewsThisWeek ?? 0,
            offersSent: s.offersSent ?? 0,
            offerAcceptanceRate: s.offerAcceptanceRate ?? 0,
            conversionRates: s.funnelConversions?.map((f: { from: string; rate: number }) => ({
              stage: f.from,
              conversionRate: f.rate,
            })) ?? [],
            topSources: (s.topSources ?? []).map((x: { source: string; count: number }) => ({
              source: x.source,
              applicants: x.count,
              hires: 0,
            })),
          },
          funnel: s.funnel ?? s.pipeline ?? [],
          topPositions: s.topPositions ?? [],
          dailyTrend: s.dailySubmissions ?? [],
          jobs: [],
        });
      } else {
        setData(await res.json());
      }
    } catch {
      setError(true);
      setData(null);
    } finally {
      setLoading(false);
    }
  }, [period, jobId]);

  useEffect(() => { load(); }, [load]);

  if (loading && !data) {
    return (
      <div className="space-y-5 animate-pulse">
        <div className="h-10 w-48 rounded-xl bg-stone-200" />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => <div key={i} className="h-32 rounded-2xl bg-stone-100" />)}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="h-64 rounded-2xl bg-stone-100" /><div className="h-64 rounded-2xl bg-stone-100" />
        </div>
      </div>
    );
  }

  if (error && !data) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[50vh] gap-4">
        <p className="text-stone-600 font-medium">Could not load analytics</p>
        <button onClick={load} className="px-4 py-2 rounded-xl bg-brand-600 text-white text-sm font-semibold flex items-center gap-2">
          <RefreshCw className="w-4 h-4" /> Retry
        </button>
      </div>
    );
  }

  const d = data!;
  const stats = d.stats;

  const monthlyFromDaily = d.dailyTrend.length > 0
    ? undefined
    : undefined;

  // Build a simple 6-point series from dailyTrend buckets if needed for line chart
  const trendForLine = (() => {
    if (!d.dailyTrend?.length) return [];
    const chunk = Math.max(1, Math.ceil(d.dailyTrend.length / 6));
    const out: { month: string; applicants: number; hires: number }[] = [];
    for (let i = 0; i < d.dailyTrend.length; i += chunk) {
      const slice = d.dailyTrend.slice(i, i + chunk);
      out.push({
        month: slice[0]?.date ?? '',
        applicants: slice.reduce((s, x) => s + x.count, 0),
        hires: 0,
      });
    }
    return out.slice(0, 6);
  })();

  const statCards = [
    { label: 'Applicants', value: String(stats.totalApplicants), icon: Users, trend: null as number | null, gradient: 'bg-gradient-to-br from-blue-50 to-indigo-100', blob: 'bg-indigo-300', iconBg: 'bg-blue-100', iconColor: 'text-blue-600' },
    { label: 'Hires', value: String(stats.hires), icon: CheckCircle2, trend: null, gradient: 'bg-gradient-to-br from-teal-50 to-emerald-100', blob: 'bg-teal-200', iconBg: 'bg-teal-100', iconColor: 'text-teal-600' },
    { label: 'Conversion', value: `${stats.conversionRate}%`, icon: Target, trend: null, gradient: 'bg-gradient-to-br from-violet-50 to-purple-100', blob: 'bg-violet-200', iconBg: 'bg-violet-100', iconColor: 'text-violet-600' },
    { label: 'Avg Time to Hire', value: stats.avgTimeToHire ? `${stats.avgTimeToHire}d` : '—', icon: Clock, trend: null, gradient: 'bg-gradient-to-br from-amber-50 to-orange-100', blob: 'bg-amber-200', iconBg: 'bg-amber-100', iconColor: 'text-amber-600' },
  ];

  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.22 }} className="space-y-5">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <PageHeader icon={BarChart3} title={t('analytics.title')} subtitle={t('analytics.subtitle')} />
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 p-1 rounded-xl bg-stone-100 border border-stone-200">
            {PERIODS.map((p) => (
              <button
                key={p.id}
                onClick={() => setPeriod(p.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  period === p.id ? 'bg-white text-brand-700 shadow-sm' : 'text-stone-500 hover:text-stone-800'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
          {d.jobs.length > 0 && (
            <select
              value={jobId}
              onChange={(e) => setJobId(e.target.value)}
              className="text-xs font-medium rounded-xl border border-stone-200 bg-white px-3 py-2 text-stone-700"
            >
              <option value="">All jobs</option>
              {d.jobs.map((j) => (
                <option key={j.id} value={j.id}>{j.title}</option>
              ))}
            </select>
          )}
          <button
            onClick={load}
            disabled={loading}
            className="p-2 rounded-xl border border-stone-200 bg-white text-stone-500 hover:bg-stone-50 disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {statCards.map((s, i) => {
          const Icon = s.icon;
          return (
            <motion.div key={s.label} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.06 }}
              className={`relative overflow-hidden rounded-2xl p-4 sm:p-5 ${s.gradient}`}>
              <div className={`absolute -top-6 -right-6 w-28 h-28 rounded-full ${s.blob} opacity-35 blur-sm pointer-events-none`} />
              <div className={`relative w-9 h-9 sm:w-10 sm:h-10 rounded-xl ${s.iconBg} flex items-center justify-center mb-2 sm:mb-3 shadow-sm`}>
                <Icon className={`w-4 h-4 sm:w-5 sm:h-5 ${s.iconColor}`} />
              </div>
              <p className="text-xl sm:text-2xl font-extrabold text-stone-800 tabular-nums tracking-tight leading-none">{s.value}</p>
              <p className="text-[11px] sm:text-sm font-medium text-stone-500 mt-0.5 leading-tight">{s.label}</p>
            </motion.div>
          );
        })}
      </div>

      {/* Secondary KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          { label: 'Interviews', value: stats.interviews, icon: Video },
          { label: 'Offers Sent', value: stats.offersSent, icon: FileCheck },
          { label: 'Offer Accept %', value: `${stats.offerAcceptanceRate}%`, icon: TrendingUp },
          { label: 'New Candidates', value: stats.totalCandidates, icon: Activity },
        ].map((k) => {
          const Icon = k.icon;
          return (
            <div key={k.label} className="rounded-2xl border border-stone-200/80 bg-white p-4 flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-stone-50 flex items-center justify-center">
                <Icon className="w-4 h-4 text-stone-600" />
              </div>
              <div>
                <p className="text-lg font-bold text-stone-900 tabular-nums">{k.value}</p>
                <p className="text-xs text-stone-500">{k.label}</p>
              </div>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-5">
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
          className="rounded-2xl border border-stone-200/80 bg-white p-5 sm:p-6 shadow-[var(--shadow-card)]">
          <div className="flex items-center gap-2.5 mb-5">
            <div className="w-9 h-9 rounded-xl bg-brand-50 flex items-center justify-center"><BarChart3 className="w-4 h-4 text-brand-600" /></div>
            <h2 className="text-base font-bold text-stone-900">Application Volume</h2>
          </div>
          <WeeklyChart dailySubmissions={d.dailyTrend} />
        </motion.div>
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
          className="rounded-2xl border border-stone-200/80 bg-white p-5 sm:p-6 shadow-[var(--shadow-card)]">
          <div className="flex items-center gap-2.5 mb-5">
            <div className="w-9 h-9 rounded-xl bg-violet-50 flex items-center justify-center"><Target className="w-4 h-4 text-violet-600" /></div>
            <h2 className="text-base font-bold text-stone-900">Pipeline Distribution</h2>
          </div>
          <PipelineDoughnut pipeline={d.funnel} />
        </motion.div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4 sm:gap-5">
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
          className="xl:col-span-2 rounded-2xl border border-stone-200/80 bg-white p-5 sm:p-6 shadow-[var(--shadow-card)]">
          <div className="flex items-center gap-2.5 mb-5">
            <div className="w-9 h-9 rounded-xl bg-teal-50 flex items-center justify-center"><TrendingUp className="w-4 h-4 text-teal-600" /></div>
            <h2 className="text-base font-bold text-stone-900">Volume Trend</h2>
          </div>
          {trendForLine.length > 0 ? (
            <MonthlyTrendChart monthlyTrend={trendForLine} />
          ) : (
            <MonthlyTrendChart monthlyTrend={monthlyFromDaily} />
          )}
        </motion.div>
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
          className="rounded-2xl border border-stone-200/80 bg-white p-5 sm:p-6 shadow-[var(--shadow-card)]">
          <div className="flex items-center gap-2.5 mb-5">
            <div className="w-9 h-9 rounded-xl bg-amber-50 flex items-center justify-center"><Activity className="w-4 h-4 text-amber-600" /></div>
            <h2 className="text-base font-bold text-stone-900">Hiring Funnel</h2>
          </div>
          <FunnelChart funnel={d.funnel} />
          {stats.conversionRates?.length > 0 && (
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

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5">
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
          className="rounded-2xl border border-stone-200/80 bg-white p-5 sm:p-6 shadow-[var(--shadow-card)]">
          <div className="flex items-center gap-2.5 mb-5">
            <div className="w-9 h-9 rounded-xl bg-blue-50 flex items-center justify-center"><Briefcase className="w-4 h-4 text-blue-600" /></div>
            <h2 className="text-base font-bold text-stone-900">{t('analytics.topPositions')}</h2>
          </div>
          <HorizontalRankChart
            items={(d.topPositions ?? []).map((p) => ({ label: p.position, count: p.count }))}
            color="#0d9488"
            emptyLabel="No positions data yet"
          />
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
          className="rounded-2xl border border-stone-200/80 bg-white p-5 sm:p-6 shadow-[var(--shadow-card)]">
          <div className="flex items-center gap-2.5 mb-5">
            <div className="w-9 h-9 rounded-xl bg-emerald-50 flex items-center justify-center"><TrendingUp className="w-4 h-4 text-emerald-600" /></div>
            <h2 className="text-base font-bold text-stone-900">{t('analytics.topSources')}</h2>
          </div>
          <SourceDoughnut
            sources={(stats.topSources ?? []).map((s) => ({ source: s.source, count: s.applicants }))}
          />
        </motion.div>
      </div>
    </motion.div>
  );
}
