/**
 * Billing UI display — MKD list prices (align Stripe Price IDs in .env to match).
 * Prices are sourced from central plan definitions in plans.ts.
 */
import { PLANS } from './plans';

export const BILLING_CURRENCY = 'MKD' as const;

export const HRMS_PLAN_PRICES = {
  FREE: PLANS.FREE.price,
  STARTER: PLANS.STARTER.price,
  PRO: PLANS.PRO.price,
  ENTERPRISE: PLANS.ENTERPRISE.price,
} as const;

export function formatPlanPrice(
  amount: number,
  options?: { perMonth?: boolean },
): string {
  if (amount === 0) return 'Free';
  const formatted = amount.toLocaleString('mk-MK');
  const suffix = options?.perMonth !== false ? '/mo' : '';
  return `${formatted} ден${suffix}`;
}
