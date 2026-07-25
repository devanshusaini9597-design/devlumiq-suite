'use client';

import { motion } from 'framer-motion';
import { Zap, Building2, Shield } from 'lucide-react';
import { fadeUp, stagger } from '@/lib/landing-animations';
import { useLandingLocale } from '@/components/providers/LandingLocaleProvider';

const reasonIcons = [Zap, Building2, Shield];

export default function WhyDevLumiq() {
  const { t } = useLandingLocale();
  const reasons = reasonIcons.map((icon, i) => ({
    icon,
    title: t(`whyDevLumiq.reasons.${i}.title`),
    desc: t(`whyDevLumiq.reasons.${i}.desc`),
  }));

  return (
    <section className="py-16 sm:py-24 lg:py-28 relative overflow-x-clip">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <motion.div
          variants={fadeUp}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
          className="text-center mb-14"
        >
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-extrabold text-white mb-5">
            {t('whyDevLumiq.title')}{' '}
            <span className="gradient-text">{t('whyDevLumiq.titleHighlight')}</span>
          </h2>
          <p className="max-w-xl mx-auto text-base sm:text-lg text-white/60 px-2">
            {t('whyDevLumiq.sub')}
          </p>
        </motion.div>

        <motion.div
          variants={stagger}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: '-50px' }}
          className="grid md:grid-cols-3 gap-6"
        >
          {reasons.map((reason, i) => {
            const Icon = reason.icon;
            return (
              <motion.div
                key={reason.title}
                variants={fadeUp}
                custom={i}
                className="glass-card bento-glow rounded-2xl p-6 group"
              >
                <div className="w-11 h-11 rounded-xl bg-brand-500/15 flex items-center justify-center mb-4 transition-all duration-500 group-hover:shadow-[0_0_20px_-4px_rgba(13,148,136,0.3)] group-hover:scale-110">
                  <Icon className="w-5 h-5 text-brand-400 transition-transform duration-500 group-hover:scale-110" />
                </div>
                <h3 className="text-base font-bold text-white mb-2 group-hover:text-brand-200 transition-colors duration-300">{reason.title}</h3>
                <p className="text-sm text-white/60 leading-relaxed group-hover:text-white/75 transition-colors duration-300">{reason.desc}</p>
              </motion.div>
            );
          })}
        </motion.div>
      </div>
    </section>
  );
}
