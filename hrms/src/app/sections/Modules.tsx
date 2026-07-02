'use client';

import { Check } from 'lucide-react';
import FadeIn from './FadeIn';

const MODULES = [
  { role: 'HR Admin', color: 'from-brand-600 to-teal-700', badge: 'bg-brand-100 text-brand-700', items: ['Employee database', 'Leave approvals', 'Payroll runs', 'Onboarding wizard', 'Custom reports'] },
  { role: 'Manager', color: 'from-violet-600 to-fuchsia-700', badge: 'bg-violet-100 text-violet-700', items: ['Team dashboard', 'Attendance overview', 'Performance goals', 'Leave requests', 'Training pipeline'] },
  { role: 'Employee', color: 'from-amber-500 to-orange-600', badge: 'bg-amber-100 text-amber-700', items: ['My profile & docs', 'Leave applications', 'Payslip history', 'Training enrolment', 'Expense claims'] },
  { role: 'Payroll Admin', color: 'from-emerald-600 to-green-700', badge: 'bg-emerald-100 text-emerald-700', items: ['Salary structures', 'Pay run processing', 'Tax declarations', 'Payslip generation', 'Disbursement logs'] },
];

export default function Modules() {
  return (
    <section id="modules" className="py-24 sm:py-32 bg-stone-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <FadeIn className="text-center mb-14">
          <span className="inline-block px-3 py-1 rounded-full bg-violet-50 text-violet-700 text-xs font-bold uppercase tracking-widest mb-4">Role-based access</span>
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-stone-900 tracking-tight">The right view for every role</h2>
          <p className="mt-4 text-lg text-stone-500 max-w-2xl mx-auto">7 built-in roles — Super Admin, HR Admin, HR Manager, Payroll Admin, Manager, Employee, Recruiter. Each gets exactly the right permissions.</p>
        </FadeIn>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {MODULES.map((m, i) => (
            <FadeIn key={m.role} delay={i * 0.08}>
              <div className="h-full rounded-2xl overflow-hidden border border-stone-200 bg-white hover:shadow-xl transition-shadow duration-300">
                <div className={`h-2 bg-gradient-to-r ${m.color}`} />
                <div className="p-6">
                  <span className={`inline-block px-2.5 py-1 rounded-full text-xs font-bold mb-4 ${m.badge}`}>{m.role}</span>
                  <ul className="space-y-2.5">
                    {m.items.map(item => (
                      <li key={item} className="flex items-center gap-2.5 text-sm text-stone-700">
                        <Check className="w-4 h-4 text-emerald-500 flex-shrink-0" />
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </FadeIn>
          ))}
        </div>
      </div>
    </section>
  );
}
