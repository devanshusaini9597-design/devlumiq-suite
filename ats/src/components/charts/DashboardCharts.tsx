'use client';

import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  ArcElement,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler,
} from 'chart.js';
import { Bar, Doughnut, Line } from 'react-chartjs-2';

if (typeof window !== 'undefined') {
  ChartJS.register(
    CategoryScale,
    LinearScale,
    BarElement,
    ArcElement,
    PointElement,
    LineElement,
    Title,
    Tooltip,
    Legend,
    Filler,
  );
}

const tooltipDefaults = {
  backgroundColor: 'rgba(28, 25, 23, 0.95)',
  titleColor: '#fafaf9',
  bodyColor: '#e7e5e4',
  padding: 12,
  titleFont: { size: 13, weight: 'bold' as const },
  bodyFont: { size: 12 },
  cornerRadius: 8,
};

function useChartOptions() {
  const tickColor = '#78716c';
  const gridColor = '#f5f5f4';
  return {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: tooltipDefaults,
    },
    scales: {
      x: {
        grid: { display: false },
        ticks: { font: { size: 11 }, color: tickColor },
      },
      y: {
        grid: { color: gridColor },
        ticks: { font: { size: 11 }, color: tickColor },
        beginAtZero: true,
      },
    },
  };
}

const DEFAULT_DAILY: { date: string; count: number }[] = [
  { date: 'Mon', count: 0 }, { date: 'Tue', count: 0 }, { date: 'Wed', count: 0 },
  { date: 'Thu', count: 0 }, { date: 'Fri', count: 0 }, { date: 'Sat', count: 0 }, { date: 'Sun', count: 0 },
];

export function WeeklyChart({ dailySubmissions }: { dailySubmissions?: { date: string; count: number }[] }) {
  const chartOptions = useChartOptions();
  const series = (dailySubmissions && dailySubmissions.length) ? dailySubmissions : DEFAULT_DAILY;
  const data = {
    labels: series.map((d) => d.date),
    datasets: [
      {
        label: 'Applications',
        data: series.map((d) => d.count),
        backgroundColor: series.map((_, i) =>
          `rgba(13, 148, 136, ${0.35 + (i % 4) * 0.12})`
        ),
        borderColor: 'rgb(13, 148, 136)',
        borderWidth: 2,
        borderRadius: 8,
        borderSkipped: false,
      },
    ],
  };
  return (
    <div className="h-[220px] sm:h-[260px] min-w-0 w-full overflow-hidden">
      <Bar data={data} options={chartOptions} />
    </div>
  );
}

export function PipelineDoughnut({ pipeline: pipelineProp }: { pipeline?: { stage: string; count: number }[] }) {
  const pipeline = (pipelineProp ?? []).filter((p) => p.count > 0);

  if (pipeline.length === 0) {
    return (
      <div className="h-[200px] sm:h-[240px] min-w-0 flex flex-col items-center justify-center">
        <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-stone-100 to-stone-50 flex items-center justify-center mb-4 border border-stone-200">
          <svg className="w-8 h-8 text-stone-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M11 3.055A9.001 9.001 0 1020.945 13H11V3.055z" />
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M20.488 9H15V3.512A9.025 9.025 0 0120.488 9z" />
          </svg>
        </div>
        <p className="text-stone-700 font-semibold text-sm">No Pipeline Data Available</p>
        <p className="text-stone-500 text-xs mt-1 text-center max-w-[200px]">
          Start adding candidates to see your hiring pipeline breakdown
        </p>
        <a
          href="/dashboard/candidates"
          className="mt-3 px-4 py-2 bg-brand-50 text-brand-700 text-xs font-semibold rounded-lg hover:bg-brand-100 transition-colors"
        >
          Add Candidates
        </a>
      </div>
    );
  }

  const colors = [
    '#0d9488', '#f59e0b', '#8b5cf6', '#10b981', '#059669',
    '#ef4444', '#64748b', '#0ea5e9',
  ];
  const data = {
    labels: pipeline.map((p) => p.stage),
    datasets: [
      {
        data: pipeline.map((p) => p.count),
        backgroundColor: pipeline.map((_, i) => colors[i % colors.length]),
        borderWidth: 2,
        borderColor: '#fff',
        hoverOffset: 4,
      },
    ],
  };
  return (
    <div className="h-[200px] sm:h-[240px] min-w-0 w-full overflow-hidden">
      <Doughnut
        data={data}
        options={{
          responsive: true,
          maintainAspectRatio: false,
          cutout: '68%',
          plugins: {
            legend: {
              position: 'bottom',
              labels: {
                padding: 16,
                font: { size: 11, weight: 'bold' as const },
                usePointStyle: true,
                color: '#57534e',
                boxWidth: 8,
              },
            },
            tooltip: tooltipDefaults,
          },
        }}
      />
    </div>
  );
}

