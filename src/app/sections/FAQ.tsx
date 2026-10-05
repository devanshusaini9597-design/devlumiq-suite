'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { ChevronDown } from 'lucide-react';
import { fadeUp, stagger } from '@/lib/landing-animations';
import { useLandingLocale } from '@/components/providers/LandingLocaleProvider';
import { useLandingCms } from '@/components/providers/LandingCmsProvider';
import { SHOW_SOURCE_LANDING } from '@/lib/landing-mode';

export default function FAQ() {
  const { t } = useLandingLocale();
  const { faq } = useLandingCms();
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  const faqs = SHOW_SOURCE_LANDING && faq.length
    ? faq
    : Array.from({ length: 6 }, (_, i) => ({
        q: t(`faq.items.${i}.q`),
        a: t(`faq.items.${i}.a`),
      }));

  return (
    <section className="py-16 sm:py-24 lg:py-28 relative overflow-x-clip">
      <div className="section-divider" />
      <div className="max-w-3xl mx-auto px-4 sm:px-6 pt-12 sm:pt-20">
        <motion.div
          variants={fadeUp}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
          className="text-center mb-14"
        >
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-extrabold text-white mb-5">
            {t('faq.title')}{' '}
            <span className="gradient-text">{t('faq.titleHighlight')}</span>
          </h2>
          <p className="max-w-xl mx-auto text-base sm:text-lg text-white/60 px-2">
            {t('faq.sub')}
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
