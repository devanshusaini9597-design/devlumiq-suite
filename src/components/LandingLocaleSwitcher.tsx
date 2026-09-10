'use client';

import { useState, useRef, useEffect } from 'react';
import { Globe } from 'lucide-react';
import { useLandingLocale } from './providers/LandingLocaleProvider';
import { landingLocales, landingLocaleLabels, type LandingLocale } from '@/lib/i18n';

const localeFlags: Record<string, string> = {
  en: '🇬🇧',
  mk: '🇲🇰',
  ar: '🇸🇦',
  es: '🇪🇸',
  fr: '🇫🇷',
  de: '🇩🇪',
  pt: '🇵🇹',
  hi: '🇮🇳',
  zh: '🇨🇳',
  ja: '🇯🇵',
  ru: '🇷🇺',
};

function getLocaleFlag(locale: string): string {
  return localeFlags[locale] || '🌐';
}

export default function LandingLocaleSwitcher() {
  const { locale, setLocale } = useLandingLocale();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen(v => !v)}
        className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-sm text-white/60 hover:text-white hover:bg-white/5 transition-colors"
        aria-label="Switch language"
      >
        <Globe className="w-4 h-4" />
        <span className="hidden sm:inline font-medium">{locale.toUpperCase()}</span>
      </button>

      {open && (
        <div className="absolute right-0 top-full mt-1.5 w-44 rounded-xl border border-white/10 bg-[#0a1a19]/95 backdrop-blur-xl shadow-2xl overflow-hidden z-50">
          {landingLocales.map((l) => (
            <button
              key={l}
              onClick={() => { setLocale(l as LandingLocale); setOpen(false); }}
              className={`w-full flex items-center gap-2.5 px-3.5 py-2.5 text-sm transition-colors text-left ${
                locale === l
                  ? 'bg-brand-500/20 text-brand-300 font-medium'
                  : 'text-white/60 hover:text-white hover:bg-white/5'
              }`}
            >
              <span className="text-base leading-none">{getLocaleFlag(l)}</span>
              {landingLocaleLabels[l as LandingLocale]}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
