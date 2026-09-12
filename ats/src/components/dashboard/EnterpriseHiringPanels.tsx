'use client';

import Link from 'next/link';
import {
  Award, Briefcase, Calendar, CheckCircle2, FolderOpen, Target,
  TrendingUp, Video, Activity, Star, Globe, AlertTriangle, BarChart2, ArrowRight
} from 'lucide-react';
import {
  WeeklyChart,
  MonthlyTrendChart,
  SourceDoughnut,
  ConversionRateChart,
  InterviewTypeChart,
  OfferPipelineChart,
  HorizontalRankChart,
} from '@/components/charts/DashboardCharts';
import EnterprisePipelineOverview from '@/components/dashboard/EnterprisePipelineOverview';

export type EnterpriseSummary = {
  totalCandidates?: number;
  openPositions?: number;
  conversionRate?: number;
  rejectionRate?: number;
  avgTimeToHire?: number;
  thisMonthHires?: number;
  interviewsThisWeek?: number;
  offerAcceptanceRate?: number;
  offersSent?: number;
  assessmentsPending?: number;
  assessmentsCompleted?: number;
  assessmentPassRate?: number;
  activeApplications?: number;
  qualityScore?: number;
  pipeline?: { stage: string; count: number }[];
  funnel?: { stage: string; count: number }[];
  funnelConversions?: { from: string; to: string; rate: number; fromCount: number; toCount: number }[];
  monthlyTrend?: { month: string; applicants: number; hires: number }[];
  dailySubmissions?: { date: string; count: number }[];
  topPositions?: { position: string; count: number }[];
  topSources?: { source: string; count: number }[];
  interviewTypes?: { type: string; count: number }[];
  interviewDaily?: { date: string; count: number }[];
  offerPipeline?: { status: string; count: number }[];
  jobsByDepartment?: { department: string; count: number }[];
  openJobs?: { id: string; title: string; department: string; location: string; type: string; applicants: number }[];
  stageAging?: { id: string; candidate: string; position: string; stage: string; daysStuck: number }[];
};

