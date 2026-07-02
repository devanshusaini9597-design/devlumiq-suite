'use client';

import { Star } from 'lucide-react';
import FadeIn from './FadeIn';

const TESTIMONIALS = [
  { name: 'Priya Menon', title: 'HR Director, TechNova', avatar: 'PM', color: 'bg-brand-600', quote: 'Workflow.mk replaced three separate tools. Our payroll cycle went from 3 days to 4 hours, and managers actually love using it.' },
  { name: 'Rahul Sharma', title: 'Co-founder, Kira Health', avatar: 'RS', color: 'bg-violet-600', quote: "Onboarding new hires used to be a mess of emails and spreadsheets. Now it's a beautiful checklist that completes itself." },
  { name: 'Sarah Chen', title: 'VP People Ops, Flexa', avatar: 'SC', color: 'bg-amber-600', quote: 'The role-based access is exactly right. Managers see what they need, employees see their own data — nothing more, nothing less.' },
];

export default function Testimonials() {
  return (
    <section className="py-24 sm:py-32 bg-stone-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <FadeIn className="text-center mb-14">
          <span className="inline-block px-3 py-1 rounded-full bg-amber-50 text-amber-700 text-xs font-bold uppercase tracking-widest mb-4">Customer stories</span>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-stone-900 tracking-tight">Loved by HR teams</h2>
        </FadeIn>

        <div className="grid md:grid-cols-3 gap-6">
          {TESTIMONIALS.map((t, i) => (
            <FadeIn key={t.name} delay={i * 0.1}>
              <div className="h-full bg-white rounded-2xl p-6 border border-stone-100 shadow-sm hover:shadow-md transition-shadow">
                <div className="flex gap-0.5 mb-5">
                  {[...Array(5)].map((_, i) => <Star key={i} className="w-4 h-4 fill-amber-400 text-amber-400" />)}
                </div>
                <p className="text-stone-700 text-sm leading-relaxed mb-6">&ldquo;{t.quote}&rdquo;</p>
                <div className="flex items-center gap-3">
                  <div className={`w-10 h-10 rounded-xl ${t.color} flex items-center justify-center text-white text-sm font-bold flex-shrink-0`}>{t.avatar}</div>
                  <div>
                    <p className="font-semibold text-stone-900 text-sm">{t.name}</p>
                    <p className="text-xs text-stone-500">{t.title}</p>
                  </div>
                </div>
              </div>
            </FadeIn>
          ))}
        </div>
      </div>
    </section>
  );
}
