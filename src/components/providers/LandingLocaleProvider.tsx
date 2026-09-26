'use client';

import { createContext, useContext, useState, useCallback, useMemo, useEffect } from 'react';
import { LandingLocale, landingLocales, defaultLandingLocale, getStoredLandingLocale, LANDING_STORAGE_KEY } from '@/lib/i18n';
import { landingTranslations } from '@/lib/landing-translations';
import { applyProductBrand } from '@/lib/product';

type LandingLocaleContextValue = {
  locale: LandingLocale;
  setLocale: (l: LandingLocale) => void;
  t: (key: string, vars?: Record<string, string>) => string;
};

const LandingLocaleContext = createContext<LandingLocaleContextValue | null>(null);

const rtlLocales: LandingLocale[] = ['ar'];

export function LandingLocaleProvider({ children }: { children: React.ReactNode }) {
  const [locale, setLocaleState] = useState<LandingLocale>(defaultLandingLocale);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const stored = getStoredLandingLocale();
    setLocaleState(stored);
    setMounted(true);
    if (typeof document !== 'undefined') {
      document.documentElement.lang = stored;
      document.documentElement.dir = rtlLocales.includes(stored) ? 'rtl' : 'ltr';
    }
  }, []);

  const setLocale = useCallback((l: LandingLocale) => {
    setLocaleState(l);
    try { localStorage.setItem(LANDING_STORAGE_KEY, l); } catch (_) {}
    if (typeof document !== 'undefined') {
      document.documentElement.lang = l;
      document.documentElement.dir = rtlLocales.includes(l) ? 'rtl' : 'ltr';
    }
  }, []);

  useEffect(() => {
    if (!mounted) return;
    if (typeof document !== 'undefined') {
      document.documentElement.lang = locale;
      document.documentElement.dir = rtlLocales.includes(locale) ? 'rtl' : 'ltr';
    }
  }, [locale, mounted]);

  const t = useCallback(
    (key: string, vars?: Record<string, string>) => {
      let text = landingTranslations[locale]?.[key] ?? landingTranslations.en[key] ?? key;
      text = applyProductBrand(text);
      if (vars) {
        Object.entries(vars).forEach(([k, v]) => {
          text = text.replace(new RegExp(`\\{${k}\\}`, 'g'), v);
        });
      }
      return text;
    },
    [locale]
  );

  const value = useMemo(() => ({ locale, setLocale, t }), [locale, setLocale, t]);
  return (
    <LandingLocaleContext.Provider value={value}>
      {children}
    </LandingLocaleContext.Provider>
  );
}

export function useLandingLocale() {
  const ctx = useContext(LandingLocaleContext);
  if (!ctx) return {
    locale: defaultLandingLocale,
    setLocale: () => {},
    t: (k: string) => k,
  };
  return ctx;
}
