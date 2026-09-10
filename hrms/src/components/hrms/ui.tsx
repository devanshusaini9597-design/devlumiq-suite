'use client';

/**
 * Shared UI primitives for the HRMS workspace.
 *
 * Design tenets:
 *  - Consistent, refined visual language across every HRMS page.
 *  - Mobile-first: every component scales down gracefully to narrow viewports.
 *  - Zero coupling to the legacy DB / components. Tailwind-only styling.
 */

import { AnimatePresence, motion } from 'framer-motion';
import Link from 'next/link';
import {
  ArrowUpRight, ArrowDownRight, ChevronRight, ChevronDown, LucideIcon, Search, Filter, Plus, Download, X,
  CheckCircle2, AlertTriangle, XCircle, Info, Check, Trash2,
} from 'lucide-react';
import { ReactNode, forwardRef, useEffect, useState, useCallback, useMemo, useRef, useLayoutEffect, useId } from 'react';
import { useLocale } from '@/components/providers/LocaleProvider';

// ─────────────────────────────────────────────────────────────────────────────
// Utility: classnames joiner (no external dep)
// ─────────────────────────────────────────────────────────────────────────────
export function cx(...parts: Array<string | false | null | undefined>) {
  return parts.filter(Boolean).join(' ');
}

// ─────────────────────────────────────────────────────────────────────────────
// PageHeader — uniform hero section for every HRMS page
// ─────────────────────────────────────────────────────────────────────────────
export interface PageHeaderProps {
  eyebrow?: string;
  title: string;
  description?: string;
  icon?: LucideIcon;
  accent?: 'brand' | 'violet' | 'amber' | 'emerald' | 'sky' | 'rose' | 'stone';
  breadcrumbs?: { label: string; href?: string }[];
  actions?: ReactNode;
  stats?: { label: string; value: string | number; delta?: number }[];
  /** Hide the decorative gradient halo + radial glow in the top-right. */
  noHalo?: boolean;
}

const ACCENTS: Record<NonNullable<PageHeaderProps['accent']>, { grad: string; ring: string; chip: string }> = {
  // brand matches ATS PageHeader / suite shell icon tile exactly
  brand:   { grad: 'from-brand-500 via-brand-600 to-teal-700', ring: 'ring-brand-500/20',   chip: 'bg-brand-50 text-brand-700 border-brand-100' },
  violet:  { grad: 'from-violet-500 to-fuchsia-600',           ring: 'ring-violet-500/20',  chip: 'bg-violet-50 text-violet-700 border-violet-100' },
  amber:   { grad: 'from-amber-500 to-orange-600',             ring: 'ring-amber-500/20',   chip: 'bg-amber-50 text-amber-700 border-amber-100' },
  emerald: { grad: 'from-emerald-500 to-green-600',            ring: 'ring-emerald-500/20', chip: 'bg-emerald-50 text-emerald-700 border-emerald-100' },
  sky:     { grad: 'from-sky-500 to-cyan-600',                 ring: 'ring-sky-500/20',     chip: 'bg-sky-50 text-sky-700 border-sky-100' },
  rose:    { grad: 'from-pink-500 to-rose-600',                ring: 'ring-rose-500/20',    chip: 'bg-rose-50 text-rose-700 border-rose-100' },
  stone:   { grad: 'from-stone-400 to-stone-600',              ring: 'ring-stone-500/20',   chip: 'bg-stone-100 text-stone-700 border-stone-200' },
};

