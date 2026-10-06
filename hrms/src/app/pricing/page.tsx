'use client';

import Link from 'next/link';
import { Check, ArrowLeft } from 'lucide-react';
import { PLANS, PLAN_ORDER, type PlanKey } from '@/lib/plans';
import { formatPlanPrice } from '@/lib/billing-display';
import { clientBundleRegisterUrl } from '@/lib/platform-urls';
import { supportMailbox } from '@/lib/product';

const REGISTER_URL = clientBundleRegisterUrl();

const FEATURE_LABELS: Record<string, string> = {
  core: 'Core HR (employees, leave, attendance)',
  payroll: 'Payroll & payslips',
  training: 'Training programs',
  assets: 'Asset management',
  onboarding: 'Onboarding workflows',
  performance: 'Performance reviews',
  compensation: 'Compensation reviews',
  recruitment: 'Recruitment module',
  surveys: 'Employee surveys',
  analytics: 'Advanced analytics',
  audit_logs: 'Audit logs',
  doc_templates: 'Document templates',
  sso: 'SSO (cross-app login)',
};

const HIGHLIGHT: PlanKey = 'PRO';

export default function PricingPage() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-stone-50 via-white to-teal-50/40">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-sm text-stone-500 hover:text-stone-800 mb-8"
        >
          <ArrowLeft className="w-4 h-4" /> Back to home
        </Link>

        <div className="text-center mb-12">
          <span className="inline-block px-3 py-1 rounded-full bg-teal-50 text-teal-700 text-xs font-bold uppercase tracking-widest mb-4">
            SaaS pricing
          </span>
          <h1 className="text-3xl sm:text-5xl font-extrabold text-stone-900 tracking-tight">
            Plans that scale with your team
          </h1>
          <p className="mt-4 text-stone-500 text-lg max-w-2xl mx-auto">
            Self-serve Stripe billing — upgrade, downgrade, or cancel anytime from your tenant settings.
          </p>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {PLAN_ORDER.map((key) => {
            const plan = PLANS[key];
            const popular = key === HIGHLIGHT;
            return (
              <div
                key={key}
                className={`relative rounded-2xl border p-6 flex flex-col ${
                  popular
                    ? 'border-teal-400 bg-gradient-to-b from-teal-50/80 to-white shadow-xl shadow-teal-100 ring-1 ring-teal-400/30'
                    : 'border-stone-200 bg-white'
                }`}
              >
                {popular && (
                  <span className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-0.5 rounded-full bg-teal-600 text-white text-xs font-bold">
                    Most popular
                  </span>
                )}
                <p className="font-bold text-stone-900 text-lg">{plan.name}</p>
                <p className="text-stone-500 text-sm mt-1 mb-4 min-h-[40px]">{plan.description}</p>
                <div className="flex items-baseline gap-1 mb-2">
                  <span className="text-3xl font-extrabold text-stone-900">
                    {formatPlanPrice(plan.price, { perMonth: false })}
                  </span>
                  {plan.price > 0 && <span className="text-stone-500 text-sm">/mo</span>}
                </div>
                <p className="text-xs text-stone-500 mb-5">
                  Up to {plan.seats} employees · {plan.maxHrAdmins} HR admin
                  {plan.maxHrAdmins === 1 ? '' : 's'} · {plan.maxStorageMb >= 1024
                    ? `${Math.round(plan.maxStorageMb / 1024)} GB`
                    : `${plan.maxStorageMb} MB`}{' '}
                  storage
                </p>
                <ul className="space-y-2 mb-8 flex-1">
                  {plan.features.map((f) => (
                    <li key={f} className="flex items-start gap-2 text-sm text-stone-700">
                      <Check className={`w-4 h-4 mt-0.5 shrink-0 ${popular ? 'text-teal-600' : 'text-emerald-500'}`} />
                      {FEATURE_LABELS[f] ?? f}
                    </li>
                  ))}
                </ul>
                <Link
                  href={key === 'ENTERPRISE' ? `mailto:${supportMailbox()}` : REGISTER_URL}
                  className={`block text-center px-4 py-3 rounded-xl font-bold text-sm transition-all ${
                    popular
                      ? 'bg-teal-600 hover:bg-teal-700 text-white shadow-lg shadow-teal-200'
                      : 'border border-stone-200 hover:border-stone-300 text-stone-800 hover:bg-stone-50'
                  }`}
                >
                  {key === 'FREE' ? 'Start free' : key === 'ENTERPRISE' ? 'Contact sales' : 'Start free trial'}
                </Link>
              </div>
            );
          })}
        </div>

        <p className="text-center text-sm text-stone-500 mt-10">
          Already have an account?{' '}
          <Link href="/login" className="text-teal-700 font-semibold hover:underline">
            Sign in
          </Link>{' '}
          and upgrade from Settings → Billing.
        </p>
      </div>
    </div>
  );
}
