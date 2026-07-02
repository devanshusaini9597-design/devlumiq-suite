'use client';

import { Sparkles, UserCheck, TrendingUp } from 'lucide-react';
import FadeIn from './FadeIn';

const STEPS = [
  { n: '01', icon: Sparkles, title: 'Sign up & configure', desc: 'Create your company account. The setup wizard walks you through departments, leave types, salary structures, and work shifts in minutes.' },
  { n: '02', icon: UserCheck, title: 'Invite your team', desc: 'Import employees via CSV or invite them individually. Each person gets a welcome email with their personalised login credentials.' },
  { n: '03', icon: TrendingUp, title: 'Start managing', desc: 'Approve leaves, run payroll, track attendance, review performance — everything from a single, beautiful dashboard.' },
];

export default function HowItWorks() {
  return (
    <section className="py-24 sm:py-32 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <FadeIn className="text-center mb-16">
          <span className="inline-block px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 text-xs font-bold uppercase tracking-widest mb-4">Get started in minutes</span>
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-stone-900 tracking-tight">Up and running in 3 steps</h2>
        </FadeIn>

        <div className="relative grid md:grid-cols-3 gap-8 lg:gap-12">
          <div className="hidden md:block absolute top-10 left-[calc(16.67%+1rem)] right-[calc(16.67%+1rem)] h-px bg-gradient-to-r from-brand-200 via-brand-400 to-brand-200" />

          {STEPS.map((step, i) => (
            <FadeIn key={step.n} delay={i * 0.15} className="relative text-center">
              <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-brand-500 to-teal-600 flex items-center justify-center mx-auto mb-6 shadow-xl shadow-brand-200/60 relative z-10">
                <step.icon className="w-9 h-9 text-white" />
                <span className="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-stone-900 text-white text-[10px] font-bold flex items-center justify-center">{step.n}</span>
              </div>
              <h3 className="text-lg font-bold text-stone-900 mb-2">{step.title}</h3>
              <p className="text-stone-500 text-sm leading-relaxed">{step.desc}</p>
            </FadeIn>
          ))}
        </div>
      </div>
    </section>
  );
}
