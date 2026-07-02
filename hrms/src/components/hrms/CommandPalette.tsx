'use client';

/**
 * Global Ctrl+K command palette for HRMS.
 *
 * - Opens on Ctrl+K / Cmd+K (when not on a typing surface), or controlled via props.
 * - Shows every HRMS route the current role has access to, plus quick actions.
 * - Keyboard nav (↑ ↓ Enter Esc) + fuzzy search.
 */

import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useRouter } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Command, Search, ArrowUp, ArrowDown, CornerDownLeft,
  type LucideIcon,
} from 'lucide-react';
import { hasHrmsPermission, type HrmsPermission } from '@/lib/hrms-permissions';
import type { HrmsRole } from '@/lib/hrms-db';

export interface PaletteItem {
  id: string;
  label: string;
  hint?: string;
  group: string;
  icon: LucideIcon;
  href?: string;
  action?: () => void;
  keywords?: string[];
  permission?: HrmsPermission;
}

export function CommandPalette({
  open,
  onClose,
  items,
  extraItems,
  onQueryChange,
  role,
}: {
  open: boolean;
  onClose: () => void;
  items: PaletteItem[];
  extraItems?: PaletteItem[];
  onQueryChange?: (q: string) => void;
  role: HrmsRole | null;
}) {
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  // Filter by permission first, then by query
  const filtered = useMemo(() => {
    const all = [...items, ...(extraItems ?? [])];
    const allowed = all.filter((it) => !it.permission || hasHrmsPermission(role, it.permission));
    const q = query.trim().toLowerCase();
    if (!q) return allowed.filter((it) => it.group !== 'People');
    const tokens = q.split(/\s+/);
    return allowed.filter((it) => {
      const hay = [it.label, it.hint ?? '', it.group, ...(it.keywords ?? [])].join(' ').toLowerCase();
      return tokens.every((t) => hay.includes(t));
    });
  }, [items, extraItems, role, query]);

  const grouped = useMemo(() => {
    const m = new Map<string, PaletteItem[]>();
    for (const it of filtered) {
      if (!m.has(it.group)) m.set(it.group, []);
      m.get(it.group)!.push(it);
    }
    return Array.from(m.entries());
  }, [filtered]);

  // Reset selection on query change
  useEffect(() => { setActive(0); }, [query]);

  // Reset state on open + focus input
  useEffect(() => {
    if (open) {
      setQuery('');
      setActive(0);
      const t = setTimeout(() => inputRef.current?.focus(), 30);
      return () => clearTimeout(t);
    }
  }, [open]);

  // Keyboard nav
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.preventDefault(); onClose(); return; }
      if (!filtered.length) return;
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActive((a) => (a + 1) % filtered.length);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActive((a) => (a - 1 + filtered.length) % filtered.length);
      } else if (e.key === 'Enter') {
        e.preventDefault();
        const it = filtered[active];
        if (!it) return;
        runItem(it);
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  });

  // Scroll active item into view
  useEffect(() => {
    const el = listRef.current?.querySelector<HTMLLIElement>(`[data-index="${active}"]`);
    el?.scrollIntoView({ block: 'nearest' });
  }, [active]);

  function runItem(it: PaletteItem) {
    onClose();
    if (it.action) it.action();
    else if (it.href) router.push(it.href);
  }

  if (!open || !mounted) return null;

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          key="palette-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.15 }}
          className="fixed inset-0 z-[100] bg-stone-900/60 backdrop-blur-sm flex items-start justify-center p-4 pt-[10vh]"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, y: -8, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.98 }}
            transition={{ duration: 0.18 }}
            className="w-full max-w-2xl bg-white rounded-2xl shadow-2xl border border-stone-200 overflow-hidden"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-label="Command palette"
          >
            <div className="flex items-center gap-3 px-4 py-3 border-b border-stone-100">
              <Search className="w-4 h-4 text-stone-400 flex-shrink-0" />
              <input
                ref={inputRef}
                value={query}
                onChange={(e) => { setQuery(e.target.value); onQueryChange?.(e.target.value); }}
                placeholder="Search pages, people, modules, actions…"
                className="flex-1 bg-transparent outline-none text-sm font-medium text-stone-900 placeholder:text-stone-400"
                aria-label="Search"
              />
              <kbd className="hidden sm:inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md bg-stone-100 text-[10px] font-medium text-stone-500">
                ESC
              </kbd>
            </div>

            <ul ref={listRef} className="max-h-[60vh] overflow-y-auto py-2">
              {filtered.length === 0 ? (
                <li className="px-4 py-10 text-center text-sm text-stone-400">
                  <Command className="w-6 h-6 mx-auto mb-2 text-stone-300" />
                  No matches for &quot;{query}&quot;
                </li>
              ) : (
                grouped.map(([group, list]) => (
                  <div key={group} className="px-2">
                    <p className="px-2 pt-2 pb-1 text-[10px] font-bold uppercase tracking-wider text-stone-400">{group}</p>
                    {list.map((it) => {
                      const idx = filtered.indexOf(it);
                      const Icon = it.icon;
                      const isActive = idx === active;
                      return (
                        <li
                          key={it.id}
                          data-index={idx}
                          onMouseEnter={() => setActive(idx)}
                          onClick={() => runItem(it)}
                          className={`px-2 py-2 rounded-lg cursor-pointer flex items-center gap-3 transition-colors ${
                            isActive ? 'bg-brand-50 text-brand-900' : 'text-stone-700 hover:bg-stone-50'
                          }`}
                        >
                          <span className={`w-7 h-7 rounded-md flex items-center justify-center flex-shrink-0 ${isActive ? 'bg-brand-100 text-brand-700' : 'bg-stone-100 text-stone-500'}`}>
                            <Icon className="w-3.5 h-3.5" />
                          </span>
                          <span className="flex-1 min-w-0">
                            <span className="block text-sm font-semibold truncate">{it.label}</span>
                            {it.hint && <span className="block text-xs text-stone-500 truncate">{it.hint}</span>}
                          </span>
                          {isActive && (
                            <kbd className="hidden sm:inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md bg-white border border-stone-200 text-[10px] font-medium text-stone-500">
                              <CornerDownLeft className="w-2.5 h-2.5" />
                            </kbd>
                          )}
                        </li>
                      );
                    })}
                  </div>
                ))
              )}
            </ul>

            <div className="flex items-center justify-between px-4 py-2.5 border-t border-stone-100 bg-stone-50/60 text-[11px] text-stone-500">
              <span className="inline-flex items-center gap-1.5">
                <kbd className="inline-flex items-center px-1 py-0.5 rounded bg-white border border-stone-200"><ArrowUp className="w-2.5 h-2.5" /></kbd>
                <kbd className="inline-flex items-center px-1 py-0.5 rounded bg-white border border-stone-200"><ArrowDown className="w-2.5 h-2.5" /></kbd>
                navigate
              </span>
              <span className="inline-flex items-center gap-1.5">
                <kbd className="inline-flex items-center px-1 py-0.5 rounded bg-white border border-stone-200"><CornerDownLeft className="w-2.5 h-2.5" /></kbd>
                select
              </span>
              <span>{filtered.length} result{filtered.length !== 1 ? 's' : ''}</span>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
