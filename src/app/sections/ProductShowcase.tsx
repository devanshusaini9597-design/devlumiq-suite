'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { Sparkles, Briefcase, Building2 } from 'lucide-react';
import { fadeUp, stagger } from '@/lib/landing-animations';

const atsFeatures = [
  { title: 'Kanban Pipeline', desc: 'Drag-and-drop candidate pipeline with real-time stage changes persisted to the database' },
  { title: 'AI-Powered Tools', desc: 'Resume parsing, candidate ranking, screening, JD generation & email drafting — with or without OpenAI' },
  { title: 'Interview Calendar', desc: 'FullCalendar integration with scheduling, scoring, and Google/Outlook sync-ready architecture' },
  { title: 'Multi-Language Support', desc: 'Full i18n with English, Spanish, French, German, Arabic, Hindi, Chinese, Japanese, Russian & Portuguese' },
  { title: 'Chrome Extension', desc: 'Import LinkedIn profiles directly into your candidate database with one click' },
  { title: 'Email Automation', desc: 'Sequences, templates with variable substitution, and automated drip campaigns' },
  { title: 'Careers Portal', desc: 'Branded public careers page with custom application forms and social sharing' },
  { title: 'Analytics & Reports', desc: 'Pipeline metrics, time-to-hire, source quality analytics with PDF/Excel export' },
];

const hrmsFeatures = [
  { title: 'Employee Directory', desc: 'Complete profiles, org chart, department/designation management and advanced search' },
  { title: 'Attendance & Timesheets', desc: 'Daily check-in/out, shift management, weekly timesheet submission and approval workflows' },
  { title: 'Leave Management', desc: 'Leave types, balance tracking, multi-level approvals, calendar view and carry-forward rules' },
  { title: 'Payroll & Tax', desc: 'CTC breakdown, salary structures, payslip generation, 80C/HRA/LTA/TDS tax declarations' },
  { title: 'Performance Reviews', desc: 'Scheduled reviews, ratings, 360-degree feedback, goal tracking and calibration' },
  { title: 'Onboarding & Offboarding', desc: 'Checklists, task tracking, buddy assignment and orientation scheduling for joiners and leavers' },
  { title: 'Training Programs', desc: 'Training catalogue, enrollments, attendance tracking, certificates and feedback' },
  { title: 'Expenses & Benefits', desc: 'Expense claims with approval workflows, benefit plans, and compensation reviews' },
];

const atsExtras = ['WhatsApp Messaging', 'Background Checks', 'Referral Program', 'E-Signatures', 'Skill Assessments', 'Webhooks & API', 'Zapier Integration', 'Job Board Posting'];
const hrmsExtras = ['Asset Management', 'Help Desk', 'Surveys', 'Document Templates', 'Announcements', 'Audit Logs', 'Internal Job Postings', 'Company Calendar'];

export default function ProductShowcase() {
  const [activeTab, setActiveTab] = useState<'ats' | 'hrms'>('ats');
  const features = activeTab === 'ats' ? atsFeatures : hrmsFeatures;
  const extras = activeTab === 'ats' ? atsExtras : hrmsExtras;

  return (
    <section id="modules" className="py-28 relative overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <motion.div
          variants={fadeUp}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
          className="text-center mb-16"
        >
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full glass-strong mb-5">
            <Sparkles className="w-3.5 h-3.5 text-accent-cyan" />
            <span className="text-[11px] font-semibold tracking-widest text-white/60 uppercase">
              Two Powerful Platforms
            </span>
          </div>
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-extrabold text-white mb-5">
            Everything You Need.{" "}
            <span className="gradient-text">One Suite.</span>
          </h2>
          <p className="max-w-2xl mx-auto text-base sm:text-lg text-white/60 px-2">
            A full-featured Applicant Tracking System and Human Resource Management
            System — each powerful on its own, unstoppable together.
          </p>
        </motion.div>

        <motion.div
          variants={fadeUp}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
          custom={1}
          className="flex justify-center mb-14 px-2"
        >
          <div className="inline-flex flex-wrap justify-center p-1 rounded-xl glass-strong gap-1">
            <button
              onClick={() => setActiveTab('ats')}
              className={`px-3 sm:px-6 py-2.5 sm:py-3 rounded-lg text-xs sm:text-sm font-semibold transition-all duration-300 flex items-center gap-1 sm:gap-2 whitespace-nowrap ${
                activeTab === 'ats'
                  ? 'bg-brand-500 text-white shadow-glow'
                  : 'text-white/50 hover:text-white/90 hover:bg-white/5'
              }`}
            >
              <Briefcase className="w-3.5 h-3.5 sm:w-4 sm:h-4 hidden sm:block flex-shrink-0" />
              <span className="hidden sm:inline">ATS —</span> Recruitment
            </button>
            <button
              onClick={() => setActiveTab('hrms')}
              className={`px-3 sm:px-6 py-2.5 sm:py-3 rounded-lg text-xs sm:text-sm font-semibold transition-all duration-300 flex items-center gap-1 sm:gap-2 whitespace-nowrap ${
                activeTab === 'hrms'
                  ? 'bg-brand-500 text-white shadow-glow'
                  : 'text-white/50 hover:text-white/90 hover:bg-white/5'
              }`}
            >
              <Building2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 hidden sm:block flex-shrink-0" />
              <span className="hidden sm:inline">HRMS —</span> People Ops
            </button>
          </div>
        </motion.div>

        <motion.div
          key={activeTab}
          variants={stagger}
          initial="hidden"
          animate="visible"
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 gap-y-6"
        >
          {features.map((f, i) => (
            <motion.div
              key={f.title}
              variants={fadeUp}
              custom={i}
              className="glass-card bento-glow rounded-2xl p-6 group relative overflow-hidden"
            >
              <div className="absolute top-0 right-0 w-24 h-24 bg-gradient-to-bl from-brand-500/5 to-transparent rounded-bl-full opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none" />
              <h3 className="text-sm font-bold text-white mb-2 group-hover:text-brand-200 transition-colors duration-300">{f.title}</h3>
              <p className="text-xs leading-relaxed text-white/60 group-hover:text-white/80 transition-colors duration-300">
                {f.desc}
              </p>
            </motion.div>
          ))}
        </motion.div>

        <motion.div
          variants={fadeUp}
          initial="hidden"
          animate="visible"
          custom={0}
          className="mt-8 flex flex-wrap justify-center gap-3"
        >
          {extras.map((mod) => (
            <span key={mod} className="px-3 py-1.5 rounded-full glass text-xs text-white/50 font-medium hover:text-white/80 hover:border-white/15 hover:shadow-[0_0_12px_-4px_rgba(13,148,136,0.2)] transition-all duration-300 cursor-default">
              {mod}
            </span>
          ))}
        </motion.div>
      </div>
    </section>
  );
}
