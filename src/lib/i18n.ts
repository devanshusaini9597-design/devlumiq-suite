export type LandingLocale =
  | 'en'
  | 'mk'
  | 'ar'
  | 'es'
  | 'fr'
  | 'de'
  | 'pt'
  | 'hi'
  | 'zh'
  | 'ja'
  | 'ru';

export const landingLocales: LandingLocale[] = [
  'en',
  'mk',
  'ar',
  'es',
  'fr',
  'de',
  'pt',
  'hi',
  'zh',
  'ja',
  'ru',
];

export const landingLocaleLabels: Record<LandingLocale, string> = {
  en: 'English',
  mk: 'Македонски',
  ar: 'العربية',
  es: 'Español',
  fr: 'Français',
  de: 'Deutsch',
  pt: 'Português',
  hi: 'हिन्दी',
  zh: '中文',
  ja: '日本語',
  ru: 'Русский',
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
