'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import {
  Mail,
  Phone,
  Lock,
  Search,
  GripVertical,
  Info,
  StickyNote,
  ClipboardList,
  Calendar,
  RefreshCw,
  ExternalLink,
} from 'lucide-react';
import { useDragScroll } from '@/hooks/useDragScroll';

type StageConfig = {
  color: string;
  bgColor: string;
  borderColor: string;
};

type Props = {
  applicationId: string;
  candidateId: string;
  name: string;
  email?: string;
  phone?: string;
  jobTitle: string;
  source?: string;
  currentStage: string;
  stages: string[];
  stageConfig: (stage: string, index: number) => StageConfig;
  canMove?: boolean;
  onMoveToStage?: (applicationId: string, stage: string) => void;
};

function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return (name[0] || '?').toUpperCase();
}

export function CandidatePipelineRow({
  applicationId,
  candidateId,
  name,
  email,
  phone,
  jobTitle,
  source,
  currentStage,
  stages,
  stageConfig,
  canMove = true,
  onMoveToStage,
}: Props) {
  const scrollRef = useDragScroll<HTMLDivElement>('x');
  const currentIdx = Math.max(
    0,
    stages.findIndex((s) => s.toLowerCase() === currentStage.toLowerCase()),
  );

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-2xl border border-stone-200/90 bg-stone-50/40 overflow-hidden shadow-sm hover:shadow-md transition-shadow"
    >
      {/* Mini identity bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 bg-white border-b border-stone-100">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-emerald-400 to-teal-500 text-white text-xs font-bold flex items-center justify-center flex-shrink-0">
            {initials(name)}
          </div>
          <div className="min-w-0">
            <Link
              href={`/dashboard/candidates/${candidateId}`}
              className="text-sm font-bold text-stone-900 truncate block hover:text-brand-700 uppercase tracking-wide"
            >
              {name}
            </Link>
            <p className="text-[10px] text-stone-400 truncate">
              {jobTitle}
              {source ? ` · ${source}` : ''}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="text-[10px] font-bold uppercase tracking-wider text-brand-700 bg-brand-50 border border-brand-200/70 px-2 py-0.5 rounded-md">
            {currentStage}
          </span>
          <Link
            href={`/dashboard/candidates/${candidateId}`}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 text-[11px] font-semibold border border-emerald-200/70 hover:bg-emerald-100"
          >
            Manage
          </Link>
        </div>
      </div>

      {/* Stage board cards — one card slot per stage for THIS candidate */}
      <div
        ref={scrollRef}
        className="flex gap-3 overflow-x-auto scrollbar-hide px-4 py-4 scroll-smooth"
        style={{ WebkitOverflowScrolling: 'touch' }}
      >
        {stages.map((stage, idx) => {
          const cfg = stageConfig(stage, idx);
          const isCurrent = idx === currentIdx;
          const isPast = idx < currentIdx;
          const isFuture = idx > currentIdx;

          return (
            <div
              key={stage}
              className={`flex-shrink-0 w-[220px] sm:w-[240px] rounded-2xl border-2 overflow-hidden flex flex-col transition-all ${
                isCurrent
                  ? `${cfg.borderColor} bg-white shadow-lg shadow-brand-500/10 ring-1 ring-brand-300/40`
                  : isPast
                    ? 'border-stone-200 bg-stone-100/80'
                    : 'border-dashed border-sky-300/80 bg-sky-50/30'
              }`}
              style={{ minHeight: 168 }}
            >
              {/* Stage header */}
              <div
                className={`flex items-center justify-between gap-2 px-3 py-2 border-b ${
                  isCurrent
                    ? `${cfg.bgColor} ${cfg.borderColor}`
                    : isPast
                      ? 'bg-stone-100 border-stone-200'
                      : 'bg-sky-50/50 border-sky-200/60'
                }`}
              >
                <span
                  className={`text-[11px] font-bold uppercase tracking-wide truncate ${
                    isCurrent ? cfg.color : isPast ? 'text-stone-500' : 'text-sky-700'
                  }`}
                >
                  {stage}
                </span>
                {isCurrent && (
                  <span className="text-[9px] font-extrabold uppercase tracking-wider px-1.5 py-0.5 rounded bg-emerald-500 text-white flex-shrink-0">
                    Now
                  </span>
                )}
                {isPast && (
                  <Lock className="w-3.5 h-3.5 text-stone-400 flex-shrink-0" />
                )}
              </div>

              {/* Stage body */}
              <div className="flex-1 p-2.5 flex flex-col">
                {isPast && (
                  <div className="flex-1 flex flex-col items-center justify-center text-center gap-1.5 opacity-60">
                    <Lock className="w-8 h-8 text-stone-300" />
                    <span className="text-[10px] font-bold uppercase tracking-widest text-stone-400">
                      Locked
                    </span>
                  </div>
                )}

                {isCurrent && (
                  <div className="flex-1 rounded-xl border border-stone-200 bg-white p-2.5 shadow-sm relative">
                    <GripVertical className="absolute top-2 left-1.5 w-3.5 h-3.5 text-stone-300" />
                    <div className="pl-4 flex items-start gap-2">
                      <div className="w-9 h-9 rounded-full bg-gradient-to-br from-emerald-400 to-teal-600 text-white text-xs font-bold flex items-center justify-center flex-shrink-0">
                        {initials(name)}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start gap-1">
                          <p className="text-[11px] font-bold text-stone-900 leading-tight line-clamp-2 uppercase">
                            {name}
                          </p>
                          <Info className="w-3 h-3 text-amber-500 flex-shrink-0 mt-0.5" />
                        </div>
                        <span className="inline-block mt-1 max-w-full truncate text-[9px] font-semibold text-stone-500 bg-stone-100 border border-stone-200 px-1.5 py-0.5 rounded-full">
                          {jobTitle}
                        </span>
                        <div className="mt-1.5 space-y-0.5">
                          {email && (
                            <a
                              href={`mailto:${email}`}
                              className="flex items-center gap-1 text-[10px] text-stone-500 hover:text-brand-600 truncate"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <Mail className="w-2.5 h-2.5 flex-shrink-0" />
                              <span className="truncate">{email}</span>
                            </a>
                          )}
                          {phone && (
                            <a
                              href={`tel:${phone}`}
                              className="flex items-center gap-1 text-[10px] text-stone-500 hover:text-brand-600 truncate"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <Phone className="w-2.5 h-2.5 flex-shrink-0" />
                              <span className="truncate">{phone}</span>
                            </a>
                          )}
                        </div>
                      </div>
                      <Link
                        href={`/dashboard/candidates/${candidateId}`}
                        className="p-1 rounded-md text-stone-400 hover:text-brand-600 hover:bg-brand-50 flex-shrink-0"
                        title="Open profile"
                      >
                        <ExternalLink className="w-3 h-3" />
                      </Link>
                    </div>
                  </div>
                )}

                {isFuture && (
                  <button
                    type="button"
                    disabled={!canMove || !onMoveToStage}
                    onClick={() => onMoveToStage?.(applicationId, stage)}
                    className="flex-1 w-full rounded-xl border-2 border-dashed border-sky-300/70 bg-white/60 hover:bg-sky-50 hover:border-sky-400 flex flex-col items-center justify-center gap-1.5 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                    title={canMove ? `Move to ${stage}` : stage}
                  >
                    <Search className="w-6 h-6 text-sky-400" />
                    <span className="text-[10px] font-bold uppercase tracking-widest text-sky-600">
                      Place here
                    </span>
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Hiring review actions */}
      <div className="flex flex-wrap items-center gap-2 px-4 py-2.5 border-t border-stone-100 bg-white">
        <span className="text-[10px] font-bold uppercase tracking-wider text-stone-400 mr-1">
          Hiring review
        </span>
        <Link
          href={`/dashboard/candidates/${candidateId}`}
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full border border-stone-200 bg-stone-50 text-[11px] font-semibold text-stone-600 hover:border-brand-300 hover:text-brand-700 hover:bg-brand-50"
        >
          <StickyNote className="w-3 h-3" /> Notes
        </Link>
        <Link
          href={`/dashboard/premium/scoring?candidate=${candidateId}`}
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full border border-stone-200 bg-stone-50 text-[11px] font-semibold text-stone-600 hover:border-brand-300 hover:text-brand-700 hover:bg-brand-50"
        >
          <ClipboardList className="w-3 h-3" /> Scorecard
        </Link>
        <Link
          href={`/dashboard/calendar`}
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full border border-stone-200 bg-stone-50 text-[11px] font-semibold text-stone-600 hover:border-brand-300 hover:text-brand-700 hover:bg-brand-50"
        >
          <Calendar className="w-3 h-3" /> Interview
        </Link>
        <Link
          href={`/dashboard/settings/audit-log`}
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full border border-stone-200 bg-stone-50 text-[11px] font-semibold text-stone-600 hover:border-brand-300 hover:text-brand-700 hover:bg-brand-50"
        >
          <RefreshCw className="w-3 h-3" /> Audit
        </Link>
      </div>
    </motion.div>
  );
}
