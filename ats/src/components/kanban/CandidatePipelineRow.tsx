'use client';

import { useCallback, useEffect } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import {
  Mail,
  Phone,
  Lock,
  ChevronLeft,
  ChevronRight,
  ArrowRight,
  UserRound,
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

  const scrollByCards = useCallback((dir: -1 | 1) => {
    const el = scrollRef.current;
    if (!el) return;
    const card = el.querySelector<HTMLElement>('[data-stage-card]');
    const step = (card?.offsetWidth ?? 240) + 12;
    el.scrollBy({ left: dir * step, behavior: 'smooth' });
  }, [scrollRef]);

  // Trackpad / Shift+wheel horizontal scroll on the stage strip
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      if (el.scrollWidth <= el.clientWidth + 1) return;
      const dx = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.shiftKey ? e.deltaY : 0;
      if (dx === 0) return;
      el.scrollLeft += dx;
      e.preventDefault();
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [scrollRef]);

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-2xl border border-stone-200/90 bg-stone-50/40 overflow-hidden shadow-sm hover:shadow-md transition-shadow min-w-0"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 bg-white border-b border-stone-100">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-emerald-400 to-teal-500 text-white text-xs font-bold flex items-center justify-center flex-shrink-0">
            {initials(name)}
          </div>
          <div className="min-w-0">
            <Link
              href={`/dashboard/candidates/${candidateId}`}
              className="text-sm font-semibold text-stone-900 truncate block hover:text-brand-700"
            >
              {name}
            </Link>
            <p className="text-xs text-stone-500 truncate">
              {jobTitle}
              {source ? ` · ${source}` : ''}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-[11px] font-semibold text-brand-700 bg-brand-50 border border-brand-200/70 px-2.5 py-1 rounded-lg">
            {currentStage}
          </span>
          <Link
            href={`/dashboard/candidates/${candidateId}`}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-stone-900 text-white text-xs font-semibold hover:bg-stone-800 transition-colors"
          >
            <UserRound className="w-3.5 h-3.5" />
            View profile
          </Link>
        </div>
      </div>

      <div className="relative min-w-0">
        <button
          type="button"
          data-no-drag-scroll
          onClick={() => scrollByCards(-1)}
          className="absolute left-1 top-1/2 -translate-y-1/2 z-10 w-8 h-8 rounded-full border border-stone-200 bg-white/95 shadow-md text-stone-600 hover:bg-white hover:text-brand-700 flex items-center justify-center"
          aria-label="Scroll stages left"
          title="Previous stages"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>
        <button
          type="button"
          data-no-drag-scroll
          onClick={() => scrollByCards(1)}
          className="absolute right-1 top-1/2 -translate-y-1/2 z-10 w-8 h-8 rounded-full border border-stone-200 bg-white/95 shadow-md text-stone-600 hover:bg-white hover:text-brand-700 flex items-center justify-center"
          aria-label="Scroll stages right"
          title="Next stages"
        >
          <ChevronRight className="w-4 h-4" />
        </button>

        <div
          ref={scrollRef}
          className="flex gap-3 overflow-x-auto scrollbar-hide px-10 py-4 scroll-smooth min-w-0"
          style={{ WebkitOverflowScrolling: 'touch', touchAction: 'pan-x' }}
        >
          {stages.map((stage, idx) => {
            const cfg = stageConfig(stage, idx);
            const isCurrent = idx === currentIdx;
            const isPast = idx < currentIdx;
            const isFuture = idx > currentIdx;

            return (
              <div
                key={stage}
                data-stage-card
                className={`flex-shrink-0 w-[220px] sm:w-[240px] rounded-2xl border-2 overflow-hidden flex flex-col transition-all ${
                  isCurrent
                    ? `${cfg.borderColor} bg-white shadow-lg shadow-brand-500/10 ring-1 ring-brand-300/40`
                    : isPast
                      ? 'border-stone-200 bg-stone-100/80'
                      : 'border-dashed border-sky-300/80 bg-sky-50/30'
                }`}
                style={{ minHeight: 168 }}
              >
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
                    className={`text-[11px] font-semibold tracking-wide truncate ${
                      isCurrent ? cfg.color : isPast ? 'text-stone-500' : 'text-sky-700'
                    }`}
                  >
                    {stage}
                  </span>
                  {isCurrent && (
                    <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-emerald-500 text-white flex-shrink-0">
                      Current
                    </span>
                  )}
                  {isPast && <Lock className="w-3.5 h-3.5 text-stone-400 flex-shrink-0" />}
                </div>

                <div className="flex-1 p-2.5 flex flex-col">
                  {isPast && (
                    <div className="flex-1 flex flex-col items-center justify-center text-center gap-1.5 opacity-70">
                      <Lock className="w-7 h-7 text-stone-300" />
                      <span className="text-xs font-medium text-stone-500">Completed</span>
                    </div>
                  )}

                  {isCurrent && (
                    <div className="flex-1 rounded-xl border border-stone-200 bg-white p-3 shadow-sm">
                      <div className="flex items-start gap-2.5">
                        <div className="w-9 h-9 rounded-full bg-gradient-to-br from-emerald-400 to-teal-600 text-white text-xs font-bold flex items-center justify-center flex-shrink-0">
                          {initials(name)}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-semibold text-stone-900 leading-tight line-clamp-2">
                            {name}
                          </p>
                          <p className="mt-1 text-xs text-stone-500 truncate">{jobTitle}</p>
                          <div className="mt-2 space-y-1">
                            {email && (
                              <a
                                href={`mailto:${email}`}
                                className="flex items-center gap-1.5 text-xs text-stone-500 hover:text-brand-600 truncate"
                                onClick={(e) => e.stopPropagation()}
                              >
                                <Mail className="w-3 h-3 flex-shrink-0" />
                                <span className="truncate">{email}</span>
                              </a>
                            )}
                            {phone && (
                              <a
                                href={`tel:${phone}`}
                                className="flex items-center gap-1.5 text-xs text-stone-500 hover:text-brand-600 truncate"
                                onClick={(e) => e.stopPropagation()}
                              >
                                <Phone className="w-3 h-3 flex-shrink-0" />
                                <span className="truncate">{phone}</span>
                              </a>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {isFuture && (
                    <button
                      type="button"
                      disabled={!canMove || !onMoveToStage}
                      onClick={() => onMoveToStage?.(applicationId, stage)}
                      className="flex-1 w-full rounded-xl border-2 border-dashed border-sky-300/70 bg-white/60 hover:bg-sky-50 hover:border-sky-400 flex flex-col items-center justify-center gap-1.5 transition-colors disabled:opacity-50 disabled:cursor-not-allowed px-2"
                      title={canMove ? `Move to ${stage}` : stage}
                    >
                      <ArrowRight className="w-5 h-5 text-sky-500" />
                      <span className="text-xs font-semibold text-sky-700">Move to {stage}</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 px-4 py-2.5 border-t border-stone-100 bg-white">
        <span className="text-[11px] font-semibold text-stone-400 mr-1">Quick actions</span>
        <Link
          href={`/dashboard/candidates/${candidateId}`}
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-stone-200 bg-stone-50 text-xs font-semibold text-stone-600 hover:border-brand-300 hover:text-brand-700 hover:bg-brand-50"
        >
          <UserRound className="w-3 h-3" /> Profile
        </Link>
        {email && (
          <a
            href={`mailto:${email}`}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-stone-200 bg-stone-50 text-xs font-semibold text-stone-600 hover:border-brand-300 hover:text-brand-700 hover:bg-brand-50"
          >
            <Mail className="w-3 h-3" /> Email
          </a>
        )}
        {phone && (
          <a
            href={`tel:${phone}`}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-stone-200 bg-stone-50 text-xs font-semibold text-stone-600 hover:border-brand-300 hover:text-brand-700 hover:bg-brand-50"
          >
            <Phone className="w-3 h-3" /> Call
          </a>
        )}
      </div>
    </motion.div>
  );
}
