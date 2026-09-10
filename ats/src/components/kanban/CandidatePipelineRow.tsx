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

  const scrollByCards = useCallback(
    (dir: -1 | 1) => {
      const el = scrollRef.current;
      if (!el) return;
      const card = el.querySelector<HTMLElement>('[data-stage-card]');
      const step = (card?.offsetWidth ?? 240) + 12;
      el.scrollBy({ left: dir * step, behavior: 'smooth' });
    },
    [scrollRef],
  );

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
      className="rounded-2xl border border-stone-200 bg-white shadow-sm hover:shadow-md transition-shadow min-w-0"
    >
      {/* Identity — single place for profile + stage */}
      <div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-stone-100">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-full bg-gradient-to-br from-emerald-400 to-teal-500 text-white text-xs font-bold flex items-center justify-center flex-shrink-0">
            {initials(name)}
          </div>
          <div className="min-w-0">
            <Link
              href={`/dashboard/candidates/${candidateId}`}
              className="text-sm font-semibold text-stone-900 hover:text-brand-700 truncate block"
              title={name}
            >
              {name}
            </Link>
            <p className="text-xs text-stone-500 truncate" title={`${jobTitle}${source ? ` · ${source}` : ''}`}>
              {jobTitle}
              {source ? ` · ${source}` : ''}
            </p>
          </div>
        </div>
        <span className="flex-shrink-0 text-xs font-semibold text-brand-700 bg-brand-50 border border-brand-200/70 px-2.5 py-1 rounded-lg">
          {currentStage}
        </span>
      </div>

      {/* Stage strip */}
      <div className="relative min-w-0 bg-stone-50/50">
        <button
          type="button"
          data-no-drag-scroll
          onClick={() => scrollByCards(-1)}
          className="absolute left-1.5 top-1/2 -translate-y-1/2 z-10 w-8 h-8 rounded-full border border-stone-200 bg-white shadow-sm text-stone-600 hover:text-brand-700 flex items-center justify-center"
          aria-label="Previous stages"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>
        <button
          type="button"
          data-no-drag-scroll
          onClick={() => scrollByCards(1)}
          className="absolute right-1.5 top-1/2 -translate-y-1/2 z-10 w-8 h-8 rounded-full border border-stone-200 bg-white shadow-sm text-stone-600 hover:text-brand-700 flex items-center justify-center"
          aria-label="Next stages"
        >
          <ChevronRight className="w-4 h-4" />
        </button>

        <div
          ref={scrollRef}
          className="flex gap-3 overflow-x-auto scrollbar-hide px-11 py-4 scroll-smooth min-w-0"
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
                className={`flex-shrink-0 w-[200px] sm:w-[220px] rounded-xl border flex flex-col min-h-[148px] ${
                  isCurrent
                    ? `${cfg.borderColor} bg-white shadow-md ring-1 ring-brand-200/50`
                    : isPast
                      ? 'border-stone-200 bg-stone-100/70'
                      : 'border-dashed border-sky-300 bg-white'
                }`}
              >
                <div
                  className={`flex items-center justify-between gap-2 px-3 py-2 border-b flex-shrink-0 ${
                    isCurrent
                      ? `${cfg.bgColor} ${cfg.borderColor}`
                      : isPast
                        ? 'bg-stone-100 border-stone-200'
                        : 'bg-sky-50/60 border-sky-200/70'
                  }`}
                >
                  <span
                    className={`text-xs font-semibold truncate ${
                      isCurrent ? cfg.color : isPast ? 'text-stone-500' : 'text-sky-700'
                    }`}
                    title={stage}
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

                <div className="flex-1 p-2.5 flex flex-col min-h-0">
                  {isPast && (
                    <div className="flex-1 flex flex-col items-center justify-center gap-1 text-center">
                      <Lock className="w-5 h-5 text-stone-300" />
                      <span className="text-xs text-stone-500">Completed</span>
                    </div>
                  )}

                  {isCurrent && (
                    <div className="flex-1 rounded-lg border border-stone-200 bg-white p-2.5 min-w-0">
                      <p className="text-sm font-semibold text-stone-900 break-words leading-snug">
                        {name}
                      </p>
                      <p className="mt-1 text-xs text-stone-500 break-words leading-snug">{jobTitle}</p>
                      {(email || phone) && (
                        <div className="mt-2 space-y-1 min-w-0">
                          {email && (
                            <p className="flex items-start gap-1.5 text-xs text-stone-500 min-w-0">
                              <Mail className="w-3 h-3 flex-shrink-0 mt-0.5" />
                              <span className="break-all">{email}</span>
                            </p>
                          )}
                          {phone && (
                            <p className="flex items-start gap-1.5 text-xs text-stone-500 min-w-0">
                              <Phone className="w-3 h-3 flex-shrink-0 mt-0.5" />
                              <span className="break-all">{phone}</span>
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  )}

                  {isFuture && (
                    <button
                      type="button"
                      disabled={!canMove || !onMoveToStage}
                      onClick={() => onMoveToStage?.(applicationId, stage)}
                      className="flex-1 w-full rounded-lg border border-dashed border-sky-300 bg-sky-50/40 hover:bg-sky-50 hover:border-sky-400 flex flex-col items-center justify-center gap-1.5 transition-colors disabled:opacity-50 disabled:cursor-not-allowed px-2 py-3"
                      title={canMove ? `Move to ${stage}` : stage}
                    >
                      <ArrowRight className="w-4 h-4 text-sky-600" />
                      <span className="text-xs font-semibold text-sky-700 text-center leading-snug break-words">
                        Move to {stage}
                      </span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </motion.div>
  );
}
