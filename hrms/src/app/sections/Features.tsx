'use client';

import { Users, Clock, CalendarDays, Wallet, BarChart3, Award, Briefcase, GraduationCap, HeartHandshake, FileText, Package, HelpCircle } from 'lucide-react';
import FadeIn from './FadeIn';

const FEATURES = [
  { icon: Users, title: 'Employee Management', desc: 'Full employee lifecycle — hire, onboard, transfer, promote, offboard.' },
  { icon: Clock, title: 'Attendance & Shifts', desc: 'Clock-in/out, shift schedules, WFH tracking, overtime calculation.' },
  { icon: CalendarDays, title: 'Leave Management', desc: 'Custom leave types, accrual policies, team calendar, bulk approvals.' },
  { icon: Wallet, title: 'Payroll Processing', desc: 'Automated pay runs, salary structures, payslip generation, tax.' },
  { icon: BarChart3, title: 'HR Analytics', desc: 'Headcount trends, attrition, attendance heatmaps, department reports.' },
  { icon: Award, title: 'Performance Reviews', desc: '360° feedback, goal tracking, review cycles, rating calibration.' },
  { icon: Briefcase, title: 'Recruitment (ATS)', desc: 'Job postings, internal mobility, candidate pipeline, offer letters.' },
  { icon: GraduationCap, title: 'Training & L&D', desc: 'Programs, enrolment, completion tracking, skills matrix.' },
  { icon: HeartHandshake, title: 'Benefits & Expenses', desc: 'Benefit plans, expense claims with receipt uploads, reimbursement.' },
  { icon: FileText, title: 'Document Management', desc: 'Upload, categorise, e-sign, expiry alerts for all HR documents.' },
  { icon: Package, title: 'Asset Tracking', desc: 'Assign company assets to employees, condition notes, return flow.' },
  { icon: HelpCircle, title: 'IT Help Desk', desc: 'Employee ticket system, SLA tracking, category routing.' },
];

export default function Features() {
  return (
    <section id="features" className="py-24 sm:py-32 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <FadeIn className="text-center mb-14">
          <span className="inline-block px-3 py-1 rounded-full bg-brand-50 text-brand-700 text-xs font-bold uppercase tracking-widest mb-4">Everything included</span>
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-stone-900 tracking-tight">One platform. Every HR need.</h2>
          <p className="mt-4 text-lg text-stone-500 max-w-2xl mx-auto">No integrations to maintain, no data silos — every module shares the same employee record.</p>
        </FadeIn>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {FEATURES.map(({ icon: Icon, title, desc }, i) => (
            <FadeIn key={title} delay={i * 0.04}>
              <div className="group h-full p-5 rounded-2xl border border-stone-100 bg-white hover:border-brand-200 hover:shadow-lg hover:shadow-brand-50 hover:-translate-y-0.5 transition-all duration-200">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-brand-500 to-teal-600 flex items-center justify-center mb-4 shadow-md shadow-brand-200 group-hover:scale-105 transition-transform">
                  <Icon className="w-5 h-5 text-white" />
                </div>
                <h3 className="font-bold text-stone-900 mb-1.5">{title}</h3>
                <p className="text-sm text-stone-500 leading-relaxed">{desc}</p>
              </div>
            </FadeIn>
          ))}
        </div>
      </div>
    </section>
  );
}
