'use client';

import Link from 'next/link';
import { Check } from 'lucide-react';
import FadeIn from './FadeIn';
import { clientBundleRegisterUrl } from '@/lib/platform-urls';
import { PLANS, PLAN_ORDER, type PlanKey } from '@/lib/plans';
import { formatPlanPrice } from '@/lib/billing-display';
import { supportMailbox } from '@/lib/product';

const REGISTER_URL = clientBundleRegisterUrl();
const HIGHLIGHT: PlanKey = 'PRO';

export default function Pricing() {
  return (
    <section id="pricing" className="py-24 sm:py-32 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <FadeIn className="text-center mb-14">
          <span className="inline-block px-3 py-1 rounded-full bg-brand-50 text-brand-700 text-xs font-bold uppercase tracking-widest mb-4">
            Simple pricing
          </span>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-stone-900 tracking-tight">
            Plans for every stage
          </h2>
          <p className="mt-4 text-stone-500 text-lg max-w-xl mx-auto">
            Flat monthly tiers with Stripe self-serve billing. Module access and storage scale with your plan.
          </p>
        </FadeIn>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-8 items-start">
          {PLAN_ORDER.map((key, i) => {
            const plan = PLANS[key];
            const highlight = key === HIGHLIGHT;
            return (
              <FadeIn key={key} delay={i * 0.08}>
                <div
                  className={`relative rounded-2xl border h-full flex flex-col ${
                    highlight
                      ? 'border-brand-400 shadow-2xl shadow-brand-100 ring-1 ring-brand-400/30 bg-gradient-to-b from-brand-50/60 to-white'
                      : 'border-stone-200 bg-white'
                  } p-7`}
                >
                  {highlight && (
                    <div className="absolute -top-3.5 inset-x-0 flex justify-center">
                      <span className="px-4 py-1 rounded-full bg-brand-600 text-white text-xs font-bold shadow-lg">
                        Most popular
                      </span>
                    </div>
                  )}
                  <p className="font-bold text-stone-900 text-lg">{plan.name}</p>
                  <p className="text-stone-500 text-sm mt-1 mb-5">{plan.description}</p>
                  <div className="flex items-baseline gap-1 mb-2">
                    <span className="text-3xl font-extrabold text-stone-900">
                      {formatPlanPrice(plan.price, { perMonth: false })}
                    </span>
                    {plan.price > 0 && <span className="text-stone-500 font-medium">/mo</span>}
                  </div>
                  <p className="text-xs text-stone-500 mb-6">
                    {plan.seats} seats · {plan.maxStorageMb >= 1024
                      ? `${Math.round(plan.maxStorageMb / 1024)} GB`
                      : `${plan.maxStorageMb} MB`}
                  </p>
                  <ul className="space-y-3 mb-8 flex-1">
                    <li className="flex items-center gap-2.5 text-sm text-stone-700">
                      <Check className={`w-4 h-4 flex-shrink-0 ${highlight ? 'text-brand-600' : 'text-emerald-500'}`} />
                      Up to {plan.seats} employees
                    </li>
                    <li className="flex items-center gap-2.5 text-sm text-stone-700">
                      <Check className={`w-4 h-4 flex-shrink-0 ${highlight ? 'text-brand-600' : 'text-emerald-500'}`} />
                      {plan.maxHrAdmins} HR admin seat{plan.maxHrAdmins === 1 ? '' : 's'}
                    </li>
                    <li className="flex items-center gap-2.5 text-sm text-stone-700">
                      <Check className={`w-4 h-4 flex-shrink-0 ${highlight ? 'text-brand-600' : 'text-emerald-500'}`} />
                      {plan.features.length} module groups
                    </li>
                  </ul>
                  <Link
                    href={key === 'ENTERPRISE' ? `mailto:${supportMailbox()}` : REGISTER_URL}
                    className={`block text-center px-4 py-3 rounded-xl font-bold text-sm transition-all ${
                      highlight
                        ? 'bg-brand-600 hover:bg-brand-700 text-white shadow-lg shadow-brand-200'
                        : 'border border-stone-200 hover:border-stone-300 text-stone-800 hover:bg-stone-50'
                    }`}
                  >
                    {key === 'FREE' ? 'Start free' : key === 'ENTERPRISE' ? 'Contact sales' : 'Start free trial'}
                  </Link>
                </div>
              </FadeIn>
            );
          })}
        </div>

        <div className="text-center mt-10">
          <Link href="/pricing" className="text-brand-700 font-semibold text-sm hover:underline">
            Compare all features →
          </Link>
        </div>
      </div>
    </section>
  );
}
