'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import {
  Layers, Search, Radio, Zap, UserCheck, UserX, Clock,
  ArrowRight, LayoutGrid, TrendingUp
} from 'lucide-react';

export type PipelineStage = { stage: string; count: number };

const STAGE_ORDER = ['Applied', 'Screening', 'Interview', 'Offer', 'Hired', 'Joined', 'Rejected', 'Dropped'];

const STAGE_STYLE: Record<string, {
  icon: React.ElementType;
  accent: string;
  bar: string;
  chip: string;
  ring: string;
}> = {
  Applied:   { icon: Layers,    accent: 'text-brand-600',   bar: 'bg-brand-500',   chip: 'bg-brand-50 border-brand-200',   ring: 'ring-brand-100' },
  Screening: { icon: Search,    accent: 'text-violet-600',  bar: 'bg-violet-500',  chip: 'bg-violet-50 border-violet-200', ring: 'ring-violet-100' },
  Interview: { icon: Radio,     accent: 'text-sky-600',     bar: 'bg-sky-500',     chip: 'bg-sky-50 border-sky-200',       ring: 'ring-sky-100' },
  Offer:     { icon: Zap,       accent: 'text-amber-600',   bar: 'bg-amber-500',   chip: 'bg-amber-50 border-amber-200',   ring: 'ring-amber-100' },
  Hired:     { icon: UserCheck, accent: 'text-emerald-600', bar: 'bg-emerald-500', chip: 'bg-emerald-50 border-emerald-200', ring: 'ring-emerald-100' },
  Joined:    { icon: UserCheck, accent: 'text-teal-600',    bar: 'bg-teal-500',    chip: 'bg-teal-50 border-teal-200',     ring: 'ring-teal-100' },
  Rejected:  { icon: UserX,     accent: 'text-red-600',     bar: 'bg-red-400',     chip: 'bg-red-50 border-red-200',       ring: 'ring-red-100' },
  Dropped:   { icon: Clock,     accent: 'text-stone-500',   bar: 'bg-stone-400',   chip: 'bg-stone-50 border-stone-200',   ring: 'ring-stone-100' },
};

function normalize(pipeline: PipelineStage[]): PipelineStage[] {
  const map = new Map(pipeline.map((p) => [p.stage, p.count]));
  // Prefer canonical order; append any custom stages after
  const known = STAGE_ORDER.map((stage) => ({ stage, count: map.get(stage) ?? 0 }));
  const extras = pipeline.filter((p) => !STAGE_ORDER.includes(p.stage));
  return [...known, ...extras];
}

