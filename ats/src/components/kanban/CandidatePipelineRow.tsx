'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import { Mail, ExternalLink, Check } from 'lucide-react';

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
  jobTitle: string;
  source?: string;
  currentStage: string;
  stages: string[];
  stageConfig: (stage: string, index: number) => StageConfig;
  canMove?: boolean;
  onMoveToStage?: (applicationId: string, stage: string) => void;
};

export function CandidatePipelineRow({
  applicationId,
  candidateId,
  name,
  email,
  jobTitle,
  source,
  currentStage,
  stages,
  stageConfig,
  canMove = true,
  onMoveToStage,
}: Props) {
  const currentIdx = Math.max(
    0,
    stages.findIndex((s) => s.toLowerCase() === currentStage.toLowerCase()),
  );

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-2xl border border-stone-200/80 bg-white hover:border-brand-200 hover:shadow-md transition-all overflow-hidden"
    >
      <div className="flex flex-col xl:flex-row xl:items-stretch gap-0">
        {/* Candidate identity — one row identity */}
        <div className="flex items-center gap-3 px-4 py-3 xl:w-[280px] xl:flex-shrink-0 xl:border-r border-stone-100 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-brand-100 to-teal-100 flex items-center justify-center font-bold text-brand-700 text-sm flex-shrink-0 border border-white shadow-sm">
            {(name || '?')[0]?.toUpperCase()}
          </div>
          <div className="min-w-0 flex-1">
            <Link
              href={`/dashboard/candidates/${candidateId}`}
              className="font-bold text-stone-900 text-sm truncate block hover:text-brand-700"
            >
              {name}
            </Link>
            <p className="text-[11px] text-stone-500 truncate" title={jobTitle}>
              {jobTitle}
              {source ? ` · ${source}` : ''}
            </p>
          </div>
          <div className="flex items-center gap-0.5 flex-shrink-0">
            {email && (
              <a
                href={`mailto:${email}`}
                className="p-1.5 rounded-lg text-brand-500 hover:bg-brand-50"
                title="Email"
                onClick={(e) => e.stopPropagation()}
              >
                <Mail className="w-3.5 h-3.5" />
              </a>
            )}
            <Link
              href={`/dashboard/candidates/${candidateId}`}
              className="p-1.5 rounded-lg text-stone-400 hover:bg-stone-100 hover:text-stone-600"
              title="Profile"
            >
              <ExternalLink className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        {/* One-row stage track for THIS candidate only */}
        <div className="flex-1 min-w-0 px-3 py-3 overflow-x-auto scrollbar-hide">
          <div className="flex items-center gap-1 min-w-max">
            {stages.map((stage, idx) => {
              const cfg = stageConfig(stage, idx);
              const isCurrent = idx === currentIdx;
              const isPast = idx < currentIdx;
              const isRejectedLike =
                stage === 'Rejected' || stage === 'Dropped';

              return (
                <div key={stage} className="flex items-center gap-1">
                  <button
                    type="button"
                    disabled={!canMove || isCurrent || !onMoveToStage}
                    onClick={() => onMoveToStage?.(applicationId, stage)}
                    title={
                      isCurrent
                        ? `Current: ${stage}`
                        : canMove
                          ? `Move to ${stage}`
                          : stage
                    }
                    className={`relative flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border transition-all whitespace-nowrap ${
                      isCurrent
                        ? `${cfg.bgColor} ${cfg.color} ${cfg.borderColor} ring-2 ring-offset-1 ring-brand-400 shadow-sm`
                        : isPast && !isRejectedLike
                          ? 'bg-stone-50 text-stone-500 border-stone-200'
                          : 'bg-white text-stone-500 border-stone-200 hover:border-brand-300 hover:text-brand-700 hover:bg-brand-50/50'
                    } disabled:cursor-default`}
                  >
                    {isPast && !isCurrent ? (
                      <Check className="w-3 h-3 text-emerald-500 flex-shrink-0" />
                    ) : (
                      <span
                        className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${
                          isCurrent
                            ? cfg.bgColor.replace('50', '500')
                            : 'bg-stone-300'
                        }`}
                      />
                    )}
                    {stage}
                  </button>
                  {idx < stages.length - 1 && (
                    <div
                      className={`w-4 h-0.5 flex-shrink-0 rounded-full ${
                        idx < currentIdx ? 'bg-brand-300' : 'bg-stone-200'
                      }`}
                    />
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </motion.div>
  );
}