export default function EnterpriseHiringPanels({
  data,
  refreshKey = 0,
}: {
  data: EnterpriseSummary | null | undefined;
  refreshKey?: number;
}) {
  const d = data ?? {};
  const k = refreshKey;

  return (
    <div className="space-y-4 sm:space-y-5 w-full min-w-0 max-w-full overflow-x-hidden">
      {/* Ops KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 min-w-0">
        {[
          { label: 'Interviews This Week', value: d.interviewsThisWeek ?? 0, icon: Video, tint: 'from-sky-50 to-blue-100', iconBg: 'bg-sky-100', iconColor: 'text-sky-600' },
          { label: 'Offer Accept Rate', value: `${d.offerAcceptanceRate ?? 0}%`, icon: CheckCircle2, tint: 'from-emerald-50 to-teal-100', iconBg: 'bg-emerald-100', iconColor: 'text-emerald-600' },
          { label: 'Assessments Pending', value: d.assessmentsPending ?? 0, icon: Target, tint: 'from-amber-50 to-orange-100', iconBg: 'bg-amber-100', iconColor: 'text-amber-600' },
          { label: 'Active Pipeline', value: d.activeApplications ?? 0, icon: Activity, tint: 'from-violet-50 to-purple-100', iconBg: 'bg-violet-100', iconColor: 'text-violet-600' },
        ].map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div key={kpi.label} className={`relative rounded-2xl p-3 sm:p-4 bg-gradient-to-br ${kpi.tint} border border-white/60 min-w-0`}>
              <div className={`w-8 h-8 sm:w-9 sm:h-9 rounded-xl ${kpi.iconBg} flex items-center justify-center mb-2 sm:mb-3`}>
                <Icon className={`w-4 h-4 ${kpi.iconColor}`} />
              </div>
              <p className="text-lg sm:text-xl lg:text-2xl font-extrabold text-stone-800 tabular-nums break-all">{kpi.value}</p>
              <p className="text-[10px] sm:text-xs font-medium text-stone-500 mt-1 leading-snug break-words">{kpi.label}</p>
            </div>
          );
        })}
      </div>

      {/* Health strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4 min-w-0">
        <div className="rounded-2xl border border-stone-200/80 bg-white p-4 sm:p-5 shadow-sm min-w-0">
          <div className="flex items-center gap-2 mb-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-brand-50 flex items-center justify-center flex-shrink-0"><Award className="w-4 h-4 text-brand-600" /></div>
            <div className="min-w-0">
              <h3 className="text-sm font-bold text-stone-900 break-words">Hiring Health</h3>
              <p className="text-[11px] text-stone-500 break-words">Composite quality score</p>
            </div>
          </div>
          <p className="text-3xl font-extrabold text-stone-900 tabular-nums">{d.qualityScore ?? 0}<span className="text-base text-stone-400 font-semibold">/100</span></p>
          <div className="mt-3 h-2 bg-stone-100 rounded-full overflow-hidden">
            <div className="h-full rounded-full bg-gradient-to-r from-brand-400 to-teal-500 transition-all duration-700" style={{ width: `${Math.min(d.qualityScore ?? 0, 100)}%` }} />
          </div>
        </div>
        <div className="rounded-2xl border border-stone-200/80 bg-white p-4 sm:p-5 shadow-sm min-w-0">
          <p className="text-[11px] font-semibold text-stone-500 uppercase tracking-wide mb-1 break-words">Assessments done</p>
          <p className="text-2xl font-extrabold text-stone-900 tabular-nums">{d.assessmentsCompleted ?? 0}</p>
          <p className="text-xs text-stone-500 mt-1 break-words">Pass rate {d.assessmentPassRate ?? 0}%</p>
        </div>
        <div className="rounded-2xl border border-stone-200/80 bg-white p-4 sm:p-5 shadow-sm min-w-0">
          <p className="text-[11px] font-semibold text-stone-500 uppercase tracking-wide mb-1 break-words">Rejection rate</p>
          <p className="text-2xl font-extrabold text-stone-900 tabular-nums">{d.rejectionRate ?? 0}%</p>
          <p className="text-xs text-stone-500 mt-1 break-words">Open roles {d.openPositions ?? 0}</p>
        </div>
      </div>

      {/* Enterprise pipeline overview — single source of truth */}
      <EnterprisePipelineOverview
        pipeline={d.pipeline}
        funnelConversions={d.funnelConversions}
      />

      {/* Weekly applications */}
      <div className="rounded-2xl border border-stone-200/80 bg-white p-4 sm:p-6 shadow-sm min-w-0">
        <div className="flex items-center justify-between gap-2 mb-4 min-w-0">
          <h2 className="text-base font-bold text-stone-900">Weekly Applications</h2>
          <Link href="/dashboard/analytics" className="text-sm font-semibold text-brand-600 flex-shrink-0">Analytics</Link>
        </div>
        <div className="h-56 sm:h-64 min-w-0 w-full">
          <WeeklyChart key={`week-${k}`} dailySubmissions={d.dailySubmissions} />
        </div>
      </div>

      {/* Trend */}
      <div className="rounded-2xl border border-stone-200/80 bg-white p-4 sm:p-6 shadow-sm min-w-0">
        <div className="flex items-center gap-2.5 mb-4 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-brand-50 flex items-center justify-center flex-shrink-0"><BarChart2 className="w-4 h-4 text-brand-600" /></div>
          <div className="min-w-0">
            <h2 className="text-base font-bold text-stone-900">Hiring Trend</h2>
            <p className="text-xs text-stone-500">Applicants vs hires · last 6 months</p>
          </div>
        </div>
        <MonthlyTrendChart key={`trend-${k}`} monthlyTrend={d.monthlyTrend} />
      </div>

      {/* Conversion / Interview / Offer */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-3 sm:gap-4 min-w-0">
        <div className="rounded-2xl border border-stone-200/80 bg-white p-4 sm:p-6 shadow-sm min-w-0">
          <div className="flex items-center gap-2.5 mb-4 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-teal-50 flex items-center justify-center flex-shrink-0"><TrendingUp className="w-4 h-4 text-teal-600" /></div>
            <div className="min-w-0">
              <h2 className="text-base font-bold text-stone-900 break-words">Stage Conversion</h2>
              <p className="text-xs text-stone-500 break-words">Pass-through rates by stage</p>
            </div>
          </div>
          <ConversionRateChart key={`conv-${k}`} conversions={d.funnelConversions} />
        </div>
        <div className="rounded-2xl border border-stone-200/80 bg-white p-4 sm:p-6 shadow-sm min-w-0">
          <div className="flex items-center gap-2.5 mb-4 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-sky-50 flex items-center justify-center flex-shrink-0"><Video className="w-4 h-4 text-sky-600" /></div>
            <div className="min-w-0">
              <h2 className="text-base font-bold text-stone-900 break-words">Interview Types</h2>
              <p className="text-xs text-stone-500 break-words">This month · live mix</p>
            </div>
          </div>
          <InterviewTypeChart key={`itype-${k}`} types={d.interviewTypes} />
        </div>
        <div className="rounded-2xl border border-stone-200/80 bg-white p-4 sm:p-6 shadow-sm min-w-0">
          <div className="flex items-center gap-2.5 mb-4 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-emerald-50 flex items-center justify-center flex-shrink-0"><CheckCircle2 className="w-4 h-4 text-emerald-600" /></div>
            <div className="min-w-0">
              <h2 className="text-base font-bold text-stone-900 break-words">Offer Pipeline</h2>
              <p className="text-xs text-stone-500 break-words">Accept {d.offerAcceptanceRate ?? 0}% · {d.offersSent ?? 0} sent</p>
            </div>
          </div>
          <OfferPipelineChart pipeline={d.offerPipeline} />
        </div>
      </div>

      {/* Interviews / Depts / Positions */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-3 sm:gap-4 min-w-0">
        <div className="rounded-2xl border border-stone-200/80 bg-white p-4 sm:p-6 shadow-sm min-w-0">
          <div className="flex items-center gap-2.5 mb-4 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-brand-50 flex items-center justify-center flex-shrink-0"><Calendar className="w-4 h-4 text-brand-600" /></div>
            <div className="min-w-0">
              <h2 className="text-base font-bold text-stone-900 break-words">Interviews (7d)</h2>
              <p className="text-xs text-stone-500 break-words">Daily interview volume</p>
            </div>
          </div>
          <div className="h-52 min-w-0 w-full overflow-hidden">
            <WeeklyChart key={`ivd-${k}`} dailySubmissions={d.interviewDaily} />
          </div>
        </div>
        <div className="rounded-2xl border border-stone-200/80 bg-white p-4 sm:p-6 shadow-sm min-w-0">
          <div className="flex items-center gap-2.5 mb-4 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-violet-50 flex items-center justify-center flex-shrink-0"><Briefcase className="w-4 h-4 text-violet-600" /></div>
            <div className="min-w-0">
              <h2 className="text-base font-bold text-stone-900 break-words">Open by Department</h2>
              <p className="text-xs text-stone-500 break-words">Active roles</p>
            </div>
          </div>
          <HorizontalRankChart
            key={`dept-${k}`}
            items={(d.jobsByDepartment ?? []).map((x) => ({ label: x.department, count: x.count }))}
            color="#8b5cf6"
            emptyLabel="No open roles by department"
          />
        </div>
        <div className="rounded-2xl border border-stone-200/80 bg-white p-4 sm:p-6 shadow-sm min-w-0">
          <div className="flex items-center gap-2.5 mb-4 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-amber-50 flex items-center justify-center flex-shrink-0"><Star className="w-4 h-4 text-amber-600" /></div>
            <div className="min-w-0">
              <h2 className="text-base font-bold text-stone-900 break-words">Top Positions</h2>
              <p className="text-xs text-stone-500 break-words">By application volume</p>
            </div>
          </div>
          <HorizontalRankChart
            key={`pos-${k}`}
            items={(d.topPositions ?? []).map((x) => ({ label: x.position, count: x.count }))}
            color="#f59e0b"
            emptyLabel="No position data yet"
          />
        </div>
      </div>

      {/* Source + SLA */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 sm:gap-4 min-w-0">
        <div className="rounded-2xl border border-stone-200/80 bg-white p-4 sm:p-6 shadow-sm min-w-0">
          <div className="flex items-center gap-2.5 mb-4 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-warm-50 flex items-center justify-center flex-shrink-0"><Globe className="w-4 h-4 text-warm-700" /></div>
            <div className="min-w-0">
              <h2 className="text-base font-bold text-stone-900 break-words">Source Mix</h2>
              <p className="text-xs text-stone-500 break-words">Where candidates come from</p>
            </div>
          </div>
          <SourceDoughnut key={`src-${k}`} sources={d.topSources} />
        </div>
        <div className="rounded-2xl border border-stone-200/80 bg-white p-4 sm:p-6 shadow-sm min-w-0">
          <div className="flex items-center justify-between gap-2 mb-4 min-w-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-amber-50 flex items-center justify-center flex-shrink-0"><AlertTriangle className="w-4 h-4 text-amber-600" /></div>
              <div className="min-w-0">
                <h2 className="text-base font-bold text-stone-900 break-words">SLA Watchlist</h2>
                <p className="text-xs text-stone-500 break-words">Stuck in stage 14+ days</p>
              </div>
            </div>
            <Link href="/dashboard/kanban" className="text-xs font-semibold text-brand-600 flex-shrink-0">Pipeline</Link>
          </div>
          {(d.stageAging?.length ?? 0) > 0 ? (
            <div className="space-y-2">
              {d.stageAging!.slice(0, 5).map((row) => (
                <div key={row.id} className="flex items-center justify-between gap-3 p-3 rounded-xl bg-stone-50 border border-stone-100 min-w-0">
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-stone-800 break-words">{row.candidate}</p>
                    <p className="text-xs text-stone-500 break-words">{row.position} · {row.stage}</p>
                  </div>
                  <span className={`text-xs font-bold px-2 py-1 rounded-lg flex-shrink-0 ${row.daysStuck >= 30 ? 'bg-red-50 text-red-700' : 'bg-amber-50 text-amber-700'}`}>
                    {row.daysStuck}d
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <div className="py-10 text-center">
              <CheckCircle2 className="w-8 h-8 text-emerald-400 mx-auto mb-2" />
              <p className="text-sm font-semibold text-stone-700">Pipeline is healthy</p>
              <p className="text-xs text-stone-400 mt-1">No applications aging past 14 days</p>
            </div>
          )}
        </div>
      </div>

      {/* Open jobs board */}
      <div className="rounded-2xl border border-stone-200/80 bg-white p-4 sm:p-6 shadow-sm min-w-0">
        <div className="flex items-center justify-between gap-2 mb-4 min-w-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-brand-50 flex items-center justify-center flex-shrink-0"><FolderOpen className="w-4 h-4 text-brand-600" /></div>
            <div className="min-w-0">
              <h2 className="text-base font-bold text-stone-900 break-words">Open Positions Board</h2>
              <p className="text-xs text-stone-500 break-words">Live applicant counts per role</p>
            </div>
          </div>
          <Link href="/dashboard/jobs" className="text-xs sm:text-sm font-semibold text-brand-600 flex-shrink-0 flex items-center gap-1">
            View all <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
        {(d.openJobs?.length ?? 0) > 0 ? (
          <div className="overflow-x-auto -mx-1 px-1">
            <table className="w-full min-w-[520px] text-left">
              <thead>
                <tr className="border-b border-stone-100 text-[11px] uppercase tracking-wide text-stone-400">
                  <th className="py-2 pr-3 font-semibold">Role</th>
                  <th className="py-2 pr-3 font-semibold">Department</th>
                  <th className="py-2 pr-3 font-semibold hidden sm:table-cell">Location</th>
                  <th className="py-2 pr-3 font-semibold">Type</th>
                  <th className="py-2 font-semibold text-right">Applicants</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-50">
                {d.openJobs!.map((job) => (
                  <tr key={job.id} className="hover:bg-stone-50/80 transition-colors">
                    <td className="py-3 pr-3 min-w-0">
                      <Link href={`/dashboard/jobs/${job.id}`} className="text-sm font-semibold text-stone-800 hover:text-brand-700 break-words block">
                        {job.title}
                      </Link>
                    </td>
                    <td className="py-3 pr-3 text-xs text-stone-500 break-words">{job.department}</td>
                    <td className="py-3 pr-3 text-xs text-stone-500 break-words hidden sm:table-cell">{job.location || '—'}</td>
                    <td className="py-3 pr-3">
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-stone-100 text-stone-600 whitespace-nowrap">{job.type}</span>
                    </td>
                    <td className="py-3 text-sm font-bold text-stone-900 text-right tabular-nums">{job.applicants}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="py-10 text-center">
            <p className="text-sm font-semibold text-stone-600">No active positions</p>
            <Link href="/dashboard/jobs" className="inline-block mt-3 text-xs font-semibold text-brand-600">Post a job</Link>
          </div>
        )}
      </div>
    </div>
  );
}
