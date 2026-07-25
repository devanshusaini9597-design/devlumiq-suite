export type LandingLocale = 'en' | 'mk';

export const landingLocales: LandingLocale[] = ['en', 'mk'];

export const landingLocaleLabels: Record<LandingLocale, string> = {
  en: 'English',
  mk: 'Македонски',
};

export const defaultLandingLocale: LandingLocale = 'en';

export const LANDING_STORAGE_KEY = 'devlumiq-landing-locale';

export function getStoredLandingLocale(): LandingLocale {
  if (typeof window === 'undefined') return defaultLandingLocale;
  try {
    const stored = localStorage.getItem(LANDING_STORAGE_KEY);
    if (stored && landingLocales.includes(stored as LandingLocale)) return stored as LandingLocale;
  } catch (_) {}
  return defaultLandingLocale;
}
