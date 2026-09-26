/**
 * Platform product branding (DevLumiq Suite defaults).
 * Override per deployment via NEXT_PUBLIC_PRODUCT_NAME in .env
 * (suite.config.json productName → written by scripts/setup-suite.js).
 */
export const SUITE_NAME = 'DevLumiq Suite';

export const MODULE_NAME = 'HRMS';

export const PRODUCT_NAME =
  process.env.NEXT_PUBLIC_PRODUCT_NAME?.trim() || SUITE_NAME;

export const PRODUCT_SHORT = PRODUCT_NAME;

export const PRODUCT_MODULE_NAME = `${PRODUCT_NAME} ${MODULE_NAME}`;

export function applyProductBrand(text: string): string {
  if (!text) return text;
  return text.replace(/DevLumiq Suite/g, PRODUCT_NAME).replace(/DevLumiq/g, PRODUCT_NAME);
}
