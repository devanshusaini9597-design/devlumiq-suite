/**
 * Homepage mode. Default is commercial SaaS (workflow.mk).
 * Set NEXT_PUBLIC_SHOW_SOURCE_LANDING=true to restore Codester/source-license sections.
 */
import { DEFAULT_LANDING_CMS, type LandingCmsContent } from '@/lib/landing-cms-model';

export const SHOW_SOURCE_LANDING =
  process.env.NEXT_PUBLIC_SHOW_SOURCE_LANDING === 'true';

/** Seeded demo logins / public "Try demo" CTAs. Off in production SaaS builds. */
export const SHOW_DEMO_LOGIN = process.env.NEXT_PUBLIC_SHOW_DEMO_LOGIN === 'true';

/** Public marketing site: ignore stored script-shop CMS copy. */
export function publicSaaSLandingContent(raw: LandingCmsContent): LandingCmsContent {
  if (SHOW_SOURCE_LANDING) return raw;
  return {
    ...DEFAULT_LANDING_CMS,
    contactEmail: raw.contactEmail || DEFAULT_LANDING_CMS.contactEmail,
    contactPhone: raw.contactPhone || DEFAULT_LANDING_CMS.contactPhone,
    contactCity: raw.contactCity || DEFAULT_LANDING_CMS.contactCity,
    showDemo: false,
    primaryCtaHref: '/register',
    secondaryCtaHref: '/pricing',
  };
}
