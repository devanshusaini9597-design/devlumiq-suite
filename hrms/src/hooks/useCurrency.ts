'use client';

import { useEffect, useState } from 'react';
import { fmtCurrency, fmtCompact } from '@/lib/hrms-format';

const LS_KEY = 'hrms_currency';
const DEFAULT = 'INR';

/**
 * Returns the company currency code + pre-bound formatters.
 * Reads from localStorage cache first; fetches CompanySettings once if missing.
 */
export function useCurrency() {
  const [currency, setCurrency] = useState<string>(() => {
    if (typeof window === 'undefined') return DEFAULT;
    return localStorage.getItem(LS_KEY) ?? DEFAULT;
  });

  useEffect(() => {
    const cached = localStorage.getItem(LS_KEY);
    if (cached) { setCurrency(cached); return; }

    fetch('/api/hrms/settings/company', { credentials: 'include' })
      .then(r => r.ok ? r.json() : null)
      .then(data => {
        const c: string = data?.data?.currency ?? data?.settings?.currency ?? data?.currency ?? DEFAULT;
        localStorage.setItem(LS_KEY, c);
        setCurrency(c);
      })
      .catch(() => {});
  }, []);

  return {
    currency,
    fmt:     (n: number) => fmtCurrency(n, currency),
    compact: (n: number) => fmtCompact(n, currency),
  };
}
