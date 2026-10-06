'use client';

import FadeIn from './FadeIn';
import FAQItem from './FAQItem';
import { PRODUCT_NAME, supportMailbox } from '@/lib/product';

const FAQS = [
  { q: 'Can I try before buying?', a: 'Yes — every plan starts with a 14-day free trial, no credit card required. You can also explore the live demo instantly without signing up using the button above.' },
  { q: 'How many employees can I manage?', a: 'Starter supports up to 25 employees, Growth up to 250, and Enterprise is unlimited. You can upgrade at any time directly from your dashboard.' },
  { q: 'Is data migrated from my existing system?', a: 'We provide CSV import for employees, departments, and payroll history. Our onboarding team assists Enterprise customers with full data migrations at no extra cost.' },
  { q: 'How does role-based access work?', a: `${PRODUCT_NAME} ships with 7 pre-configured roles — Super Admin, HR Admin, HR Manager, Payroll Admin, Manager, Recruiter, and Employee. Each role has precisely scoped permissions across all 20 modules.` },
  { q: 'What payroll currencies are supported?', a: 'We support 12+ currencies including INR, USD, GBP, EUR, AED, and SGD. Multi-currency payroll runs can process different currencies within the same pay period.' },
  { q: 'Is my data safe if I cancel?', a: 'You can export all your data as CSV/Excel at any time. After cancellation, data is retained for 30 days then permanently deleted per our data retention policy.' },
  { q: 'Do you offer an API?', a: 'Yes — a full REST API is available on Growth and Enterprise plans. Webhooks are supported for real-time events like new hires, leave approvals, and payroll completions.' },
];

export default function FAQ() {
  return (
    <section id="faq" className="py-24 sm:py-32 bg-white">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
        <FadeIn className="text-center mb-14">
          <span className="inline-block px-3 py-1 rounded-full bg-stone-100 text-stone-600 text-xs font-bold uppercase tracking-widest mb-4">Got questions?</span>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-stone-900 tracking-tight">Frequently asked questions</h2>
          <p className="mt-4 text-stone-500 max-w-xl mx-auto">Everything you need to know about {PRODUCT_NAME}. Can&apos;t find the answer? Reach out to our team.</p>
        </FadeIn>
        <FadeIn>
          <div className="rounded-2xl border border-stone-200 overflow-hidden bg-white shadow-sm">
            {FAQS.map((faq) => <FAQItem key={faq.q} q={faq.q} a={faq.a} />)}
          </div>
        </FadeIn>
        <FadeIn delay={0.15} className="mt-8 text-center">
          <p className="text-stone-500 text-sm">
            Still have questions?{' '}
            <a href={`mailto:${supportMailbox()}`} className="text-brand-600 hover:underline font-semibold">{supportMailbox()}</a>
          </p>
        </FadeIn>
      </div>
    </section>
  );
}
