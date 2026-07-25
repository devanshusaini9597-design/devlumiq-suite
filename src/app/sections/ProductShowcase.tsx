'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { Sparkles, Briefcase, Building2 } from 'lucide-react';
import { fadeUp, stagger } from '@/lib/landing-animations';
import { useLandingLocale } from '@/components/providers/LandingLocaleProvider';
import { tIndexed, tList } from '@/lib/landing-i18n-helpers';

export default function ProductShowcase() {
  const { t } = useLandingLocale();
  const [activeTab, setActiveTab] = useState<'ats' | 'hrms'>('ats');

  const atsFeatures = tIndexed<{ title: string; desc: string }>(
    t,
    'productShowcase.ats.features',
    8,
    ['title', 'desc'],
  );
  const hrmsFeatures = tIndexed<{ title: string; desc: string }>(
    t,
    'productShowcase.hrms.features',
    8,
    ['title', 'desc'],
  );
  const atsExtras = tList(t, 'productShowcase.ats.extras', 8);
  const hrmsExtras = tList(t, 'productShowcase.hrms.extras', 8);

  const features = activeTab === 'ats' ? atsFeatures : hrmsFeatures;
  const extras = activeTab === 'ats' ? atsExtras : hrmsExtras;

  return (
    <section id="modules" className="py-16 sm:py-24 lg:py-28 relative overflow-x-clip">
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
              {t('productShowcase.badge')}
            </span>
          </div>
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-extrabold text-white mb-5">
            {t('productShowcase.title')}{' '}
            <span className="gradient-text">{t('productShowcase.titleHighlight')}</span>
          </h2>
          <p className="max-w-2xl mx-auto text-base sm:text-lg text-white/60 px-2">
            {t('productShowcase.sub')}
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
              <span className="hidden sm:inline">{t('productShowcase.tab.atsFull')}</span> {t('productShowcase.tab.ats')}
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
              <span className="hidden sm:inline">{t('productShowcase.tab.hrmsFull')}</span> {t('productShowcase.tab.hrms')}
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
