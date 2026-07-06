/**
 * Platform product branding (DevLumiq Suite defaults).
 * Buyers customize their own company name/logo in HRMS → Settings → Company.
 * Override platform name per deployment via NEXT_PUBLIC_PRODUCT_NAME in .env.
 */
export const PRODUCT_NAME =
  process.env.NEXT_PUBLIC_PRODUCT_NAME?.trim() || 'DevLumiq HRMS';

export const PRODUCT_SHORT = 'DevLumiq HRMS';

export const SUITE_NAME = 'DevLumiq Suite';