export default function EnterprisePipelineOverview({
  pipeline = [],
  funnelConversions,
  showKanbanLink = true,
  compact = false,
}: {
  pipeline?: PipelineStage[];
  funnelConversions?: { from: string; to: string; rate: number }[];
  showKanbanLink?: boolean;
  compact?: boolean;
}) {
  const stages = normalize(pipeline);
  const active = stages.filter((s) => !['Rejected', 'Dropped'].includes(s.stage));
  const total = stages.reduce((s, p) => s + p.count, 0);
  const activeTotal = active.reduce((s, p) => s + p.count, 0);
  const hired = (stages.find((s) => s.stage === 'Hired')?.count ?? 0) + (stages.find((s) => s.stage === 'Joined')?.count ?? 0);
  const rejected = stages.find((s) => s.stage === 'Rejected')?.count ?? 0;
  const max = Math.max(...stages.map((s) => s.count), 1);

  return (
    <div className={`rounded-2xl border border-stone-200/80 bg-white shadow-sm min-w-0 ${compact ? 'p-4' : 'p-4 sm:p-6'}`}>
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5 min-w-0">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-brand-500 to-teal-600 flex items-center justify-center shadow-md shadow-brand-500/20 flex-shrink-0">
            <LayoutGrid className="w-5 h-5 text-white" />
          </div>
          <div className="min-w-0">
            <h2 className="text-base sm:text-lg font-bold text-stone-900 break-words">Pipeline Overview</h2>
            <p className="text-xs text-stone-500 break-words">Live stage distribution · enterprise funnel</p>
          </div>
        </div>
        <div className="flex items-center gap-2 flex-wrap flex-shrink-0">
          <span className="text-[11px] font-bold px-2.5 py-1 rounded-lg bg-stone-100 text-stone-700 tabular-nums">{total} total</span>
          <span className="text-[11px] font-bold px-2.5 py-1 rounded-lg bg-brand-50 text-brand-700 border border-brand-100 tabular-nums">{activeTotal} active</span>
          <span className="text-[11px] font-bold px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-100 tabular-nums">{hired} hired</span>
          {showKanbanLink && (
            <Link href="/dashboard/kanban" className="text-xs font-semibold text-brand-600 hover:text-brand-700 flex items-center gap-1 ml-1">
              Board <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          )}
        </div>
      </div>

      {total === 0 ? (
        <div className="py-12 text-center px-4">
          <div className="w-14 h-14 rounded-2xl bg-stone-50 border border-stone-200 flex items-center justify-center mx-auto mb-3">
            <Layers className="w-7 h-7 text-stone-300" />
          </div>
          <p className="text-sm font-semibold text-stone-700">No pipeline data yet</p>
          <p className="text-xs text-stone-400 mt-1 max-w-sm mx-auto">Add candidates and move them through stages to populate this overview</p>
          <Link href="/dashboard/candidates" className="inline-flex mt-4 px-4 py-2 rounded-xl bg-brand-50 text-brand-700 text-xs font-semibold hover:bg-brand-100">
            Add candidates
          </Link>
        </div>
      ) : (
        <>
          {/* Flow strip — primary enterprise visual */}
          <div className="overflow-x-auto -mx-1 px-1 pb-1 mb-5">
            <div className="flex items-stretch gap-0 min-w-[640px]">
              {active.map((stage, i) => {
                const style = STAGE_STYLE[stage.stage] ?? STAGE_STYLE.Dropped;
                const Icon = style.icon;
                const pct = total > 0 ? Math.round((stage.count / total) * 100) : 0;
                const next = active[i + 1];

                return (
                  <div key={stage.stage} className="flex items-center flex-1 min-w-0">
                    <motion.div
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: i * 0.05 }}
                      className={`flex-1 min-w-0 rounded-xl border ${style.chip} p-3 ring-1 ${style.ring}`}
                    >
                      <div className="flex items-center gap-2 mb-2 min-w-0">
                        <div className={`w-7 h-7 rounded-lg bg-white border border-stone-200/80 flex items-center justify-center flex-shrink-0`}>
                          <Icon className={`w-3.5 h-3.5 ${style.accent}`} />
                        </div>
                        <span className={`text-[11px] font-bold uppercase tracking-wide break-words leading-tight ${style.accent}`}>{stage.stage}</span>
                      </div>
                      <p className="text-2xl font-extrabold text-stone-900 tabular-nums leading-none">{stage.count}</p>
                      <p className="text-[10px] text-stone-500 font-medium mt-1 tabular-nums">{pct}% of total</p>
                      <div className="mt-2 h-1.5 bg-white/80 rounded-full overflow-hidden border border-stone-100">
                        <div
                          className={`h-full rounded-full ${style.bar} transition-all duration-700`}
                          style={{ width: `${Math.max((stage.count / max) * 100, stage.count > 0 ? 6 : 0)}%` }}
                        />
                      </div>
                    </motion.div>
                    {next && (
                      <div className="flex items-center justify-center px-1.5 flex-shrink-0 w-8">
                        <ArrowRight className="w-4 h-4 text-stone-300" />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Detailed bars for all stages including terminal */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 min-w-0">
            <div className="min-w-0 space-y-3">
              <p className="text-[11px] font-bold uppercase tracking-wider text-stone-400">Stage volume</p>
              {stages.filter((s) => s.count > 0 || ['Applied', 'Screening', 'Interview', 'Offer', 'Hired'].includes(s.stage)).map((stage) => {
                const style = STAGE_STYLE[stage.stage] ?? STAGE_STYLE.Dropped;
                const pct = total > 0 ? Math.round((stage.count / total) * 100) : 0;
                return (
                  <div key={stage.stage} className="min-w-0">
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="text-xs font-semibold text-stone-700 break-words">{stage.stage}</span>
                      <span className="text-xs font-bold text-stone-900 tabular-nums flex-shrink-0">{stage.count} · {pct}%</span>
                    </div>
                    <div className="h-2 bg-stone-100 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full ${style.bar} transition-all duration-700`}
                        style={{ width: `${Math.max((stage.count / max) * 100, stage.count > 0 ? 4 : 0)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="min-w-0 rounded-xl bg-stone-50/80 border border-stone-100 p-4 space-y-3">
              <p className="text-[11px] font-bold uppercase tracking-wider text-stone-400 flex items-center gap-1.5">
                <TrendingUp className="w-3.5 h-3.5" /> Pipeline health
              </p>
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl bg-white border border-stone-200/80 p-3 min-w-0">
                  <p className="text-[10px] font-semibold text-stone-500 uppercase">In flight</p>
                  <p className="text-xl font-extrabold text-stone-900 tabular-nums mt-0.5">{activeTotal - hired}</p>
                </div>
                <div className="rounded-xl bg-white border border-stone-200/80 p-3 min-w-0">
                  <p className="text-[10px] font-semibold text-stone-500 uppercase">Hired / Joined</p>
                  <p className="text-xl font-extrabold text-emerald-700 tabular-nums mt-0.5">{hired}</p>
                </div>
                <div className="rounded-xl bg-white border border-stone-200/80 p-3 min-w-0">
                  <p className="text-[10px] font-semibold text-stone-500 uppercase">Rejected</p>
                  <p className="text-xl font-extrabold text-red-600 tabular-nums mt-0.5">{rejected}</p>
                </div>
                <div className="rounded-xl bg-white border border-stone-200/80 p-3 min-w-0">
                  <p className="text-[10px] font-semibold text-stone-500 uppercase">Conversion</p>
                  <p className="text-xl font-extrabold text-brand-700 tabular-nums mt-0.5">
                    {total > 0 ? Math.round((hired / total) * 100) : 0}%
                  </p>
                </div>
              </div>
              {(funnelConversions?.length ?? 0) > 0 && (
                <div className="pt-2 border-t border-stone-200/80 space-y-1.5">
                  {funnelConversions!.slice(0, 4).map((fc) => (
                    <div key={`${fc.from}-${fc.to}`} className="flex items-center justify-between gap-2 text-xs min-w-0">
                      <span className="text-stone-500 break-words min-w-0">{fc.from} → {fc.to}</span>
                      <span className="font-bold text-stone-800 tabular-nums flex-shrink-0">{fc.rate}%</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
