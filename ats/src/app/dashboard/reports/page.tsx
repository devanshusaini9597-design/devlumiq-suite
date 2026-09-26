'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import {
  FileText,
  Download,
  Calendar,
  TrendingUp,
  Users,
  Clock,
  BarChart2,
  Loader2,
  Target,
  RefreshCw,
  Shield,
  Briefcase,
  FileSpreadsheet,
  Video,
  FileCheck,
} from 'lucide-react';
import { jsPDF } from 'jspdf';
import PageHeader from '@/components/ui/PageHeader';
import PageShell from '@/components/ui/PageShell';
import { PremiumSelect } from '@/components/ui/PremiumSelect';
import { EmptyState } from '@/components/ui/EmptyState';
import { useLocale } from '@/components/providers/LocaleProvider';
import { useToast } from '@/components/ui/Toast';
import { useAuth } from '@/hooks/useAuth';
import { PageTour, type PageTourStep } from '@/components/dashboard/PageTour';

type ReportPayload = {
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
    openJobs: number;
  };
  funnel: { stage: string; count: number }[];
  pipeline: { stage: string; count: number }[];
  conversionRates: { from: string; to: string; rate: number }[];
  topSources: { source: string; applicants: number; hires: number }[];
  topPositions: { position: string; count: number; hires: number }[];
  timeToHireByRole: { position: string; avgDays: number; hires: number }[];
  jobs: { id: string; title: string }[];
};

type HistoryEntry = {
  id: string;
  reportType: string;
  title: string;
  period: string;
  format: 'pdf' | 'csv';
  createdAt: string;
  sizeLabel: string;
};

const PERIODS = [
  { id: '7d', label: '7 days' },
  { id: '30d', label: '30 days' },
  { id: '90d', label: '90 days' },
  { id: '1y', label: '1 year' },
];

const HISTORY_KEY = 'ats-report-history-v1';
const MAX_HISTORY = 20;

const TOUR_STEPS: PageTourStep[] = [
  {
    id: 'header',
    title: 'Recruitment reports',
    body: 'Export live hiring data for any period or role. KPIs and downloads refresh from your organisation pipeline.',
    target: '[data-tour="rp-header"]',
  },
  {
    id: 'kpis',
    title: 'Snapshot metrics',
    body: 'Candidates, volume, conversion, and time-to-hire for the selected range. Open Analytics for deeper charts.',
    target: '[data-tour="rp-kpis"]',
  },
  {
    id: 'templates',
    title: 'Report templates',
    body: 'Generate PDF or CSV for overview, time-to-hire, source performance, or funnel conversion.',
    target: '[data-tour="rp-templates"]',
  },
  {
    id: 'history',
    title: 'Export history',
    body: 'Downloads you generate in this browser appear here so you can re-export the same report type quickly.',
    target: '[data-tour="rp-history"]',
  },
];

const REPORT_CARDS = [
  {
    id: 'recruitment-overview',
    titleKey: 'reports.report1Title',
    descKey: 'reports.report1Desc',
    icon: BarChart2,
    accentGrad: 'from-brand-400 to-teal-500',
    iconCls: 'bg-brand-50 text-brand-600',
  },
  {
    id: 'time-to-hire',
    titleKey: 'reports.report2Title',
    descKey: 'reports.report2Desc',
    icon: Clock,
    accentGrad: 'from-emerald-400 to-teal-500',
    iconCls: 'bg-emerald-50 text-emerald-600',
  },
  {
    id: 'source-performance',
    titleKey: 'reports.report3Title',
    descKey: 'reports.report3Desc',
    icon: TrendingUp,
    accentGrad: 'from-amber-400 to-orange-500',
    iconCls: 'bg-amber-50 text-amber-600',
  },
  {
    id: 'candidate-funnel',
    titleKey: 'reports.report4Title',
    descKey: 'reports.report4Desc',
    icon: Users,
    accentGrad: 'from-violet-400 to-purple-500',
    iconCls: 'bg-violet-50 text-violet-600',
  },
] as const;

