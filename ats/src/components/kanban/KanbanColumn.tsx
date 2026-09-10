'use client';

import { useDroppable } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { motion } from 'framer-motion';
import { KanbanCard } from './KanbanCard';
import { useDragScroll } from '@/hooks/useDragScroll';

type Candidate = {
  id: string;
  candidateId?: string;
  name: string;
  position: string;
  source: string;
  status: string;
  email?: string;
  createdAt?: string;
  phone?: string;
};

type StageConfig = {
  color: string;
  bgColor: string;
  borderColor: string;
  icon: string;
  description: string;
};

export function KanbanColumn({
  id,
  title,
  candidates,
  count,
  footer,
  config,
  allStages,
  currentStage,
  onMoveToStage,
  canMove,
  compact = false,
}: {
  id: string;
  title: string;
  candidates: Candidate[];
  count: number;
  footer?: React.ReactNode;
  config?: StageConfig;
  allStages?: string[];
  currentStage?: string;
  onMoveToStage?: (cardId: string, targetStage: string) => void;
  canMove?: boolean;
  compact?: boolean;
}) {
  const { setNodeRef, isOver } = useDroppable({ id });
  const itemIds = candidates.map((c) => c.id);
  const scrollRef = useDragScroll<HTMLDivElement>('y');

  const columnConfig = config || {
    color: 'text-stone-600',
    bgColor: 'bg-stone-50',
    borderColor: 'border-stone-200',
    icon: 'stone',
    description: '',
  };

  const setRefs = (node: HTMLDivElement | null) => {
    setNodeRef(node);
  };

  return (
    <motion.div
      id={`column-${id}`}
      ref={setRefs}
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className={`flex-shrink-0 rounded-2xl border-2 transition-all duration-300 flex flex-col overflow-hidden ${
        isOver
          ? 'border-brand-500/60 bg-brand-50/30 shadow-lg shadow-brand-500/10 scale-[1.01]'
          : `${columnConfig.borderColor} ${columnConfig.bgColor} hover:shadow-md`
      }`}
      style={{
        width: 'clamp(220px, calc((100vw - 16rem) / 4), 280px)',
        height: compact ? 'min(380px, calc(100vh - 420px))' : 'min(520px, calc(100vh - 340px))',
        maxHeight: compact ? '380px' : 'calc(100vh - 280px)',
      }}
    >
      <div
        className={`px-4 py-3 border-b ${columnConfig.borderColor} flex-shrink-0 bg-white/70 backdrop-blur-sm`}
      >
        <div className="flex items-center justify-between gap-2 min-w-0">
          <div className="flex items-center gap-2 min-w-0">
            <div
              className={`w-2.5 h-2.5 rounded-full flex-shrink-0 ${columnConfig.bgColor.replace('50', '500')}`}
            />
            <h3 className={`font-bold text-sm truncate ${columnConfig.color}`} title={title}>
              {title}
            </h3>
          </div>
          <span
            className={`text-xs font-bold ${columnConfig.color} bg-white/90 px-2.5 py-1 rounded-full border ${columnConfig.borderColor} flex-shrink-0`}
          >
            {count}
          </span>
        </div>
        {columnConfig.description ? (
          <p className="text-[10px] text-stone-500 mt-1 truncate">{columnConfig.description}</p>
        ) : null}
      </div>

      <SortableContext items={itemIds} strategy={verticalListSortingStrategy}>
        <div
          ref={scrollRef}
          className="p-3 space-y-3 overflow-y-auto overflow-x-hidden flex-1 min-h-0 scrollbar-hide scroll-smooth"
          style={{ WebkitOverflowScrolling: 'touch' }}
        >
          {candidates.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-28 text-center pointer-events-none">
              <div
                className={`w-11 h-11 rounded-xl ${columnConfig.bgColor} flex items-center justify-center mb-2 border ${columnConfig.borderColor}`}
              >
                <span className="text-lg opacity-60">∅</span>
              </div>
              <p className="text-xs text-stone-400 font-medium">No candidates</p>
            </div>
          ) : (
            candidates.map((c) => (
              <KanbanCard
                key={c.id}
                candidate={c}
                stageColor={columnConfig.color}
                allStages={allStages}
                currentStage={currentStage || id}
                onMoveToStage={
                  onMoveToStage ? (targetStage) => onMoveToStage(c.id, targetStage) : undefined
                }
                canMove={canMove}
              />
            ))
          )}
        </div>
      </SortableContext>

      {footer && (
        <div
          className={`p-3 border-t ${columnConfig.borderColor} flex-shrink-0 bg-white/60`}
        >
          {footer}
        </div>
      )}
    </motion.div>
  );
}