export function MonthlyTrendChart({
  monthlyTrend,
}: {
  monthlyTrend?: { month: string; applicants: number; hires: number }[];
}) {
  const baseOptions = useChartOptions();
  const series = monthlyTrend?.length
    ? monthlyTrend
    : ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'].map((m) => ({ month: m, applicants: 0, hires: 0 }));

  const data = {
    labels: series.map((d) => d.month),
    datasets: [
      {
        label: 'Applicants',
        data: series.map((d) => d.applicants),
        borderColor: 'rgb(13, 148, 136)',
        backgroundColor: 'rgba(13, 148, 136, 0.12)',
        fill: true,
        tension: 0.35,
        pointRadius: 4,
        pointBackgroundColor: 'rgb(13, 148, 136)',
        pointBorderColor: '#fff',
        pointBorderWidth: 2,
      },
      {
        label: 'Hires',
        data: series.map((d) => d.hires),
        borderColor: 'rgb(245, 158, 11)',
        backgroundColor: 'rgba(245, 158, 11, 0.1)',
        fill: true,
        tension: 0.35,
        pointRadius: 4,
        pointBackgroundColor: 'rgb(245, 158, 11)',
        pointBorderColor: '#fff',
        pointBorderWidth: 2,
      },
    ],
  };

  return (
    <div className="h-[220px] sm:h-[260px] min-w-0 w-full overflow-hidden">
      <Line
        data={data}
        options={{
          ...baseOptions,
          plugins: {
            legend: {
              display: true,
              position: 'top' as const,
              align: 'end' as const,
              labels: {
                usePointStyle: true,
                boxWidth: 8,
                padding: 16,
                font: { size: 11, weight: 'bold' as const },
                color: '#57534e',
              },
            },
            tooltip: tooltipDefaults,
          },
        }}
      />
    </div>
  );
}

