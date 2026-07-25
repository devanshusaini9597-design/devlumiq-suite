'use client';

import { CheckCircle2 } from 'lucide-react';
import FadeIn from './FadeIn';

const HIGHLIGHTS = [
  { title: 'Unified HR workspace', desc: 'Employee records, payroll, attendance, and performance in one platform — no juggling separate tools.' },
  { title: 'Role-based access', desc: 'Managers, HR admins, and employees each see exactly what their role requires — nothing more.' },
  { title: 'Self-hosted & customizable', desc: 'Full source code included. Deploy on your infrastructure and extend modules to match your workflows.' },
];

export default function Testimonials() {
  return (
    <section className="py-24 sm:py-32 bg-stone-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <FadeIn className="text-center mb-14">
          <span className="inline-block px-3 py-1 rounded-full bg-amber-50 text-amber-700 text-xs font-bold uppercase tracking-widest mb-4">Platform highlights</span>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-stone-900 tracking-tight">Built for real HR workflows</h2>
        </FadeIn>

        <div className="grid md:grid-cols-3 gap-6">
          {HIGHLIGHTS.map((h, i) => (
            <FadeIn key={h.title} delay={i * 0.1}>
              <div className="h-full bg-white rounded-2xl p-6 border border-stone-100 shadow-sm hover:shadow-md transition-shadow">
                <CheckCircle2 className="w-5 h-5 text-brand-500 mb-4" />
                <h3 className="font-semibold text-stone-900 text-base mb-2">{h.title}</h3>
                <p className="text-stone-600 text-sm leading-relaxed">{h.desc}</p>
              </div>
            </FadeIn>
          ))}
        </div>
      </div>
    </section>
  );
}
