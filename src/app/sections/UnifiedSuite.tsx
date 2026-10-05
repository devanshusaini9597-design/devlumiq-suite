'use client';

import { motion } from 'framer-motion';
import {
  Link2,
  UserPlus,
  Briefcase,
  Building2,
  ArrowRight,
  RefreshCw,
  LayoutDashboard,
} from 'lucide-react';
import { fadeUp, stagger } from '@/lib/landing-animations';
import { useLandingLocale } from '@/components/providers/LandingLocaleProvider';
import { tIndexed } from '@/lib/landing-i18n-helpers';
import { SHOW_DEMO_LOGIN } from '@/lib/landing-mode';

const stepIcons = [UserPlus, Briefcase, Building2, RefreshCw];

export default function UnifiedSuite() {
  const { t } = useLandingLocale();
  const steps = tIndexed<{ title: string; desc: string }>(
    t,
    'unifiedSuite.steps',
    4,
    ['title', 'desc'],
  ).map((step, i) => ({ ...step, icon: stepIcons[i] }));

  return (
    <section id="unified-suite" className="py-16 sm:py-24 lg:py-28 relative overflow-x-clip">
      <div className="section-divider" />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-12 sm:pt-20">
        <motion.div
          variants={fadeUp}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
          className="text-center mb-14"
        >
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full glass-strong mb-5">
            <Link2 className="w-3.5 h-3.5 text-accent-cyan" />
            <span className="text-[11px] font-semibold tracking-widest text-white/60 uppercase">
              {t('unifiedSuite.badge')}
            </span>
          </div>
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-extrabold text-white mb-5">
            {t('unifiedSuite.title')}{' '}
            <span className="gradient-text">{t('unifiedSuite.titleHighlight')}</span>
          </h2>
          <p className="max-w-2xl mx-auto text-base sm:text-lg text-white/60 px-2">
            {t('unifiedSuite.sub')}
          </p>
        </motion.div>

        <motion.div
          variants={stagger}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: '-60px' }}
          className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-12"
        >
          {steps.map((step, i) => {
            const Icon = step.icon;
            return (
              <motion.div
                key={step.title}
                variants={fadeUp}
                custom={i}
                className="glass-card bento-glow rounded-2xl p-5 sm:p-6 relative group"
              >
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-10 h-10 rounded-xl bg-brand-500/15 flex items-center justify-center transition-all duration-500 group-hover:bg-brand-500/25 group-hover:shadow-[0_0_16px_-4px_rgba(13,148,136,0.35)]">
                    <Icon className="w-5 h-5 text-brand-300" />
                  </div>
                  <span className="text-[11px] font-bold tracking-widest text-white/35 uppercase">
                    {String(i + 1).padStart(2, '0')}
                  </span>
                </div>
                <h3 className="text-sm font-bold text-white mb-2 group-hover:text-brand-200 transition-colors">
                  {step.title}
                </h3>
                <p className="text-xs leading-relaxed text-white/60 group-hover:text-white/75 transition-colors">
                  {step.desc}
                </p>
              </motion.div>
            );
          })}
        </motion.div>

        <motion.div
          variants={fadeUp}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
          custom={1}
          className="glass-strong rounded-2xl p-6 sm:p-8 flex flex-col lg:flex-row items-start lg:items-center gap-6 lg:gap-10"
        >
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-3">
              <LayoutDashboard className="w-4 h-4 text-accent-cyan" />
              <span className="text-[11px] font-semibold tracking-widest text-white/50 uppercase">
                {t('unifiedSuite.note.badge')}
              </span>
            </div>
            <h3 className="text-lg sm:text-xl font-bold text-white mb-2">
              {t('unifiedSuite.note.title')}
            </h3>
            <p className="text-sm text-white/55 leading-relaxed max-w-2xl">
              {t('unifiedSuite.note.desc')}
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-3 w-full lg:w-auto shrink-0">
            <a href="/register" className="btn-primary text-sm group justify-center">
              {t('unifiedSuite.cta.register')}
              <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
            </a>
            {SHOW_DEMO_LOGIN ? (
            <a href="/demo" className="btn-secondary text-sm group justify-center">
              {t('unifiedSuite.cta.demo')}
            </a>
            ) : (
            <a href="/login?redirect=/portal" className="btn-secondary text-sm group justify-center">
              {t('nav.login')}
            </a>
            )}
          </div>
        </motion.div>
      </div>
    </section>
  );
}
