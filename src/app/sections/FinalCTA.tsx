'use client';

import { motion } from 'framer-motion';
import { Zap, Play, ArrowRight } from 'lucide-react';
import { fadeUp } from '@/lib/landing-animations';
import { useLandingLocale } from '@/components/providers/LandingLocaleProvider';
import { useLandingCms } from '@/components/providers/LandingCmsProvider';
import { SHOW_DEMO_LOGIN } from '@/lib/landing-mode';

export default function FinalCTA() {
  const { t } = useLandingLocale();
  const { copy, content } = useLandingCms();

  return (
    <section className="py-16 sm:py-24 lg:py-28 relative overflow-x-clip">
      <div className="section-divider" />
      <div className="max-w-4xl mx-auto px-4 sm:px-6 pt-20 text-center">
        <motion.div
          variants={fadeUp}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
        >
          <h2 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-extrabold text-white mb-6">
            {copy.finalTitle || t('finalCTA.title')}
            <br />
            <span className="gradient-text">{t('finalCTA.titleHighlight')}</span>
          </h2>
          <p className="max-w-xl mx-auto text-base sm:text-lg text-white/60 mb-10 px-2">
            {copy.finalSub || t('finalCTA.sub')}
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <a href={content.primaryCtaHref || '/register'} className="btn-primary text-base group">
              <Zap className="w-5 h-5 transition-transform duration-300 group-hover:rotate-12" />
              {copy.ctaPrimary || t('finalCTA.start')}
              <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
            </a>
            {SHOW_DEMO_LOGIN && content.showDemo ? (
            <a href={content.secondaryCtaHref || '/register'} className="btn-secondary text-base group">
              <Play className="w-5 h-5 transition-transform duration-300 group-hover:scale-110" />
              {copy.ctaSecondary || t('finalCTA.demo')}
              <span className="ml-1 px-2 py-0.5 text-[10px] font-bold bg-brand-500/20 text-brand-300 rounded-full">{t('finalCTA.noSignup')}</span>
            </a>
            ) : (
            <a href="/pricing" className="btn-secondary text-base group">
              {copy.ctaSecondary || t('pricing.title')}
            </a>
            )}
          </div>
        </motion.div>
      </div>
    </section>
  );
}
