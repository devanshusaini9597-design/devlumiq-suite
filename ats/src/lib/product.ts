/**
 * Platform product branding (DevLumiq Suite defaults).
 * Buyers customize their own company name/logo in Settings → Company / Workspace.
 * Override platform name per deployment via NEXT_PUBLIC_PRODUCT_NAME in .env.
 */
export const PRODUCT_NAME =
  process.env.NEXT_PUBLIC_PRODUCT_NAME?.trim() || 'DevLumiq ATS';

export const PRODUCT_SHORT = 'DevLumiq ATS';

export const SUITE_NAME = 'DevLumiq Suite';
