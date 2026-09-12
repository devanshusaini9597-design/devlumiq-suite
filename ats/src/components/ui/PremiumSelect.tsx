'use client';

import { useEffect, useId, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent as ReactKeyboardEvent, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronDown, Search } from 'lucide-react';

export type PremiumSelectOption = {
  value: string;
  label: string;
  /** Optional leading icon node */
  icon?: ReactNode;
  description?: string;
};

export type PremiumSelectProps = {
  value: string;
  onChange: (value: string) => void;
  options: PremiumSelectOption[];
  placeholder?: string;
  disabled?: boolean;
  className?: string;
  id?: string;
  /** If true, show placeholder as a clearable empty option */
  allowEmpty?: boolean;
  /** e.g. "All sources" */
  emptyLabel?: string;
};

export function PremiumSelect({
  value,
  onChange,
  options,
  placeholder = 'Select…',
  disabled = false,
  className = '',
  id,
  allowEmpty = false,
  emptyLabel,
}: PremiumSelectProps) {
  const autoId = useId();
  const listboxId = `${id ?? autoId}-listbox`;
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [highlight, setHighlight] = useState(0);
  const [panelStyle, setPanelStyle] = useState<CSSProperties>({});
  const wrapRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const optionRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const showSearch = options.length > 8;

  const rows = useMemo(() => {
    const base = allowEmpty
      ? [{ value: '', label: emptyLabel || placeholder }, ...options]
      : options;
    const q = query.trim().toLowerCase();
    if (!q || !showSearch) return base;
    return base.filter(
      (o) =>
        o.label.toLowerCase().includes(q) ||
        o.value.toLowerCase().includes(q),
    );
  }, [allowEmpty, emptyLabel, options, placeholder, query, showSearch]);

  const selected = useMemo(() => {
    if (!value) return allowEmpty ? { value: '', label: emptyLabel || placeholder } : null;
    return options.find((o) => o.value === value) ?? null;
  }, [allowEmpty, emptyLabel, options, placeholder, value]);

  const displayLabel = selected?.label ?? (value || placeholder);
  const isPlaceholder = !value && !selected;

  const close = () => {
    setOpen(false);
    setQuery('');
    setHighlight(0);
  };

  const selectValue = (next: string) => {
    onChange(next);
    close();
  };

  const positionPanel = () => {
    const el = wrapRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const gap = 6;
    const margin = 8;
    const width = Math.min(Math.max(rect.width, 200), window.innerWidth - margin * 2);
    const spaceBelow = window.innerHeight - rect.bottom - margin;
    const spaceAbove = rect.top - margin;
    const preferUp = spaceBelow < 220 && spaceAbove > spaceBelow;
    const maxHeight = Math.max(160, Math.min(280, preferUp ? spaceAbove - gap : spaceBelow - gap));
    const left = Math.min(
      Math.max(margin, rect.left),
      window.innerWidth - width - margin,
    );

    if (preferUp) {
      setPanelStyle({
        position: 'fixed',
        left,
        width,
        zIndex: 220,
        bottom: window.innerHeight - rect.top + gap,
        top: 'auto',
        maxHeight,
      });
    } else {
      setPanelStyle({
        position: 'fixed',
        left,
        width,
        zIndex: 220,
        top: Math.min(rect.bottom + gap, window.innerHeight - maxHeight - margin),
        bottom: 'auto',
        maxHeight,
      });
    }
  };

  useEffect(() => {
    if (!open) return;
    positionPanel();
    const onReposition = () => positionPanel();
    window.addEventListener('resize', onReposition);
    // Only reposition on page scroll, not on nested overflow scrolls that can loop
    window.addEventListener('scroll', onReposition, false);
    const timer = setTimeout(() => {
      searchRef.current?.focus({ preventScroll: true });
    }, 20);
    return () => {
      window.removeEventListener('resize', onReposition);
      window.removeEventListener('scroll', onReposition, false);
      clearTimeout(timer);
    };
  }, [open, showSearch]);

  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => {
      const target = e.target as Node;
      if (wrapRef.current?.contains(target)) return;
      if (panelRef.current?.contains(target)) return;
      close();
    };
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        close();
      }
    };
    document.addEventListener('mousedown', onDoc);
    document.addEventListener('keydown', onKey, true);
    return () => {
      document.removeEventListener('mousedown', onDoc);
      document.removeEventListener('keydown', onKey, true);
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const idx = Math.max(
      0,
      rows.findIndex((r) => r.value === value),
    );
    setHighlight(idx === -1 ? 0 : idx);
  }, [open, rows, value]);

  useEffect(() => {
    if (!open) return;
    const el = optionRefs.current[highlight];
    if (!el || !panelRef.current) return;
    // Scroll only within the panel — never the page/modal (avoids layout jump)
    const container = panelRef.current.querySelector('[data-select-scroll]') as HTMLElement | null;
    if (!container) return;
    const cRect = container.getBoundingClientRect();
    const oRect = el.getBoundingClientRect();
    if (oRect.bottom > cRect.bottom) {
      container.scrollTop += oRect.bottom - cRect.bottom + 4;
    } else if (oRect.top < cRect.top) {
      container.scrollTop -= cRect.top - oRect.top + 4;
    }
  }, [highlight, open]);

  const onTriggerKeyDown = (e: ReactKeyboardEvent<HTMLButtonElement>) => {
    if (disabled) return;
    if (e.key === 'ArrowDown' || e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      if (!open) {
        setOpen(true);
        return;
      }
    }
    if (!open) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlight((h) => Math.min(h + 1, Math.max(rows.length - 1, 0)));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlight((h) => Math.max(h - 1, 0));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const row = rows[highlight];
      if (row) selectValue(row.value);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      close();
    }
  };

  const onPanelKeyDown = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlight((h) => Math.min(h + 1, Math.max(rows.length - 1, 0)));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlight((h) => Math.max(h - 1, 0));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const row = rows[highlight];
      if (row) selectValue(row.value);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      close();
    }
  };

  const panel =
    open &&
    typeof document !== 'undefined' &&
    createPortal(
      <div
        ref={panelRef}
        id={listboxId}
        role="listbox"
        style={panelStyle}
        onKeyDown={onPanelKeyDown}
        className="rounded-xl border border-stone-200 bg-white shadow-2xl overflow-hidden flex flex-col"
      >
        {showSearch && (
          <div className="p-2.5 border-b border-stone-100 flex-shrink-0">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400 pointer-events-none" />
              <input
                ref={searchRef}
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setHighlight(0);
                }}
                placeholder="Search…"
                className="w-full pl-9 pr-3 py-2 rounded-lg border border-stone-200 bg-stone-50/60 text-sm outline-none focus:bg-white focus:ring-2 focus:ring-brand-500/15 focus:border-brand-500"
                aria-autocomplete="list"
                aria-controls={listboxId}
              />
            </div>
          </div>
        )}
        <div data-select-scroll className="overflow-y-auto py-1 flex-1 min-h-0">
          {rows.length === 0 ? (
            <div className="px-4 py-8 text-center text-sm text-stone-400">No matches found.</div>
          ) : (
            rows.map((opt, index) => {
              const active = opt.value === value;
              const focused = index === highlight;
              return (
                <button
                  key={`${opt.value}-${index}`}
                  ref={(el) => {
                    optionRefs.current[index] = el;
                  }}
                  type="button"
                  role="option"
                  aria-selected={active}
                  onMouseEnter={() => setHighlight(index)}
                  onClick={() => selectValue(opt.value)}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 text-left text-sm transition-colors ${
                    active
                      ? 'bg-brand-50 text-brand-700 font-semibold'
                      : focused
                        ? 'bg-stone-50 text-stone-900'
                        : 'text-stone-800 hover:bg-stone-50'
                  }`}
                >
                  {opt.icon ? (
                    <span className="w-8 h-8 rounded-lg bg-stone-100 border border-stone-200/80 flex items-center justify-center flex-shrink-0 text-stone-600">
                      {opt.icon}
                    </span>
                  ) : null}
                  <span className="flex-1 min-w-0">
                    <span className="block truncate">{opt.label}</span>
                    {opt.description ? (
                      <span className="block text-[11px] font-normal text-stone-400 truncate mt-0.5">
                        {opt.description}
                      </span>
                    ) : null}
                  </span>
                  {active && <Check className="w-4 h-4 text-brand-600 flex-shrink-0" />}
                </button>
              );
            })
          )}
        </div>
      </div>,
      document.body,
    );

  return (
    <div ref={wrapRef} className={`relative ${className}`}>
      <button
        id={id}
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listboxId : undefined}
        onClick={() => {
          if (disabled) return;
          if (open) close();
          else setOpen(true);
        }}
        onKeyDown={onTriggerKeyDown}
        className={`w-full h-[46px] flex items-center justify-between gap-3 py-3 px-4 bg-white border rounded-xl text-sm text-left outline-none transition-all disabled:opacity-50 disabled:cursor-not-allowed ${
          open
            ? 'border-brand-500 ring-2 ring-brand-500/20'
            : 'border-stone-200 hover:border-stone-300 focus:ring-2 focus:ring-brand-500/15 focus:border-brand-500'
        }`}
      >
        <span
          className={`flex-1 min-w-0 flex items-center gap-2.5 ${
            isPlaceholder ? 'text-stone-400' : 'text-stone-900 font-medium'
          }`}
        >
          {selected?.icon ? (
            <span className="w-7 h-7 rounded-lg bg-brand-50 border border-brand-200/70 flex items-center justify-center flex-shrink-0 text-brand-600">
              {selected.icon}
            </span>
          ) : null}
          <span className="truncate">{displayLabel}</span>
        </span>
        <ChevronDown
          className={`w-4 h-4 text-stone-400 flex-shrink-0 transition-transform ${open ? 'rotate-180' : ''}`}
        />
      </button>
      {panel}
    </div>
  );
}

export default PremiumSelect;
