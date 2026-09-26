/**
 * Platform product branding for the landing / control-plane app.
 * Override via NEXT_PUBLIC_PRODUCT_NAME (from suite.config.json productName).
 */
export const SUITE_NAME = 'DevLumiq Suite';

export const PRODUCT_NAME =
  process.env.NEXT_PUBLIC_PRODUCT_NAME?.trim() || SUITE_NAME;

export const PRODUCT_SHORT = PRODUCT_NAME;

/** Swap leftover DevLumiq copy for the deployed product name. */
export function applyProductBrand(text: string): string {
  if (!text) return text;
  return text.replace(/DevLumiq Suite/g, PRODUCT_NAME).replace(/DevLumiq/g, PRODUCT_NAME);
}
