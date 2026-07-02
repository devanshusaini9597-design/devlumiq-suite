'use client';

import { useEffect, useRef, useState } from 'react';

/**
 * Persist arbitrary filter state to localStorage so users return to their
 * preferred view across sessions.
 *
 * Storage key is namespaced under `workflow-hrms-filter:${key}`.
 *
 * Example:
 *   const [filters, setFilters] = useSavedFilter('candidates', {
 *     query: '', stage: 'all', source: 'all',
 *   });
 */
export function useSavedFilter<T extends object>(key: string, initial: T): [T, (next: T | ((prev: T) => T)) => void, () => void] {
  const storageKey = `workflow-hrms-filter:${key}`;
  const [state, setState] = useState<T>(initial);
  const hydrated = useRef(false);

  // Hydrate once from localStorage on mount.
  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          setState((prev) => ({ ...prev, ...parsed }));
        }
      }
    } catch {
      /* ignore */
    } finally {
      hydrated.current = true;
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Persist on every change after hydration.
  useEffect(() => {
    if (!hydrated.current) return;
    if (typeof window === 'undefined') return;
    try {
      localStorage.setItem(storageKey, JSON.stringify(state));
    } catch {
      /* ignore */
    }
  }, [state, storageKey]);

  const reset = () => {
    setState(initial);
    if (typeof window !== 'undefined') {
      try { localStorage.removeItem(storageKey); } catch { /* ignore */ }
    }
  };

  return [state, setState, reset];
}

/**
 * Persist a single primitive value (string, number, boolean) to localStorage.
 * Drop-in replacement for `useState` when you want the value to survive reloads.
 */
export function useSavedState<T>(key: string, initial: T): [T, (next: T | ((prev: T) => T)) => void] {
  const storageKey = `workflow-hrms-state:${key}`;
  const [state, setState] = useState<T>(initial);
  const hydrated = useRef(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw !== null) setState(JSON.parse(raw) as T);
    } catch {
      /* ignore */
    } finally {
      hydrated.current = true;
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!hydrated.current) return;
    if (typeof window === 'undefined') return;
    try { localStorage.setItem(storageKey, JSON.stringify(state)); } catch { /* ignore */ }
  }, [state, storageKey]);

  return [state, setState];
}
