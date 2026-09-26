'use client';

import { motion } from 'framer-motion';
import { Play, Briefcase, Building2, ArrowUpRight, CircleCheckBig, Sparkles } from 'lucide-react';
import { scaleIn } from '@/lib/landing-animations';
import { useLandingLocale } from '@/components/providers/LandingLocaleProvider';
import { useLandingCms } from '@/components/providers/LandingCmsProvider';
import { tList } from '@/lib/landing-i18n-helpers';

export default function DemoCTA() {
  const { t } = useLandingLocale();
  const { copy, content } = useLandingCms();
  const perks = tList(t, 'demoCTA.perks', 3);
  const demoHref = content.secondaryCtaHref || '/demo';
  if (!content.showDemo) return null;

  return (
    <section id="demo" className="py-16 sm:py-24 lg:py-28 relative overflow-x-clip">
      <div className="section-divider" />
      <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-12 sm:pt-20">
        <motion.div
          variants={scaleIn}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
          className="relative gradient-border rounded-[20px] sm:rounded-[24px]"
        >
          <div className="relative glass-strong rounded-[19px] sm:rounded-[23px] p-6 sm:p-10 md:p-16 text-center overflow-hidden">
            <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-[500px] h-[200px] sm:h-[300px] rounded-full bg-brand-500/15 blur-[100px]" />

            <div className="relative z-10">
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ duration: 20, repeat: Infinity, ease: 'linear' }}
                className="w-16 h-16 mx-auto mb-8 rounded-2xl bg-gradient-to-br from-brand-500 to-accent-cyan flex items-center justify-center shadow-glow-lg"
              >
                <Play className="w-7 h-7 text-white ml-0.5" />
              </motion.div>

              <h2 className="text-2xl sm:text-4xl md:text-5xl font-extrabold text-white mb-4 sm:mb-5">
                {copy.demoTitle || t('demoCTA.title')}
              </h2>
              <p className="max-w-xl mx-auto text-sm sm:text-base md:text-lg text-white/60 mb-8 sm:mb-10 px-1">
                {copy.demoSub || t('demoCTA.sub')}
              </p>

              <a
                href={demoHref}
                className="inline-flex items-center justify-center gap-2 sm:gap-3 px-6 sm:px-10 py-3.5 sm:py-4 rounded-2xl text-base sm:text-lg font-bold text-white bg-gradient-to-r from-brand-500 via-brand-600 to-cyan-500 hover:from-brand-600 hover:via-brand-700 hover:to-cyan-600 shadow-[0_8px_32px_rgba(13,148,136,0.4)] hover:shadow-[0_12px_48px_rgba(13,148,136,0.5)] transition-all duration-300 hover:scale-105 active:scale-[0.98] mb-6 w-full sm:w-auto max-w-md mx-auto"
              >
                <Sparkles className="w-5 h-5 sm:w-6 sm:h-6 shrink-0" />
                <span className="text-center">{copy.ctaSecondary || t('demoCTA.mainButton')}</span>
                <ArrowUpRight className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" />
              </a>

              <p className="text-xs sm:text-sm text-white/40 mb-6 sm:mb-8 px-2">{t('demoCTA.meta')}</p>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3 sm:gap-4 w-full max-w-lg mx-auto sm:max-w-none">
                <a href={demoHref} className="btn-primary text-base group">
                  <Briefcase className="w-5 h-5 transition-transform duration-300 group-hover:scale-110" />
                  {t('demoCTA.atsButton')}
                  <ArrowUpRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </a>
                <a href={demoHref} className="btn-secondary text-base group">
                  <Building2 className="w-5 h-5 transition-transform duration-300 group-hover:scale-110" />
                  {t('demoCTA.hrmsButton')}
                  <ArrowUpRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </a>
              </div>

              <div className="mt-6 text-center">
                <p className="text-sm text-white/50 mb-2">{t('demoCTA.haveAccount')}</p>
                <a href="/login" className="text-sm font-medium text-brand-300 hover:text-brand-200 transition-colors">
                  {t('demoCTA.signIn')}
                </a>
              </div>

              <div className="mt-6 flex flex-wrap justify-center gap-4 text-xs text-white/55">
                {perks.map((perk) => (
                  <span key={perk} className="flex items-center gap-1.5">
                    <CircleCheckBig className="w-3.5 h-3.5 text-accent-emerald" />
                    {perk}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
