'use client';

import { FileQuestion } from 'lucide-react';
import type { ReactNode } from 'react';

interface EmptyStateProps {
  /** Primary headline */
  message: string;
  /** Supporting guidance */
  subMessage?: string;
  /** Lucide (or compatible) icon component */
  icon?: React.ElementType;
  /** Optional CTA below the copy */
  action?: ReactNode;
  className?: string;
}

export function EmptyState({
  message,
  subMessage,
  icon: Icon = FileQuestion,
  action,
  className = '',
}: EmptyStateProps) {
  return (
    <div
      className={`flex flex-col items-center justify-center py-14 px-6 text-center ${className}`}
      role="status"
      aria-label={message}
    >
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-stone-200/80 bg-gradient-to-br from-stone-50 to-stone-100/80 shadow-sm">
        <Icon className="h-7 w-7 text-stone-500" strokeWidth={1.75} aria-hidden />
      </div>
      <p className="text-[15px] font-semibold tracking-tight text-stone-800">{message}</p>
      {subMessage && (
        <p className="mt-1.5 max-w-sm text-sm leading-relaxed text-stone-500">{subMessage}</p>
      )}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
