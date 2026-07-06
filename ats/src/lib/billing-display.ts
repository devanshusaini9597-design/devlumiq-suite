/**
 * Billing UI display — MKD list prices (align Stripe Price IDs in .env to match).
 */
export const BILLING_CURRENCY = 'MKD' as const;

export function formatPlanPrice(
  amount: number,
  options?: { perMonth?: boolean },
): string {
  if (amount === 0) return 'Free';
  const formatted = amount.toLocaleString('mk-MK');
  const suffix = options?.perMonth !== false ? '/mo' : '';
  return `${formatted} ден${suffix}`;
}
