'use client';

import { motion } from 'framer-motion';
import { Package, Settings, Code2, Rocket } from 'lucide-react';
import { fadeUp, stagger } from '@/lib/landing-animations';

export default function HowItWorks() {
  const steps = [
    { step: '01', icon: Package, title: 'Purchase & Download', desc: 'Choose a license that fits your use case. Download the complete source code with both ATS and HRMS applications.' },
    { step: '02', icon: Settings, title: 'Configure & Setup', desc: 'Run the automated setup script. Configure your database connection, set environment variables, and seed demo data — all in one command.' },
    { step: '03', icon: Code2, title: 'Customize & Brand', desc: 'Modify the clean TypeScript codebase to match your brand. Adjust colors, logos, features, and workflows to your requirements.' },
    { step: '04', icon: Rocket, title: 'Deploy & Launch', desc: 'Deploy to Vercel, Netlify, or your own server. The platform is production-ready with PostgreSQL and supports multi-tenant setups.' },
  ];

  return (
    <section className="py-28 relative overflow-hidden">
      <div className="section-divider" />
      <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-20">
        <motion.div
          variants={fadeUp}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
          className="text-center mb-16"
        >
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full glass-strong mb-5">
            <Rocket className="w-3.5 h-3.5 text-accent-cyan" />
            <span className="text-[11px] font-semibold tracking-widest text-white/60 uppercase">
              Get Started
            </span>
          </div>
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-extrabold text-white mb-5">
            Up and Running{' '}
            <span className="gradient-text">in Minutes</span>
          </h2>
          <p className="max-w-xl mx-auto text-base sm:text-lg text-white/60 px-2">
            From download to deployment in four straightforward steps.
          </p>
        </motion.div>

        <motion.div
          variants={stagger}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: '-50px' }}
          className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6"
        >
          {steps.map((s, i) => {
            const Icon = s.icon;
            return (
              <motion.div
                key={s.title}
                variants={fadeUp}
                custom={i}
                className="glass-card bento-glow rounded-2xl p-6 relative group"
              >
                <span className="absolute top-4 right-4 text-3xl font-extrabold text-white/[0.04] group-hover:text-brand-500/10 transition-colors duration-500">
                  {s.step}
                </span>
                <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-brand-500/20 to-accent-cyan/10 flex items-center justify-center mb-4 transition-all duration-500 group-hover:shadow-[0_0_20px_-4px_rgba(13,148,136,0.3)] group-hover:from-brand-500/30 group-hover:to-accent-cyan/20">
                  <Icon className="w-5 h-5 text-brand-300 transition-transform duration-500 group-hover:scale-110" />
                </div>
                <h3 className="text-sm font-bold text-white mb-2 group-hover:text-brand-200 transition-colors duration-300">{s.title}</h3>
                <p className="text-xs leading-relaxed text-white/60 group-hover:text-white/75 transition-colors duration-300">{s.desc}</p>
              </motion.div>
            );
          })}
        </motion.div>
      </div>
    </section>
  );
}
