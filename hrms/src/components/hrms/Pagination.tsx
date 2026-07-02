'use client';

import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from 'lucide-react';
import { cx } from '@/components/hrms/ui';
import { useLocale } from '@/components/providers/LocaleProvider';

interface PaginationProps {
  page: number;
  totalPages: number;
  total: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  onPageSizeChange?: (size: number) => void;
  pageSizeOptions?: number[];
  loading?: boolean;
}

/**
 * Pagination — numbered pages with ellipsis, jump-to-first/last,
 * rows-per-page selector and a "Showing X–Y of Z" summary. Designed to be
 * drop-in for any HRMS list page.
 */
export function Pagination({
  page,
  totalPages,
  total,
  pageSize,
  onPageChange,
  onPageSizeChange,
  pageSizeOptions = [10, 25, 50, 100],
  loading,
}: PaginationProps) {
  const { t } = useLocale();
  if (totalPages <= 1 && !onPageSizeChange) return null;

  const pages = buildPageList(page, totalPages);
  const start = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const end = Math.min(page * pageSize, total);

  return (
    <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 px-4 py-3 border-t border-stone-100/80 bg-stone-50/40">
      <div className="flex items-center gap-3 text-xs text-stone-500">
        <span>
          {t('common.showing')} <span className="font-semibold text-stone-700 tabular-nums">{start}</span>–<span className="font-semibold text-stone-700 tabular-nums">{end}</span> {t('common.of')} <span className="font-semibold text-stone-700 tabular-nums">{total}</span>
        </span>
        {onPageSizeChange && (
          <label className="hidden sm:inline-flex items-center gap-1.5">
            <span className="text-stone-500">{t('common.rows')}</span>
            <select
              value={pageSize}
              onChange={(e) => onPageSizeChange(Number(e.target.value))}
              disabled={loading}
              className="text-xs font-semibold rounded-md border border-stone-200 bg-white px-1.5 py-1 text-stone-700 outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/15 disabled:opacity-50"
            >
              {pageSizeOptions.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </label>
        )}
      </div>

      <nav className="flex items-center gap-1 overflow-x-auto -mx-1 px-1" aria-label="Pagination">
        <PageBtn label={t('common.firstPage')} onClick={() => onPageChange(1)} disabled={page <= 1 || loading}>
          <ChevronsLeft className="w-4 h-4" />
        </PageBtn>
        <PageBtn label={t('common.previousPage')} onClick={() => onPageChange(Math.max(1, page - 1))} disabled={page <= 1 || loading}>
          <ChevronLeft className="w-4 h-4" />
        </PageBtn>

        {pages.map((p, i) =>
          p === '…' ? (
            <span key={`gap-${i}`} className="px-2 text-stone-400 select-none">…</span>
          ) : (
            <button
              key={p}
              onClick={() => onPageChange(p)}
              disabled={loading}
              aria-current={p === page ? 'page' : undefined}
              className={cx(
                'min-w-[34px] h-8 px-2 rounded-lg text-xs font-semibold tabular-nums transition border',
                p === page
                  ? 'bg-brand-600 text-white border-brand-600 shadow-sm shadow-brand-500/25'
                  : 'bg-white text-stone-600 border-stone-200 hover:border-stone-300 hover:text-stone-900',
                loading && 'opacity-50',
              )}
            >
              {p}
            </button>
          ),
        )}

        <PageBtn label={t('common.nextPage')} onClick={() => onPageChange(Math.min(totalPages, page + 1))} disabled={page >= totalPages || loading}>
          <ChevronRight className="w-4 h-4" />
        </PageBtn>
        <PageBtn label={t('common.lastPage')} onClick={() => onPageChange(totalPages)} disabled={page >= totalPages || loading}>
          <ChevronsRight className="w-4 h-4" />
        </PageBtn>
      </nav>
    </div>
  );
}

function PageBtn({ label, onClick, disabled, children }: { label: string; onClick: () => void; disabled?: boolean; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      disabled={disabled}
      className="w-8 h-8 inline-flex items-center justify-center rounded-lg border border-stone-200 bg-white text-stone-600 hover:text-stone-900 hover:border-stone-300 transition disabled:opacity-40 disabled:hover:border-stone-200 disabled:hover:text-stone-600"
    >
      {children}
    </button>
  );
}

function buildPageList(page: number, totalPages: number): Array<number | '…'> {
  const out: Array<number | '…'> = [];
  if (totalPages <= 7) {
    for (let i = 1; i <= totalPages; i++) out.push(i);
    return out;
  }
  out.push(1);
  if (page > 4) out.push('…');
  const start = Math.max(2, page - 1);
  const end = Math.min(totalPages - 1, page + 1);
  for (let i = start; i <= end; i++) out.push(i);
  if (page < totalPages - 3) out.push('…');
  out.push(totalPages);
  return out;
}