export function FunnelChart({
  funnel,
}: {
  funnel?: { stage: string; count: number }[];
}) {
  const stages = funnel?.length ? funnel : [];
  const max = Math.max(...stages.map((s) => s.count), 1);
  const colors = ['#0d9488', '#14b8a6', '#f59e0b', '#8b5cf6', '#10b981'];

  if (stages.every((s) => s.count === 0) || stages.length === 0) {
    return (
      <div className="h-[200px] flex flex-col items-center justify-center text-center px-4">
        <p className="text-sm font-semibold text-stone-600">No funnel data yet</p>
        <p className="text-xs text-stone-400 mt-1">Move candidates through stages to populate the funnel</p>
      </div>
    );
  }

  return (
    <div className="space-y-3 py-1">
      {stages.map((s, i) => {
        const pct = Math.round((s.count / max) * 100);
        return (
          <div key={s.stage}>
            <div className="flex items-center justify-between mb-1 gap-2">
              <span className="text-xs font-semibold text-stone-600">{s.stage}</span>
              <span className="text-xs font-bold text-stone-800 tabular-nums">{s.count}</span>
            </div>
            <div className="h-2.5 bg-stone-100 rounded-full overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-700"
                style={{ width: `${pct}%`, backgroundColor: colors[i % colors.length] }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function HorizontalRankChart({
  items,
  color = '#0d9488',
  emptyLabel = 'No data yet',
}: {
  items?: { label: string; count: number }[];
  color?: string;
  emptyLabel?: string;
}) {
  const rows = items ?? [];
  const max = Math.max(...rows.map((r) => r.count), 1);

  if (rows.length === 0) {
    return (
      <div className="h-[160px] flex items-center justify-center">
        <p className="text-sm text-stone-400 font-medium">{emptyLabel}</p>
      </div>
    );
  }

  const data = {
    labels: rows.map((r) => (r.label.length > 22 ? `${r.label.slice(0, 20)}…` : r.label)),
    datasets: [
      {
        data: rows.map((r) => r.count),
        backgroundColor: rows.map((_, i) => {
          const alpha = 0.45 + (i / Math.max(rows.length, 1)) * 0.4;
          if (color === '#0d9488') return `rgba(13, 148, 136, ${alpha})`;
          if (color === '#f59e0b') return `rgba(245, 158, 11, ${alpha})`;
          if (color === '#8b5cf6') return `rgba(139, 92, 246, ${alpha})`;
          return color;
        }),
        borderRadius: 6,
        borderSkipped: false as const,
        barThickness: 18,
      },
    ],
  };

  return (
    <div className="h-[200px] sm:h-[220px] min-w-0 w-full overflow-hidden">
      <Bar
        data={data}
        options={{
          indexAxis: 'y' as const,
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: { display: false },
            tooltip: tooltipDefaults,
          },
          scales: {
            x: {
              grid: { color: '#f5f5f4' },
              ticks: { font: { size: 11 }, color: '#78716c' },
              beginAtZero: true,
              max: Math.ceil(max * 1.15) || 1,
            },
            y: {
              grid: { display: false },
              ticks: { font: { size: 11, weight: 'bold' as const }, color: '#57534e' },
            },
          },
        }}
      />
    </div>
  );
}

export function SourceDoughnut({
  sources,
}: {
  sources?: { source: string; count: number }[];
}) {
  const list = (sources ?? []).filter((s) => s.count > 0);
  if (list.length === 0) {
    return (
      <div className="h-[200px] flex flex-col items-center justify-center min-w-0 w-full">
        <p className="text-sm font-semibold text-stone-600">No source data</p>
        <p className="text-xs text-stone-400 mt-1">Tag candidates with a source</p>
      </div>
    );
  }

  const colors = ['#0d9488', '#f59e0b', '#0ea5e9', '#8b5cf6', '#10b981', '#ef4444'];
  return (
    <div className="h-[200px] sm:h-[240px] min-w-0 w-full overflow-hidden">
      <Doughnut
        data={{
          labels: list.map((s) => s.source),
          datasets: [{
            data: list.map((s) => s.count),
            backgroundColor: list.map((_, i) => colors[i % colors.length]),
            borderWidth: 2,
            borderColor: '#fff',
          }],
        }}
        options={{
          responsive: true,
          maintainAspectRatio: false,
          cutout: '62%',
          plugins: {
            legend: {
              position: 'bottom',
              labels: {
                padding: 12,
                font: { size: 11, weight: 'bold' as const },
                usePointStyle: true,
                color: '#57534e',
                boxWidth: 8,
              },
            },
            tooltip: tooltipDefaults,
          },
        }}
      />
    </div>
  );
}

/** Stage conversion rates as vertical bars */
export function ConversionRateChart({
  conversions,
}: {
  conversions?: { from: string; to: string; rate: number }[];
}) {
  const chartOptions = useChartOptions();
  const rows = conversions ?? [];
  if (rows.length === 0) {
    return (
      <div className="h-[200px] flex items-center justify-center min-w-0">
        <p className="text-sm text-stone-400 font-medium">No conversion data yet</p>
      </div>
    );
  }

  const data = {
    labels: rows.map((r) => `${r.from}→${r.to}`),
    datasets: [
      {
        label: 'Pass-through %',
        data: rows.map((r) => r.rate),
        backgroundColor: rows.map((_, i) => `rgba(13, 148, 136, ${0.4 + i * 0.12})`),
        borderColor: 'rgb(13, 148, 136)',
        borderWidth: 1.5,
        borderRadius: 8,
        borderSkipped: false as const,
      },
    ],
  };

  return (
    <div className="h-[220px] sm:h-[260px] min-w-0 w-full overflow-hidden">
      <Bar
        data={data}
        options={{
          ...chartOptions,
          scales: {
            x: {
              grid: { display: false },
              ticks: {
                font: { size: 10 },
                color: '#78716c',
                maxRotation: 40,
                minRotation: 0,
                autoSkip: true,
              },
            },
            y: {
              grid: { color: '#f5f5f4' },
              ticks: { font: { size: 11 }, color: '#78716c' },
              beginAtZero: true,
              max: 100,
            },
          },
        }}
      />
    </div>
  );
}

/** Interview type mix */
export function InterviewTypeChart({
  types,
}: {
  types?: { type: string; count: number }[];
}) {
  const list = (types ?? []).filter((t) => t.count > 0);
  if (list.length === 0) {
    return (
      <div className="h-[200px] flex flex-col items-center justify-center min-w-0">
        <p className="text-sm font-semibold text-stone-600">No interviews yet</p>
        <p className="text-xs text-stone-400 mt-1">Schedule interviews to see type mix</p>
      </div>
    );
  }

  const colors = ['#0ea5e9', '#0d9488', '#f59e0b', '#8b5cf6', '#10b981', '#64748b'];
  return (
    <div className="h-[200px] sm:h-[240px] min-w-0 w-full overflow-hidden">
      <Doughnut
        data={{
          labels: list.map((t) => t.type),
          datasets: [{
            data: list.map((t) => t.count),
            backgroundColor: list.map((_, i) => colors[i % colors.length]),
            borderWidth: 2,
            borderColor: '#fff',
          }],
        }}
        options={{
          responsive: true,
          maintainAspectRatio: false,
          cutout: '58%',
          plugins: {
            legend: {
              position: 'bottom',
              labels: {
                padding: 10,
                font: { size: 10, weight: 'bold' as const },
                usePointStyle: true,
                color: '#57534e',
                boxWidth: 8,
              },
            },
            tooltip: tooltipDefaults,
          },
        }}
      />
    </div>
  );
}

/** Offer status stacked-style bars */
export function OfferPipelineChart({
  pipeline,
}: {
  pipeline?: { status: string; count: number }[];
}) {
  const rows = pipeline ?? [];
  const max = Math.max(...rows.map((r) => r.count), 1);
  const colors: Record<string, string> = {
    Sent: '#0ea5e9',
    Negotiating: '#f59e0b',
    Accepted: '#10b981',
    Declined: '#ef4444',
  };

  if (rows.every((r) => r.count === 0)) {
    return (
      <div className="h-[160px] flex items-center justify-center">
        <p className="text-sm text-stone-400 font-medium">No offers yet this period</p>
      </div>
    );
  }

  return (
    <div className="space-y-3 min-w-0 w-full">
      {rows.map((r) => (
        <div key={r.status} className="min-w-0">
          <div className="flex items-center justify-between gap-2 mb-1">
            <span className="text-xs font-semibold text-stone-600 truncate">{r.status}</span>
            <span className="text-xs font-bold text-stone-800 tabular-nums flex-shrink-0">{r.count}</span>
          </div>
          <div className="h-2.5 bg-stone-100 rounded-full overflow-hidden">
            <div
              className="h-full rounded-full transition-all duration-700"
              style={{
                width: `${Math.round((r.count / max) * 100)}%`,
                backgroundColor: colors[r.status] || '#0d9488',
              }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}