function periodLabel(period: string) {
  return PERIODS.find((p) => p.id === period)?.label ?? period;
}

function loadHistory(): HistoryEntry[] {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as HistoryEntry[];
    return Array.isArray(parsed) ? parsed.slice(0, MAX_HISTORY) : [];
  } catch {
    return [];
  }
}

function saveHistory(entries: HistoryEntry[]) {
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(entries.slice(0, MAX_HISTORY)));
  } catch {
    /* ignore */
  }
}

function downloadBlob(filename: string, blob: Blob) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function formatBytes(n: number) {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / (1024 * 1024)).toFixed(1)} MB`;
}

export default function ReportsPage() {
  const { t } = useLocale();
  const toast = useToast();
  const { hasPermission, loading: authLoading } = useAuth();
  const canView = hasPermission('VIEW_REPORTS');
  const canExport = hasPermission('EXPORT_DATA') || canView;

  const [data, setData] = useState<ReportPayload | null>(null);
  const [period, setPeriod] = useState('30d');
  const [jobId, setJobId] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [generatingId, setGeneratingId] = useState<string | null>(null);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [clientReady, setClientReady] = useState(false);

  useEffect(() => {
    setClientReady(true);
    setHistory(loadHistory());
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams({ period });
      if (jobId) params.set('jobId', jobId);
      const res = await fetch(`/api/reports/dashboard?${params}`, {
        credentials: 'include',
        cache: 'no-store',
      });
      const payload = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(payload.error || 'Failed to load reports');
      setData(payload as ReportPayload);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not load reports');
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

  const pushHistory = useCallback((entry: HistoryEntry) => {
    setHistory((prev) => {
      const next = [entry, ...prev.filter((h) => h.id !== entry.id)].slice(0, MAX_HISTORY);
      saveHistory(next);
      return next;
    });
  }, []);

  const buildCsv = useCallback(
    (reportId: string, title: string) => {
      if (!data) return null;
      const s = data.stats;
      const rows: string[][] = [
        ['Report', title],
        ['Period', periodLabel(data.period)],
        ['Generated', new Date().toISOString()],
        [],
      ];

      if (reportId === 'recruitment-overview' || reportId.startsWith('hist-')) {
        rows.push(
          ['Metric', 'Value'],
          ['Applicants', String(s.totalApplicants)],
          ['New candidates', String(s.totalCandidates)],
          ['Hires', String(s.hires)],
          ['Conversion %', String(s.conversionRate)],
          ['Avg time to hire (days)', String(s.avgTimeToHire)],
          ['Interviews', String(s.interviews)],
          ['Offers sent', String(s.offersSent)],
          ['Offer accept %', String(s.offerAcceptanceRate)],
          ['Open jobs', String(s.openJobs)],
          [],
          ['Position', 'Applicants', 'Hires'],
          ...data.topPositions.map((p) => [p.position, String(p.count), String(p.hires)]),
        );
      }
      if (reportId === 'time-to-hire') {
        rows.push(
          ['Overall avg days', String(s.avgTimeToHire)],
          ['Hires in period', String(s.hires)],
          [],
          ['Role', 'Avg days', 'Hires'],
          ...data.timeToHireByRole.map((r) => [r.position, String(r.avgDays), String(r.hires)]),
        );
      }
      if (reportId === 'source-performance') {
        rows.push(
          ['Source', 'Applicants', 'Hires'],
          ...data.topSources.map((src) => [
            src.source,
            String(src.applicants),
            String(src.hires),
          ]),
        );
      }
      if (reportId === 'candidate-funnel') {
        rows.push(
          ['Funnel stage', 'Reached'],
          ...data.funnel.map((f) => [f.stage, String(f.count)]),
          [],
          ['Pipeline stage', 'Current'],
          ...data.pipeline.map((p) => [p.stage, String(p.count)]),
          [],
          ['From', 'To', 'Pass-through %'],
          ...data.conversionRates.map((c) => [c.from, c.to, String(c.rate)]),
        );
      }

      const csv = rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n');
      return new Blob([csv], { type: 'text/csv;charset=utf-8' });
    },
    [data],
  );

  const buildPdf = useCallback(
    (reportId: string, title: string) => {
      if (!data) return null;
      const doc = new jsPDF();
      const s = data.stats;
      let y = 25;

      const line = (text: string, size = 11, gap = 7) => {
        if (y > 280) {
          doc.addPage();
          y = 20;
        }
        doc.setFontSize(size);
        doc.text(text, 20, y);
        y += gap;
      };

      doc.setFontSize(20);
      doc.text(title, 20, y);
      y += 10;
      line(`${t('reports.generatedOn')} ${new Date().toLocaleString()}`, 11, 6);
      line(`Period: ${periodLabel(data.period)}`, 11, 10);

      if (reportId === 'recruitment-overview' || reportId.startsWith('hist-')) {
        line('Summary', 14, 8);
        line(`${t('reports.totalCandidates')}: ${s.totalCandidates}`);
        line(`Applicants: ${s.totalApplicants}`);
        line(`Hires: ${s.hires}`);
        line(`${t('reports.conversionRate')}: ${s.conversionRate}%`);
        line(`${t('reports.avgTimeToHireLabel')}: ${s.avgTimeToHire} ${t('reports.days')}`);
        line(`Interviews: ${s.interviews}`);
        line(`Offers sent: ${s.offersSent} · Accept ${s.offerAcceptanceRate}%`);
        line(`Open jobs: ${s.openJobs}`, 11, 10);
        if (data.topPositions.length) {
          line('Top positions', 13, 8);
          data.topPositions.slice(0, 8).forEach((p) => {
            line(`${p.position}: ${p.count} applicants · ${p.hires} hires`, 10, 6);
          });
        }
      }

      if (reportId === 'time-to-hire') {
        line('Time to hire', 14, 8);
        line(`Overall average: ${s.avgTimeToHire} ${t('reports.days')}`);
        line(`Hires measured: ${s.hires}`, 11, 10);
        if (data.timeToHireByRole.length) {
          line('By role', 13, 8);
          data.timeToHireByRole.forEach((r) => {
            line(`${r.position}: ${r.avgDays}d (${r.hires} hires)`, 10, 6);
          });
        } else {
          line('No hire timing data for this period yet.', 10, 6);
        }
      }

      if (reportId === 'source-performance') {
        line(t('reports.topSources'), 14, 8);
        if (!data.topSources.length) {
          line('No source data for this period yet.', 10, 6);
        } else {
          data.topSources.forEach((src) => {
            line(`${src.source}: ${src.applicants} applicants · ${src.hires} hires`, 10, 6);
          });
        }
      }

      if (reportId === 'candidate-funnel') {
        line(t('reports.pipelineStages'), 14, 8);
        data.funnel.forEach((f) => line(`${f.stage} (reached): ${f.count}`, 10, 6));
        y += 4;
        line('Current pipeline', 13, 8);
        data.pipeline.forEach((p) => line(`${p.stage}: ${p.count}`, 10, 6));
        if (data.conversionRates.length) {
          y += 4;
          line('Stage pass-through', 13, 8);
          data.conversionRates.forEach((c) => {
            line(`${c.from} → ${c.to}: ${c.rate}%`, 10, 6);
          });
        }
      }

      return doc.output('blob') as Blob;
    },
    [data, t],
  );

  const exportReport = async (
    reportId: string,
    title: string,
    format: 'pdf' | 'csv',
  ) => {
    if (!data || !canExport) {
      toast.error('Export unavailable', 'You do not have permission to export reports.');
      return;
    }
    setGeneratingId(`${reportId}-${format}`);
    try {
      await new Promise((r) => setTimeout(r, 250));
      const blob = format === 'csv' ? buildCsv(reportId, title) : buildPdf(reportId, title);
      if (!blob) throw new Error('Nothing to export');
      const stamp = new Date().toISOString().slice(0, 10);
      const safe = title.replace(/[^\w\-]+/g, '_');
      const filename = `${safe}_${data.period}_${stamp}.${format}`;
      downloadBlob(filename, blob);
      pushHistory({
        id: `${Date.now()}-${reportId}-${format}`,
        reportType: reportId.replace(/^hist-/, '').replace(/-pdf$|-csv$/, '') || reportId,
        title,
        period: data.period,
        format,
        createdAt: new Date().toISOString(),
        sizeLabel: formatBytes(blob.size),
      });
      toast.success(t('reports.export'), t('reports.exportSuccess'));
    } catch {
      toast.error('Export failed', 'Could not generate the report file.');
    } finally {
      setGeneratingId(null);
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
          Reports require view permission. Contact your organisation admin if you need access.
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
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-36 rounded-2xl bg-stone-100" />
          ))}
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

  const s = data?.stats ?? {
    totalApplicants: 0,
    totalCandidates: 0,
    hires: 0,
    avgTimeToHire: 0,
    conversionRate: 0,
    interviews: 0,
    offersSent: 0,
    offerAcceptanceRate: 0,
    openJobs: 0,
  };

  const previewFor = (id: string) => {
    if (!data) return '';
    if (id === 'recruitment-overview') {
      return `${s.totalApplicants} applicants · ${s.hires} hires · ${s.conversionRate}% conversion`;
    }
    if (id === 'time-to-hire') {
      return s.avgTimeToHire
        ? `Avg ${s.avgTimeToHire} days · ${data.timeToHireByRole.length} roles`
        : 'No hire timing yet';
    }
    if (id === 'source-performance') {
      const top = data.topSources[0];
      return top
        ? `Top: ${top.source} (${top.applicants}) · ${data.topSources.length} sources`
        : 'No source volume yet';
    }
    const topStage = data.funnel[0];
    return topStage
      ? `${topStage.stage}: ${topStage.count} reached · ${data.conversionRates.length} steps`
      : 'No funnel activity yet';
  };

  return (
    <PageShell>
      {clientReady && (
        <PageTour steps={TOUR_STEPS} storageKey="ats-reports-tour-seen-v1" buttonLabel="Reports guide" />
      )}

      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.22 }}
        className="space-y-5"
      >
        <div
          data-tour="rp-header"
          className="flex flex-col lg:flex-row lg:items-end justify-between gap-4"
        >
          <PageHeader icon={FileText} title={t('reports.title')} subtitle={t('reports.subtitle')} />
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
            <Link
              href="/dashboard/analytics"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-stone-200 bg-white text-stone-600 text-xs font-semibold hover:bg-stone-50"
            >
              <BarChart2 className="w-3.5 h-3.5" />
              Analytics
            </Link>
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

        <div data-tour="rp-kpis" className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          {[
            {
              label: t('reports.totalCandidates'),
              value: String(s.totalCandidates),
              icon: Users,
              href: '/dashboard/candidates',
              gradient: 'bg-gradient-to-br from-blue-50 to-indigo-100',
              blob: 'bg-indigo-300',
              iconBg: 'bg-blue-100',
              iconColor: 'text-blue-600',
            },
            {
              label: 'Applicants',
              value: String(s.totalApplicants),
              icon: TrendingUp,
              href: '/dashboard/analytics',
              gradient: 'bg-gradient-to-br from-teal-50 to-emerald-100',
              blob: 'bg-teal-200',
              iconBg: 'bg-teal-100',
              iconColor: 'text-teal-600',
            },
            {
              label: t('reports.conversionRate'),
              value: `${s.conversionRate}%`,
              icon: Target,
              href: '/dashboard/analytics',
              gradient: 'bg-gradient-to-br from-violet-50 to-purple-100',
              blob: 'bg-violet-200',
              iconBg: 'bg-violet-100',
              iconColor: 'text-violet-600',
            },
            {
              label: t('reports.avgTimeToHireLabel'),
              value: s.avgTimeToHire ? `${s.avgTimeToHire} ${t('reports.days')}` : '—',
              icon: Clock,
              href: '/dashboard/analytics',
              gradient: 'bg-gradient-to-br from-amber-50 to-orange-100',
              blob: 'bg-amber-200',
              iconBg: 'bg-amber-100',
              iconColor: 'text-amber-600',
            },
          ].map((stat, i) => {
            const Icon = stat.icon;
            return (
              <Link key={stat.label} href={stat.href} className="block min-w-0">
                <motion.div
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.05 }}
                  whileHover={{ y: -3, scale: 1.01 }}
                  className={`relative overflow-hidden rounded-2xl p-4 sm:p-5 ${stat.gradient} cursor-pointer transition-all h-full`}
                >
                  <div
                    className={`absolute -top-6 -right-6 w-28 h-28 rounded-full ${stat.blob} opacity-30 blur-sm pointer-events-none`}
                  />
                  <div
                    className={`relative w-9 h-9 sm:w-10 sm:h-10 rounded-xl ${stat.iconBg} flex items-center justify-center mb-2 sm:mb-3 shadow-sm`}
                  >
                    <Icon className={`w-4 h-4 sm:w-5 sm:h-5 ${stat.iconColor}`} />
                  </div>
                  <p className="text-xl sm:text-2xl font-extrabold text-stone-800 tabular-nums tracking-tight">
                    {stat.value}
                  </p>
                  <p className="text-[11px] sm:text-sm font-medium text-stone-500 mt-0.5">{stat.label}</p>
                </motion.div>
              </Link>
            );
          })}
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {[
            { label: 'Interviews', value: s.interviews, icon: Video, href: '/dashboard/calendar' },
            { label: 'Offers sent', value: s.offersSent, icon: FileCheck, href: '/dashboard/premium/offers' },
            {
              label: 'Offer accept %',
              value: `${s.offerAcceptanceRate}%`,
              icon: TrendingUp,
              href: '/dashboard/premium/offers',
            },
            { label: 'Open jobs', value: s.openJobs, icon: Briefcase, href: '/dashboard/jobs' },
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
                <div className="min-w-0">
                  <p className="text-lg font-bold text-stone-900 tabular-nums">{k.value}</p>
                  <p className="text-xs text-stone-500">{k.label}</p>
                </div>
              </Link>
            );
          })}
        </div>

        <div data-tour="rp-templates" className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
          {REPORT_CARDS.map((r, i) => {
            const Icon = r.icon;
            const busyPdf = generatingId === `${r.id}-pdf`;
            const busyCsv = generatingId === `${r.id}-csv`;
            return (
              <motion.div
                key={r.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.08 + i * 0.04 }}
                whileHover={{ y: -3 }}
                className="rounded-2xl border border-stone-200/80 bg-white overflow-hidden shadow-[var(--shadow-card)] hover:shadow-[var(--shadow-elevated)] transition-all"
              >
                <div className={`h-1 bg-gradient-to-r ${r.accentGrad}`} />
                <div className="p-4 sm:p-5 space-y-4">
                  <div className="flex items-start gap-3">
                    <div className={`p-2.5 rounded-xl ${r.iconCls} flex-shrink-0`}>
                      <Icon className="w-5 h-5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <h3 className="font-bold text-stone-900">{t(r.titleKey)}</h3>
                      <p className="text-xs sm:text-sm text-stone-500 mt-0.5">{t(r.descKey)}</p>
                      <p className="text-[11px] font-medium text-stone-400 mt-2 tabular-nums">
                        {previewFor(r.id)}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={!!generatingId || !canExport}
                      onClick={() => void exportReport(r.id, t(r.titleKey), 'pdf')}
                      className="inline-flex items-center gap-2 px-3 py-2 rounded-xl font-semibold bg-brand-50 text-brand-700 hover:bg-brand-100 transition-colors text-sm disabled:opacity-60"
                    >
                      {busyPdf ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
                      {busyPdf ? t('reports.generating') : 'PDF'}
                    </button>
                    <button
                      type="button"
                      disabled={!!generatingId || !canExport}
                      onClick={() => void exportReport(r.id, t(r.titleKey), 'csv')}
                      className="inline-flex items-center gap-2 px-3 py-2 rounded-xl font-semibold border border-stone-200 bg-white text-stone-700 hover:bg-stone-50 transition-colors text-sm disabled:opacity-60"
                    >
                      {busyCsv ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <FileSpreadsheet className="w-4 h-4" />
                      )}
                      {busyCsv ? t('reports.generating') : 'CSV'}
                    </button>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>

        <motion.div
          data-tour="rp-history"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.25 }}
          className="rounded-2xl border border-stone-200/80 bg-white p-5 sm:p-6 shadow-[var(--shadow-card)]"
        >
          <div className="flex items-center gap-2 mb-4">
            <Calendar className="w-5 h-5 text-brand-600" />
            <h2 className="text-lg font-bold text-stone-900">{t('reports.reportHistory')}</h2>
          </div>

          {history.length === 0 ? (
            <EmptyState
              icon={FileText}
              message="No exports yet"
              subMessage="Generate a PDF or CSV above. Your recent downloads will appear here for quick re-export."
            />
          ) : (
            <div className="overflow-x-auto rounded-xl border border-stone-200">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-stone-50 border-b border-stone-200">
                    <th className="text-left px-4 py-3 text-xs font-semibold text-stone-500 uppercase tracking-wide">
                      Report
                    </th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-stone-500 uppercase tracking-wide">
                      Period
                    </th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-stone-500 uppercase tracking-wide">
                      Format
                    </th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-stone-500 uppercase tracking-wide">
                      When
                    </th>
                    <th className="text-right px-4 py-3 text-xs font-semibold text-stone-500 uppercase tracking-wide">
                      Action
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {history.map((h) => {
                    const busy = generatingId === `${h.id}-re`;
                    return (
                      <tr key={h.id} className="border-b border-stone-100 last:border-0">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2 min-w-0">
                            <FileText className="w-4 h-4 text-stone-400 flex-shrink-0" />
                            <div className="min-w-0">
                              <p className="font-medium text-stone-900 truncate">{h.title}</p>
                              <p className="text-xs text-stone-400">{h.sizeLabel}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-stone-600">{periodLabel(h.period)}</td>
                        <td className="px-4 py-3">
                          <span className="inline-flex px-2 py-0.5 rounded-md bg-stone-100 text-stone-600 text-xs font-semibold uppercase">
                            {h.format}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-stone-500 whitespace-nowrap">
                          {new Date(h.createdAt).toLocaleString()}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button
                            type="button"
                            disabled={!!generatingId || !canExport}
                            onClick={() => {
                              const type =
                                REPORT_CARDS.find((c) => c.id === h.reportType)?.id ||
                                'recruitment-overview';
                              const title =
                                REPORT_CARDS.find((c) => c.id === type)?.titleKey != null
                                  ? t(REPORT_CARDS.find((c) => c.id === type)!.titleKey)
                                  : h.title;
                              void exportReport(type, title, h.format);
                            }}
                            className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-600 hover:text-brand-700 disabled:opacity-60"
                          >
                            {busy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : null}
                            {t('reports.download')}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </motion.div>
      </motion.div>
    </PageShell>
  );
}
