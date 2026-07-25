/**
 * Platform product branding (DevLumiq Suite defaults).
 * Buyers customize their own company name/logo in Settings → Company / Workspace.
 * Override platform name per deployment via NEXT_PUBLIC_PRODUCT_NAME in .env.
 */
export const SUITE_NAME = 'DevLumiq Suite';

export const MODULE_NAME = 'ATS';

export const PRODUCT_NAME =
  process.env.NEXT_PUBLIC_PRODUCT_NAME?.trim() || SUITE_NAME;

export const PRODUCT_SHORT = SUITE_NAME;

export const PRODUCT_MODULE_NAME = `${SUITE_NAME} ${MODULE_NAME}`;
