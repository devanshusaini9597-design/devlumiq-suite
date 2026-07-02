'use client';

import { ReactNode } from 'react';
import { useDragScroll } from '@/hooks/useDragScroll';
import { cx } from '@/components/hrms/ui';

/**
 * Drag-to-scroll horizontal pill row used for filter chips across the HRMS.
 * - Hides the native scrollbar (no track shown)
 * - Click-and-drag to pan with the mouse (touch keeps native swipe)
 * - Children control their own active styling — `ChipRow` only handles layout
 */
export function ChipRow({ children, className }: { children: ReactNode; className?: string }) {
  const ref = useDragScroll<HTMLDivElement>();
  return (
    <div
      ref={ref}
      className={cx(
        'flex items-center gap-1.5 overflow-x-auto no-scrollbar drag-scroll min-w-0 -mx-1 px-1',
        className,
      )}
    >
      {children}
    </div>
  );
}

/**
 * Shared chip styles. Active state uses the brand colour for clear feedback.
 * Pass `count` to render a count badge on the right.
 */
export function chipClass(active: boolean) {
  return cx(
    'px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap inline-flex items-center gap-1.5 border transition-all duration-150',
    active
      ? 'bg-brand-600 text-white border-brand-600 shadow-sm shadow-brand-500/25'
      : 'bg-white text-stone-600 border-stone-200 hover:border-stone-300 hover:text-stone-900 hover:bg-stone-50',
  );
}

export function chipCountBadge(active: boolean) {
  return cx(
    'text-[10px] font-bold px-1.5 py-px rounded-full tabular-nums',
    active ? 'bg-white/20 text-white' : 'bg-stone-100 text-stone-500',
  );
}
