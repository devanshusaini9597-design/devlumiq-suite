/**
 * Public SaaS plan catalog (marketing + register).
 * Includes Super Admin Plan CMS overrides when present.
 */
import { NextResponse } from 'next/server';
import {
  SAAS_PLAN_ORDER,
  formatMkd,
  getResolvedSaasPlans,
} from '@/lib/saas-plans';

export const dynamic = 'force-dynamic';

export async function GET() {
  const plans = await getResolvedSaasPlans();
  return NextResponse.json({
    currency: 'MKD',
    plans: SAAS_PLAN_ORDER.map((id) => {
      const p = plans[id];
      return {
        plan: p.plan,
        name: p.name,
        description: p.description,
        monthlyPrice: p.monthlyPrice,
        yearlyPrice: p.yearlyPrice,
        currency: p.currency,
        popular: !!p.popular,
        features: p.features,
        limits: p.limits,
        priceLabel: formatMkd(p.monthlyPrice),
      };
    }),
  });
}
