'use client';

import { motion } from 'framer-motion';
import { FileText, DatabaseZap, Globe, UserCheck, Zap } from 'lucide-react';
import { fadeUp, stagger } from '@/lib/landing-animations';
import { useLandingLocale } from '@/components/providers/LandingLocaleProvider';

const itemIcons = [FileText, DatabaseZap, FileText, Globe, UserCheck, Zap];

export default function WhatsIncluded() {
  const { t } = useLandingLocale();
  const items = itemIcons.map((icon, i) => ({
    icon,
    title: t(`whatsIncluded.items.${i}.title`),
    desc: t(`whatsIncluded.items.${i}.desc`),
  }));

  return (
    <section className="py-16 sm:py-24 lg:py-28 relative overflow-x-clip">
      <div className="section-divider" />
      <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-12 sm:pt-20">
        <motion.div
          variants={fadeUp}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
          className="text-center mb-14"
        >
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-extrabold text-white mb-5">
            {t('whatsIncluded.title')}{' '}
            <span className="gradient-text">{t('whatsIncluded.titleHighlight')}</span>
          </h2>
          <p className="max-w-xl mx-auto text-base sm:text-lg text-white/60 px-2">
            {t('whatsIncluded.sub')}
          </p>
        </motion.div>

        <motion.div
          variants={stagger}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: '-50px' }}
          className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4"
        >
          {items.map((item, i) => {
            const Icon = item.icon;
            return (
              <motion.div
                key={item.title}
                variants={fadeUp}
                custom={i}
                className="glass-card bento-glow rounded-2xl p-6 flex items-start gap-4 group"
              >
                <div className="w-10 h-10 rounded-xl bg-brand-500/15 flex items-center justify-center flex-shrink-0 transition-all duration-500 group-hover:shadow-[0_0_20px_-4px_rgba(13,148,136,0.3)] group-hover:scale-110">
                  <Icon className="w-5 h-5 text-brand-300 transition-transform duration-500 group-hover:scale-110" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white mb-1 group-hover:text-brand-200 transition-colors duration-300">{item.title}</h3>
                  <p className="text-xs text-white/60 leading-relaxed group-hover:text-white/75 transition-colors duration-300">{item.desc}</p>
                </div>
              </motion.div>
            );
          })}
        </motion.div>
      </div>
    </section>
  );
}
