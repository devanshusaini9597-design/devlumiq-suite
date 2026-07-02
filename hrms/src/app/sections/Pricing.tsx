'use client';

import Link from 'next/link';
import { Check } from 'lucide-react';
import FadeIn from './FadeIn';

const PLANS = [
  { name: 'Starter', price: '₹999', period: '/mo', desc: 'Perfect for small teams getting started.', highlight: false, features: ['Up to 25 employees', '8 core modules', 'Leave & attendance', 'Basic payroll', 'Email support'] },
  { name: 'Growth', price: '₹2,499', period: '/mo', desc: 'Everything you need to scale your HR.', highlight: true, features: ['Up to 250 employees', 'All 20 modules', 'Advanced analytics', 'Multi-currency payroll', 'Priority support', 'Custom workflows', 'Audit logs'] },
  { name: 'Enterprise', price: 'Custom', period: '', desc: 'Tailored for large, complex organisations.', highlight: false, features: ['Unlimited employees', 'Dedicated instance', 'SSO & SAML', 'SLA guarantee', '24/7 phone support', 'Onboarding success manager', 'Custom integrations'] },
];

export default function Pricing() {
  return (
    <section id="pricing" className="py-24 sm:py-32 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <FadeIn className="text-center mb-14">
          <span className="inline-block px-3 py-1 rounded-full bg-brand-50 text-brand-700 text-xs font-bold uppercase tracking-widest mb-4">Simple pricing</span>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-stone-900 tracking-tight">Plans for every stage</h2>
          <p className="mt-4 text-stone-500 text-lg max-w-xl mx-auto">No per-seat surprises. Pay a flat monthly fee based on headcount tier.</p>
        </FadeIn>

        <div className="grid md:grid-cols-3 gap-6 lg:gap-8 items-start">
          {PLANS.map((plan, i) => (
            <FadeIn key={plan.name} delay={i * 0.1}>
              <div className={`relative rounded-2xl border ${plan.highlight ? 'border-brand-400 shadow-2xl shadow-brand-100 ring-1 ring-brand-400/30' : 'border-stone-200'} p-7 ${plan.highlight ? 'bg-gradient-to-b from-brand-50/60 to-white' : 'bg-white'}`}>
                {plan.highlight && (
                  <div className="absolute -top-3.5 inset-x-0 flex justify-center">
                    <span className="px-4 py-1 rounded-full bg-brand-600 text-white text-xs font-bold shadow-lg">Most popular</span>
                  </div>
                )}
                <p className="font-bold text-stone-900 text-lg">{plan.name}</p>
                <p className="text-stone-500 text-sm mt-1 mb-5">{plan.desc}</p>
                <div className="flex items-baseline gap-1 mb-7">
                  <span className="text-4xl font-extrabold text-stone-900">{plan.price}</span>
                  {plan.period && <span className="text-stone-500 font-medium">{plan.period}</span>}
                </div>
                <ul className="space-y-3 mb-8">
                  {plan.features.map(f => (
                    <li key={f} className="flex items-center gap-2.5 text-sm text-stone-700">
                      <Check className={`w-4 h-4 flex-shrink-0 ${plan.highlight ? 'text-brand-600' : 'text-emerald-500'}`} />
                      {f}
                    </li>
                  ))}
                </ul>
                <Link href="/signup" className={`block text-center px-4 py-3 rounded-xl font-bold text-sm transition-all ${plan.highlight ? 'bg-brand-600 hover:bg-brand-700 text-white shadow-lg shadow-brand-200' : 'border border-stone-200 hover:border-stone-300 text-stone-800 hover:bg-stone-50'}`}>
                  {plan.price === 'Custom' ? 'Contact sales' : 'Start free trial'}
                </Link>
              </div>
            </FadeIn>
          ))}
        </div>
      </div>
    </section>
  );
}
