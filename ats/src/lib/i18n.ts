export type Locale = 'en' | 'mk';

export const locales: Locale[] = ['en', 'mk'];

export const isRtl = (_locale: Locale) => false;

export const localeLabels: Record<Locale, string> = {
  en: 'English',
  mk: 'Македонски',
};

export const defaultLocale: Locale = 'mk';
