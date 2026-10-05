'use client';

import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import type { LandingCmsContent } from '@/lib/landing-cms-model';
import { DEFAULT_LANDING_CMS, cmsLocale } from '@/lib/landing-cms-model';
import { useLandingLocale } from '@/components/providers/LandingLocaleProvider';
import { publicSaaSLandingContent } from '@/lib/landing-mode';

type Ctx = {
  content: LandingCmsContent;
  loaded: boolean;
};

const LandingCmsContext = createContext<Ctx>({
  content: publicSaaSLandingContent(DEFAULT_LANDING_CMS),
  loaded: false,
});

export function LandingCmsProvider({ children }: { children: React.ReactNode }) {
  const [content, setContent] = useState<LandingCmsContent>(
    publicSaaSLandingContent(DEFAULT_LANDING_CMS),
  );
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    fetch('/api/landing/content', { cache: 'no-store' })
      .then((r) => r.json())
      .then((d) => {
        if (d?.content) {
          setContent(publicSaaSLandingContent({ ...DEFAULT_LANDING_CMS, ...d.content }));
        }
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
