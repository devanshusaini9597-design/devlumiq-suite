'use client';

import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import type { LandingCmsContent } from '@/lib/landing-cms-model';
import { DEFAULT_LANDING_CMS, cmsLocale } from '@/lib/landing-cms-model';
import { useLandingLocale } from '@/components/providers/LandingLocaleProvider';
import { SHOW_SOURCE_LANDING } from '@/lib/landing-mode';

function stripLocalhostHref(href: string, fallback = '/register'): string {
  if (!href) return fallback;
  if (/localhost|127\.0\.0\.1/i.test(href)) return fallback;
  return href;
}

function looksLikeSourceShop(c: LandingCmsContent): boolean {
  const blob = `${c.brandName} ${c.en?.headline ?? ''} ${c.en?.sub ?? ''} ${c.en?.ctaSecondary ?? ''}`;
  return /devlumiq|source code|codester|buy the script/i.test(blob);
}

function forPublicSaaS(raw: LandingCmsContent): LandingCmsContent {
  if (SHOW_SOURCE_LANDING) return raw;
  const base = looksLikeSourceShop(raw) ? DEFAULT_LANDING_CMS : raw;
  return {
    ...base,
    showDemo: false,
    primaryCtaHref: stripLocalhostHref(base.primaryCtaHref, '/register'),
    secondaryCtaHref: stripLocalhostHref(
      base.secondaryCtaHref === '/demo' ? '/register' : base.secondaryCtaHref,
      '/register',
    ),
  };
}

type Ctx = {
  content: LandingCmsContent;
  loaded: boolean;
};

const LandingCmsContext = createContext<Ctx>({ content: DEFAULT_LANDING_CMS, loaded: false });

export function LandingCmsProvider({ children }: { children: React.ReactNode }) {
  const [content, setContent] = useState<LandingCmsContent>(DEFAULT_LANDING_CMS);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    fetch('/api/landing/content', { cache: 'no-store' })
      .then((r) => r.json())
      .then((d) => {
        if (d?.content) setContent(forPublicSaaS({ ...DEFAULT_LANDING_CMS, ...d.content }));
      })
      .catch(() => {})
      .finally(() => setLoaded(true));
  }, []);

  const value = useMemo(() => ({ content, loaded }), [content, loaded]);
  return <LandingCmsContext.Provider value={value}>{children}</LandingCmsContext.Provider>;
}

export function useLandingCms() {
  const { content, loaded } = useContext(LandingCmsContext);
  const { locale } = useLandingLocale();
  const loc = cmsLocale(content, locale);
  return { content, loaded, ...loc, locale };
}