export function PageHeader({
  eyebrow,
  title,
  description,
  icon: Icon,
  accent = 'brand',
  breadcrumbs,
  actions,
  stats,
  noHalo,
}: PageHeaderProps) {
  const a = ACCENTS[accent];
  return (
    <header className="relative overflow-hidden rounded-2xl sm:rounded-3xl bg-white border border-stone-200/80 shadow-sm">
      {!noHalo && (
        <>
          {/* decorative halo */}
          <div className={cx('pointer-events-none absolute -top-24 -right-24 w-72 h-72 rounded-full blur-3xl opacity-60 bg-gradient-to-br', a.grad)} />
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_80%_40%_at_50%_0%,rgba(13,148,136,0.05),transparent)]" />
        </>
      )}

      <div className="relative p-5 sm:p-7">
        {breadcrumbs && breadcrumbs.length > 0 && (
          <nav className="flex items-center flex-wrap gap-1 text-xs font-medium text-stone-500 mb-3">
            {breadcrumbs.map((b, i) => (
              <span key={i} className="inline-flex items-center gap-1">
                {b.href ? (
                  <Link href={b.href} className="hover:text-stone-800 transition-colors">{b.label}</Link>
                ) : (
                  <span className="text-stone-800">{b.label}</span>
                )}
                {i < breadcrumbs.length - 1 && <ChevronRight className="w-3 h-3 text-stone-300" />}
              </span>
            ))}
          </nav>
        )}

        <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-5">
          <div className="flex items-start gap-4 min-w-0">
            {Icon && (
              <div className={cx('flex-shrink-0 w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-gradient-to-br flex items-center justify-center shadow-lg shadow-brand-500/20 ring-4', a.grad, a.ring)}>
                <Icon className="w-6 h-6 sm:w-7 sm:h-7 text-white drop-shadow-sm" strokeWidth={2.5} />
              </div>
            )}
            <div className="min-w-0">
              {eyebrow && (
                <p className={cx('inline-flex items-center text-[11px] font-bold uppercase tracking-widest px-2 py-0.5 rounded-full border mb-2', a.chip)}>
                  {eyebrow}
                </p>
              )}
              <h1 className="text-2xl sm:text-3xl lg:text-[28px] font-extrabold text-stone-900 tracking-tight leading-tight" style={{ letterSpacing: '-0.025em' }}>
                {title}
              </h1>
              {description && (
                <p className="text-sm sm:text-[15px] text-stone-500 mt-1.5 max-w-2xl leading-relaxed font-medium">
                  {description}
                </p>
              )}
            </div>
          </div>

          {actions && (
            <div className="flex items-center flex-wrap gap-2 w-full sm:w-auto lg:justify-end">
              {actions}
            </div>
          )}
        </div>

        {stats && stats.length > 0 && (
          <div className="mt-5 grid grid-cols-2 md:grid-cols-4 gap-2 sm:gap-3">
            {stats.map((s) => (
              <div key={s.label} className="rounded-xl border border-stone-200/80 bg-stone-50/60 px-3 py-2.5 sm:px-4 sm:py-3">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-stone-500 truncate">{s.label}</p>
                <div className="flex items-baseline gap-2 mt-0.5">
                  <p className="text-lg sm:text-xl font-extrabold text-stone-900 leading-tight">{s.value}</p>
                  {typeof s.delta === 'number' && (
                    <span className={cx(
                      'text-[11px] font-bold inline-flex items-center gap-0.5',
                      s.delta >= 0 ? 'text-emerald-600' : 'text-rose-600'
                    )}>
                      {s.delta >= 0 ? <ArrowUpRight className="w-3 h-3" /> : <ArrowDownRight className="w-3 h-3" />}
                      {Math.abs(s.delta)}%
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </header>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// StatCard — KPI tile
// ─────────────────────────────────────────────────────────────────────────────
export interface StatCardProps {
  label: string;
  value: string | number;
  icon?: LucideIcon;
  delta?: number;
  deltaLabel?: string;
  accent?: PageHeaderProps['accent'];
  hint?: string;
}

export function StatCard({ label, value, icon: Icon, delta, deltaLabel, accent = 'brand', hint }: StatCardProps) {
  const a = ACCENTS[accent];
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ y: -2 }}
      transition={{ duration: 0.25 }}
      className="group relative overflow-hidden rounded-2xl border border-stone-200/80 bg-white p-4 sm:p-5 shadow-sm hover:shadow-md transition-all"
    >
      <div className={cx('absolute -top-8 -right-8 w-28 h-28 rounded-full blur-2xl opacity-30 bg-gradient-to-br group-hover:opacity-50 transition-opacity', a.grad)} />
      <div className="relative">
        <div className="flex items-start justify-between gap-2">
          <p className="text-[11px] sm:text-xs font-semibold uppercase tracking-wider text-stone-500">{label}</p>
          {Icon && (
            <span className={cx('w-9 h-9 rounded-xl bg-gradient-to-br flex items-center justify-center shadow-sm', a.grad)}>
              <Icon className="w-4 h-4 text-white" />
            </span>
          )}
        </div>
        <div className="flex items-baseline gap-2 mt-2 min-w-0">
          <p className="text-lg sm:text-xl font-extrabold text-stone-900 leading-none break-words">{value}</p>
          {typeof delta === 'number' && (
            <span className={cx(
              'text-xs font-bold inline-flex items-center gap-0.5',
              delta >= 0 ? 'text-emerald-600' : 'text-rose-600'
            )}>
              {delta >= 0 ? <ArrowUpRight className="w-3 h-3" /> : <ArrowDownRight className="w-3 h-3" />}
              {Math.abs(delta)}%
            </span>
          )}
        </div>
        {(deltaLabel || hint) && (
          <p className="text-[11px] text-stone-500 mt-1 truncate">{deltaLabel ?? hint}</p>
        )}
      </div>
    </motion.div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// SectionCard — container for content groups
// ─────────────────────────────────────────────────────────────────────────────
export interface SectionCardProps {
  title?: string;
  description?: string;
  actions?: ReactNode;
  children: ReactNode;
  padding?: 'sm' | 'md' | 'lg' | 'none';
  className?: string;
}

export function SectionCard({ title, description, actions, children, padding = 'md', className }: SectionCardProps) {
  const pad = padding === 'none' ? '' : padding === 'sm' ? 'p-3 sm:p-4' : padding === 'lg' ? 'p-5 sm:p-7' : 'p-4 sm:p-5';
  return (
    <section className={cx('rounded-2xl bg-white border border-stone-200/80 shadow-sm', className)}>
      {(title || actions) && (
        <header className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 px-4 sm:px-5 pt-4 sm:pt-5">
          <div className="min-w-0">
            {title && <h2 className="text-base sm:text-lg font-bold text-stone-900 leading-tight">{title}</h2>}
            {description && <p className="text-xs sm:text-sm text-stone-500 mt-0.5">{description}</p>}
          </div>
          {actions && <div className="flex items-center flex-wrap gap-2 flex-shrink-0">{actions}</div>}
        </header>
      )}
      <div className={cx(pad, title || actions ? 'pt-3 sm:pt-4' : '')}>{children}</div>
    </section>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Pill — status / badge
// ─────────────────────────────────────────────────────────────────────────────
export type PillTone = 'brand' | 'emerald' | 'amber' | 'rose' | 'sky' | 'violet' | 'stone';

const PILL_TONES: Record<PillTone, string> = {
  brand:   'bg-brand-50 text-brand-700 border-brand-100',
  emerald: 'bg-emerald-50 text-emerald-700 border-emerald-100',
  amber:   'bg-amber-50 text-amber-700 border-amber-100',
  rose:    'bg-rose-50 text-rose-700 border-rose-100',
  sky:     'bg-sky-50 text-sky-700 border-sky-100',
  violet:  'bg-violet-50 text-violet-700 border-violet-100',
  stone:   'bg-stone-100 text-stone-700 border-stone-200',
};

export function Pill({ tone = 'stone', children, icon: Icon, className }: { tone?: PillTone; children: ReactNode; icon?: LucideIcon; className?: string }) {
  return (
    <span className={cx(
      'inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[11px] font-semibold whitespace-nowrap',
      PILL_TONES[tone],
      className
    )}>
      {Icon && <Icon className="w-3 h-3" />}
      {children}
    </span>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Button — simple primary/secondary/ghost
// ─────────────────────────────────────────────────────────────────────────────
type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';
type ButtonSize = 'sm' | 'md';

// Suite-aligned with ATS `.btn-primary` / `.btn-secondary` (same gradient, radius, hover lift)
const BTN_VARIANTS: Record<ButtonVariant, string> = {
  primary: 'bg-gradient-to-r from-brand-600 via-teal-600 to-brand-700 text-white shadow-lg shadow-brand-500/25 hover:shadow-[0_12px_28px_-8px_rgba(13,148,136,0.45)] hover:-translate-y-0.5 focus:outline-none focus:ring-2 focus:ring-brand-500/30',
  secondary: 'bg-white text-stone-700 border-2 border-stone-200 hover:border-brand-300 hover:bg-brand-50/50 hover:-translate-y-0.5 hover:shadow-[0_8px_20px_-6px_rgba(13,148,136,0.15)] focus:outline-none focus:ring-2 focus:ring-brand-500/30',
  ghost: 'text-stone-700 hover:bg-stone-100 focus:outline-none focus:ring-2 focus:ring-brand-500/30',
  danger: 'bg-white text-rose-700 border-2 border-rose-200 hover:bg-rose-50 hover:border-rose-300 focus:outline-none focus:ring-2 focus:ring-rose-500/30',
};
const BTN_SIZES: Record<ButtonSize, string> = {
  sm: 'px-3 py-1.5 text-xs rounded-lg',
  md: 'px-4 py-2.5 text-sm rounded-xl',
};

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: LucideIcon;
  iconRight?: LucideIcon;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = 'secondary', size = 'md', icon: Icon, iconRight: IconRight, children, className, ...rest },
  ref
) {
  return (
    <button
      ref={ref}
      className={cx(
        'inline-flex items-center justify-center gap-1.5 font-semibold transition-all disabled:opacity-50 disabled:cursor-not-allowed active:scale-[0.97]',
        BTN_VARIANTS[variant],
        BTN_SIZES[size],
        className
      )}
      {...rest}
    >
      {Icon && <Icon className="w-4 h-4" />}
      {children}
      {IconRight && <IconRight className="w-4 h-4" />}
    </button>
  );
});

// Link-styled button (keeps spacing consistent)
export function LinkButton({ href, variant = 'secondary', size = 'md', icon: Icon, iconRight: IconRight, children, className }: {
  href: string; variant?: ButtonVariant; size?: ButtonSize; icon?: LucideIcon; iconRight?: LucideIcon; children: ReactNode; className?: string;
}) {
  return (
    <Link href={href} className={cx(
      'inline-flex items-center justify-center gap-1.5 font-semibold transition-all',
      BTN_VARIANTS[variant],
      BTN_SIZES[size],
      className
    )}>
      {Icon && <Icon className="w-4 h-4" />}
      {children}
      {IconRight && <IconRight className="w-4 h-4" />}
    </Link>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Toolbar — search + filter + primary actions
// ─────────────────────────────────────────────────────────────────────────────
export function Toolbar({
  query,
  onQueryChange,
  placeholder,
  children,
  onAdd,
  addLabel,
  onExport,
}: {
  query?: string;
  onQueryChange?: (v: string) => void;
  placeholder?: string;
  children?: ReactNode;
  onAdd?: () => void;
  addLabel?: string;
  onExport?: () => void;
}) {
  const { t } = useLocale();
  const resolvedPlaceholder = placeholder ?? t('common.search');
  const resolvedAddLabel = addLabel ?? t('common.add');
  return (
    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 sm:gap-3">
      {onQueryChange && (
        <div className="relative flex-1 min-w-0">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400" />
          <input
            type="text"
            value={query ?? ''}
            onChange={(e) => onQueryChange(e.target.value)}
            placeholder={resolvedPlaceholder}
            className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-stone-200 bg-white focus:border-brand-500 focus:ring-2 focus:ring-brand-500/15 outline-none text-sm font-medium placeholder:text-stone-400"
          />
        </div>
      )}
      <div className="flex items-center flex-wrap gap-2">
        {children}
        {onExport && <Button variant="secondary" size="md" icon={Download} onClick={onExport}>{t('common.export')}</Button>}
        {onAdd && <Button variant="primary" size="md" icon={Plus} onClick={onAdd}>{resolvedAddLabel}</Button>}
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// EmptyState — graceful empty placeholder with CTA
// ─────────────────────────────────────────────────────────────────────────────
export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
}: {
  icon?: LucideIcon;
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="text-center px-6 py-12">
      {Icon && (
        <div className="mx-auto w-14 h-14 rounded-2xl bg-gradient-to-br from-stone-100 to-stone-50 border border-stone-200 flex items-center justify-center mb-4">
          <Icon className="w-7 h-7 text-stone-400" />
        </div>
      )}
      <h3 className="text-base font-bold text-stone-900">{title}</h3>
      {description && <p className="text-sm text-stone-500 mt-1 max-w-sm mx-auto">{description}</p>}
      {action && <div className="mt-4 flex justify-center">{action}</div>}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Skeleton
// ─────────────────────────────────────────────────────────────────────────────
export function Skeleton({ className }: { className?: string }) {
  return <div className={cx('animate-pulse rounded-md bg-stone-200/70', className)} />;
}

// ─────────────────────────────────────────────────────────────────────────────
// Avatar (initials-based)
// ─────────────────────────────────────────────────────────────────────────────
export function Avatar({ name, size = 36, tone, photoUrl }: { name: string; size?: number; tone?: string; photoUrl?: string | null }) {
  const initials = name
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('');
  // Deterministic tone from name hash
  const palette = [
    'from-brand-500 to-teal-600',
    'from-violet-500 to-fuchsia-600',
    'from-amber-500 to-orange-600',
    'from-emerald-500 to-green-600',
    'from-sky-500 to-indigo-600',
    'from-pink-500 to-rose-600',
  ];
  const hash = Array.from(name).reduce((a, c) => a + c.charCodeAt(0), 0);
  const g = tone ?? palette[hash % palette.length];
  if (photoUrl) {
    return (
      <span
        className="inline-flex items-center justify-center rounded-full overflow-hidden shadow-sm ring-1 ring-black/10 shrink-0"
        style={{ width: size, height: size }}
        aria-hidden
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={photoUrl} alt={name} className="w-full h-full object-cover" />
      </span>
    );
  }
  return (
    <span
      className={cx('inline-flex items-center justify-center rounded-full text-white font-bold shadow-sm bg-gradient-to-br shrink-0', g)}
      style={{ width: size, height: size, fontSize: Math.max(10, size * 0.38) }}
      aria-hidden
    >
      {initials || '•'}
    </span>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Modal — centered dialog with backdrop + escape/close
// ─────────────────────────────────────────────────────────────────────────────
export interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  icon?: LucideIcon;
  accent?: PageHeaderProps['accent'];
  size?: 'sm' | 'md' | 'lg';
  children: ReactNode;
  footer?: ReactNode;
  className?: string;
}

const MODAL_SIZES = { sm: 'sm:max-w-md', md: 'sm:max-w-xl', lg: 'sm:max-w-3xl' };

export function Modal({ open, onClose, title, description, icon: Icon, accent = 'brand', size = 'md', children, footer, className }: ModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [open, onClose]);

  const a = ACCENTS[accent];

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center p-3 sm:p-4"
          aria-modal="true"
          role="dialog"
        >
          <div
            className="absolute inset-0 bg-stone-900/55 backdrop-blur-sm"
            onClick={onClose}
            aria-hidden
          />
          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 24, scale: 0.98 }}
            transition={{ duration: 0.22, ease: 'easeOut' }}
            className={cx(
              'relative w-full bg-white shadow-2xl border border-stone-200/60 rounded-t-2xl sm:rounded-3xl max-h-[92vh] flex flex-col overflow-hidden',
              'mx-auto',
              MODAL_SIZES[size]
            )}
          >
            {/* header */}
            <header className="relative p-5 sm:p-6 border-b border-stone-100">
              <div className={cx('pointer-events-none absolute -top-16 -right-16 w-48 h-48 rounded-full blur-3xl opacity-30 bg-gradient-to-br', a.grad)} />
              <div className="relative flex items-start gap-3">
                {Icon && (
                  <div className={cx('flex-shrink-0 w-11 h-11 rounded-xl bg-gradient-to-br flex items-center justify-center shadow-sm', a.grad)}>
                    <Icon className="w-5 h-5 text-white" />
                  </div>
                )}
                <div className="flex-1 min-w-0">
                  <h2 className="text-lg font-extrabold text-stone-900 leading-tight">{title}</h2>
                  {description && <p className="text-sm text-stone-500 mt-0.5">{description}</p>}
                </div>
                <button
                  onClick={onClose}
                  className="flex-shrink-0 p-2 -m-2 text-stone-400 hover:text-stone-800 hover:bg-stone-100 rounded-lg transition"
                  aria-label="Close"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </header>

            {/* body */}
            <div className={cx('flex-1 overflow-y-auto p-5 sm:p-6', className)}>
              {children}
            </div>

            {/* footer */}
            {footer && (
              <footer className="flex items-center justify-end gap-2 px-5 sm:px-6 py-3.5 border-t border-stone-100 bg-stone-50/60">
                {footer}
              </footer>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Form primitives — used inside Modal for consistent inputs
// ─────────────────────────────────────────────────────────────────────────────
export function Field({
  label, children, hint, required,
}: { label: string; children: ReactNode; hint?: string; required?: boolean }) {
  return (
    <label className="block">
      <span className="block text-[11px] font-bold uppercase tracking-wider text-stone-600 mb-1.5">
        {label} {required && <span className="text-rose-500">*</span>}
      </span>
      {children}
      {hint && <span className="block text-[11px] text-stone-400 mt-1">{hint}</span>}
    </label>
  );
}

// Suite-aligned with ATS `.input-ats`
export const inputClass =
  'w-full px-4 py-2.5 rounded-xl border border-stone-200 bg-stone-50 text-sm font-medium text-stone-900 placeholder:text-stone-400 focus:bg-white focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 outline-none transition-all';

// ─────────────────────────────────────────────────────────────────────────────
// Combobox — searchable select. Type to filter options, keyboard nav,
// click-outside to close. Drop-in replacement for native <select>.
// ─────────────────────────────────────────────────────────────────────────────
export interface ComboboxOption {
  value: string;
  label: string;
  description?: string;
  group?: string;
  disabled?: boolean;
}

export interface ComboboxProps {
  value: string;
  onChange: (value: string) => void;
  options: ComboboxOption[];
  placeholder?: string;
  emptyMessage?: string;
  disabled?: boolean;
  clearable?: boolean;
  /** Controls the trigger size — "sm" matches inputClass paddings exactly. */
  size?: 'sm' | 'md';
  ariaLabel?: string;
}

export function Combobox({
  value, onChange, options, placeholder, emptyMessage,
  disabled, clearable, size = 'sm', ariaLabel,
}: ComboboxProps) {
  const { t } = useLocale();
  const resolvedPlaceholder = placeholder ?? t('common.select');
  const resolvedEmptyMessage = emptyMessage ?? t('common.noMatches');
  const uid = useId();
  const portalId = `combobox-portal-${uid.replace(/:/g, '')}`;
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [activeIdx, setActiveIdx] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const [menuStyle, setMenuStyle] = useState<{ top: number; left: number; width: number; maxHeight: number; placement: 'below' | 'above' }>({ top: 0, left: 0, width: 0, maxHeight: 280, placement: 'below' });

  const selected = useMemo(() => options.find((o) => o.value === value) || null, [options, value]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter((o) => {
      return (
        o.label.toLowerCase().includes(q) ||
        (o.description ? o.description.toLowerCase().includes(q) : false) ||
        (o.group ? o.group.toLowerCase().includes(q) : false)
      );
    });
  }, [options, query]);

  // Reset active index when filtered list changes
  useEffect(() => { setActiveIdx(0); }, [query, open]);

  // Click / touch outside → close
  useEffect(() => {
    if (!open) return;
    const closeIfOutside = (target: EventTarget | null) => {
      const portal = document.getElementById(portalId);
      if (
        !rootRef.current?.contains(target as Node) &&
        !portal?.contains(target as Node)
      ) setOpen(false);
    };
    const onMouseDown = (e: MouseEvent) => closeIfOutside(e.target);
    const onTouchStart = (e: TouchEvent) => closeIfOutside(e.target);
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', onMouseDown);
    document.addEventListener('touchstart', onTouchStart);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onMouseDown);
      document.removeEventListener('touchstart', onTouchStart);
      document.removeEventListener('keydown', onKey);
    };
  }, [open, portalId]);

  // Position menu (fixed positioning so it never gets clipped by overflow parents)
  useLayoutEffect(() => {
    if (!open || !rootRef.current) return;
    const compute = () => {
      const rect = rootRef.current!.getBoundingClientRect();
      const padding = 8;
      const desiredHeight = 280;
      const spaceBelow = window.innerHeight - rect.bottom - padding;
      const spaceAbove = rect.top - padding;
      const placeAbove = spaceBelow < 200 && spaceAbove > spaceBelow;
      const maxHeight = Math.min(desiredHeight, placeAbove ? spaceAbove : spaceBelow);
      setMenuStyle({
        top: placeAbove ? rect.top - 6 : rect.bottom + 6,
        left: rect.left,
        width: rect.width,
        maxHeight,
        placement: placeAbove ? 'above' : 'below',
      });
    };
    compute();
    window.addEventListener('resize', compute);
    window.addEventListener('scroll', compute, true);
    return () => {
      window.removeEventListener('resize', compute);
      window.removeEventListener('scroll', compute, true);
    };
  }, [open]);

  // Auto-focus search when opening
  useEffect(() => {
    if (open) {
      const t = setTimeout(() => inputRef.current?.focus(), 0);
      return () => clearTimeout(t);
    } else {
      setQuery('');
    }
  }, [open]);

  // Scroll active option into view
  useEffect(() => {
    if (!open || !listRef.current) return;
    const node = listRef.current.querySelector<HTMLElement>(`[data-idx="${activeIdx}"]`);
    if (node) node.scrollIntoView({ block: 'nearest' });
  }, [activeIdx, open]);

  function commit(opt: ComboboxOption) {
    if (opt.disabled) return;
    onChange(opt.value);
    setOpen(false);
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIdx((i) => Math.min(filtered.length - 1, i + 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIdx((i) => Math.max(0, i - 1));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const opt = filtered[activeIdx];
      if (opt) commit(opt);
    } else if (e.key === 'Tab') {
      setOpen(false);
    }
  }

  // Group options under headers if any group is set
  const grouped = useMemo(() => {
    const hasGroups = filtered.some((o) => o.group);
    if (!hasGroups) return [{ group: null as string | null, items: filtered }];
    const map = new Map<string, ComboboxOption[]>();
    for (const o of filtered) {
      const k = o.group || 'Other';
      if (!map.has(k)) map.set(k, []);
      map.get(k)!.push(o);
    }
    return Array.from(map.entries()).map(([group, items]) => ({ group, items }));
  }, [filtered]);

  const triggerCls = cx(
    'w-full flex items-center justify-between gap-2 rounded-xl border bg-white text-sm font-medium text-stone-900 transition outline-none',
    size === 'sm' ? 'px-3 py-2.5' : 'px-3.5 py-3',
    disabled
      ? 'border-stone-200 opacity-60 cursor-not-allowed'
      : open
        ? 'border-brand-500 ring-2 ring-brand-500/15'
        : 'border-stone-200 hover:border-stone-300',
  );

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        disabled={disabled}
        onClick={() => !disabled && setOpen((v) => !v)}
        className={triggerCls}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={ariaLabel}
      >
        <span className={cx('truncate text-left', !selected && 'text-stone-400')}>
          {selected ? selected.label : resolvedPlaceholder}
        </span>
        <span className="flex items-center gap-1 flex-shrink-0">
          {clearable && selected && !disabled && (
            <span
              role="button"
              tabIndex={-1}
              onClick={(e) => { e.stopPropagation(); onChange(''); setOpen(false); }}
              className="p-0.5 rounded hover:bg-stone-100 text-stone-400 hover:text-stone-700"
              aria-label="Clear"
            >
              <X className="w-3.5 h-3.5" />
            </span>
          )}
          <ChevronDown className={cx('w-4 h-4 text-stone-400 transition-transform', open && 'rotate-180')} />
        </span>
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            id={portalId}
            initial={{ opacity: 0, y: menuStyle.placement === 'above' ? 4 : -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: menuStyle.placement === 'above' ? 4 : -4 }}
            transition={{ duration: 0.12 }}
            className="fixed z-[200] rounded-xl border border-stone-200 bg-white shadow-2xl overflow-hidden"
            style={{
              top: menuStyle.placement === 'above' ? undefined : menuStyle.top,
              bottom: menuStyle.placement === 'above' ? window.innerHeight - menuStyle.top : undefined,
              left: menuStyle.left,
              width: menuStyle.width,
              maxHeight: menuStyle.maxHeight,
            }}
            role="listbox"
          >
            <div className="flex flex-col" style={{ maxHeight: menuStyle.maxHeight }}>
              <div className="relative border-b border-stone-100 flex-shrink-0">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-stone-400 pointer-events-none" />
                <input
                  ref={inputRef}
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder={t('common.search')}
                  className="w-full pl-9 pr-3 py-2.5 text-sm font-medium text-stone-900 placeholder:text-stone-400 outline-none bg-white"
                />
              </div>
              <ul ref={listRef} className="overflow-y-auto py-1 flex-1">
                {filtered.length === 0 ? (
                  <li className="px-3 py-6 text-center text-sm text-stone-400">{resolvedEmptyMessage}</li>
                ) : (
                  grouped.map((g, gi) => (
                    <li key={g.group || `g-${gi}`}>
                      {g.group && (
                        <p className="px-3 pt-2 pb-1 text-[10px] font-bold uppercase tracking-wider text-stone-400">{g.group}</p>
                      )}
                      <ul>
                        {g.items.map((opt) => {
                          const idx = filtered.indexOf(opt);
                          const isActive = idx === activeIdx;
                          const isSelected = opt.value === value;
                          return (
                            <li
                              key={opt.value}
                              data-idx={idx}
                              role="option"
                              aria-selected={isSelected}
                              aria-disabled={opt.disabled}
                              onMouseEnter={() => setActiveIdx(idx)}
                              onClick={(e) => { e.preventDefault(); e.stopPropagation(); commit(opt); }}
                              className={cx(
                                'flex items-start gap-2 px-3 py-2 text-sm cursor-pointer transition-colors',
                                opt.disabled && 'opacity-50 cursor-not-allowed',
                                isActive && !opt.disabled && 'bg-brand-50',
                                !isActive && isSelected && 'bg-brand-50/40',
                              )}
                            >
                              <span className="flex-shrink-0 w-4 h-4 mt-0.5 flex items-center justify-center">
                                {isSelected && <Check className="w-3.5 h-3.5 text-brand-600" />}
                              </span>
                              <span className="flex-1 min-w-0">
                                <span className={cx('block truncate font-medium', isSelected ? 'text-brand-700' : 'text-stone-900')}>{opt.label}</span>
                                {opt.description && (
                                  <span className="block truncate text-[11px] text-stone-500 mt-0.5">{opt.description}</span>
                                )}
                              </span>
                            </li>
                          );
                        })}
                      </ul>
                    </li>
                  ))
                )}
              </ul>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// ConfirmDialog — destructive confirmations
// ─────────────────────────────────────────────────────────────────────────────
export function ConfirmDialog({
  open, onClose, onConfirm, title, description, confirmLabel, cancelLabel, destructive,
}: {
  open: boolean; onClose: () => void; onConfirm: () => void;
  title: string; description?: string;
  confirmLabel?: string; cancelLabel?: string; destructive?: boolean;
}) {
  const { t } = useLocale();
  const resolvedConfirmLabel = confirmLabel ?? t('common.confirm');
  const resolvedCancelLabel = cancelLabel ?? t('common.cancel');
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      icon={destructive ? Trash2 : CheckCircle2}
      accent={destructive ? 'rose' : 'brand'}
      size="sm"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>{resolvedCancelLabel}</Button>
          <Button
            variant={destructive ? 'danger' : 'primary'}
            onClick={() => { onConfirm(); onClose(); }}
          >
            {resolvedConfirmLabel}
          </Button>
        </>
      }
    >
      <div className="space-y-3">
        {description && (
          <p className="text-sm text-stone-600 leading-relaxed">{description}</p>
        )}
        <div className={cx(
          'flex items-start gap-2.5 rounded-xl px-3.5 py-3 border text-sm',
          destructive
            ? 'bg-rose-50 border-rose-100 text-rose-700'
            : 'bg-amber-50 border-amber-100 text-amber-700',
        )}>
          <AlertTriangle className="w-4 h-4 mt-0.5 flex-shrink-0" />
          <span className="font-medium">This action cannot be undone.</span>
        </div>
      </div>
    </Modal>
  );
}

// Re-export lucide icons used by subcomponents so pages can import from one place
export { Search, Filter, Plus, Download };
