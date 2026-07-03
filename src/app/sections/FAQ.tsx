'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { ChevronDown } from 'lucide-react';
import { fadeUp, stagger } from '@/lib/landing-animations';

export default function FAQ() {
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  const faqs = [
    { q: 'What tech stack does DevLumiq Suite use?', a: 'Both applications are built with Next.js 15 (App Router), React 19, TypeScript, Prisma ORM, PostgreSQL, and Tailwind CSS. The ATS also uses Framer Motion for animations and Chart.js for analytics dashboards.' },
    { q: 'Is the source code included?', a: 'Yes. Both licenses include the complete, unobfuscated TypeScript source code for the ATS, HRMS, Chrome extension, and this landing page. No locked files or compiled bundles.' },
    { q: 'What is the difference between Regular and Extended licenses?', a: 'The Regular license allows use in a single end product where users are not charged. The Extended license permits charging end users for access — suitable for SaaS, subscription, or multi-tenant commercial products.' },
    { q: 'Do the AI features require an API key?', a: 'No. All AI features (resume parsing, candidate ranking, screening) work without an OpenAI key using built-in rule-based fallbacks. Adding an OpenAI key enables GPT-powered enhancements for more advanced results.' },
    { q: 'Can I deploy this on my own server?', a: 'Yes. DevLumiq Suite can be deployed anywhere Node.js runs — Vercel, Netlify, AWS, DigitalOcean, or your own VPS. It uses PostgreSQL as the database, which can be hosted on services like Neon, Supabase, or self-managed.' },
    { q: 'How many database models are included?', a: 'Dozens of Prisma models across both applications covering candidates, jobs, pipelines, employees, attendance, payroll, leaves, performance reviews, training, expenses, assets, and more.' },
    { q: 'Is multi-tenancy built in?', a: 'Yes. Both ATS and HRMS are built with company-level data isolation. Each registered company gets its own workspace with separate data, users, roles, and settings. This is ideal for SaaS deployments under the Extended license.' },
    { q: 'What languages are supported?', a: 'The ATS includes full i18n support for multiple languages including English, Spanish, French, German, Arabic, Hindi, Chinese, Japanese, Russian, and Portuguese. All UI strings are externalized in translation files.' },
  ];

  return (
    <section className="py-28 relative overflow-hidden">
      <div className="section-divider" />
      <div className="max-w-3xl mx-auto px-4 sm:px-6 pt-20">
        <motion.div
          variants={fadeUp}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
          className="text-center mb-14"
        >
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-extrabold text-white mb-5">
            Frequently Asked{' '}
            <span className="gradient-text">Questions</span>
          </h2>
          <p className="max-w-xl mx-auto text-base sm:text-lg text-white/60 px-2">
            Common questions about DevLumiq Suite, licensing, and setup.
          </p>
        </motion.div>

        <motion.div
          variants={stagger}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: '-50px' }}
          className="space-y-3"
        >
          {faqs.map((faq, i) => (
            <motion.div
              key={i}
              variants={fadeUp}
              custom={i}
              className="glass-card rounded-xl overflow-hidden group/faq transition-all duration-300 hover:border-white/10"
            >
              <button
                onClick={() => setOpenIndex(openIndex === i ? null : i)}
                className="w-full flex items-center justify-between p-5 text-left transition-colors duration-300 hover:bg-white/[0.02]"
              >
                <span className="text-sm font-semibold text-white/80 pr-4 group-hover/faq:text-white transition-colors duration-300">{faq.q}</span>
                <ChevronDown
                  className={`w-4 h-4 text-white/60 flex-shrink-0 transition-transform duration-300 group-hover/faq:text-brand-300 ${
                    openIndex === i ? 'rotate-180' : ''
                  }`}
                />
              </button>
              {openIndex === i && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  transition={{ duration: 0.3, ease: [0.25, 0.46, 0.45, 0.94] }}
                  className="px-5 pb-5"
                >
                  <p className="text-sm text-white/60 leading-relaxed">{faq.a}</p>
                </motion.div>
              )}
            </motion.div>
          ))}
        </motion.div>
      </div>
    </section>
  );
}
