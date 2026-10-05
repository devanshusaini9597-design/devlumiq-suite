"use client";

import { useLandingLocale } from '@/components/providers/LandingLocaleProvider';
import { motion } from "framer-motion";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import { Scale } from "lucide-react";
import { tList } from '@/lib/landing-i18n-helpers';

const fadeUp = {
  hidden: { opacity: 0, y: 40 },
  visible: (i: number = 0) => ({
    opacity: 1,
    y: 0,
    transition: { duration: 0.6, delay: i * 0.1, ease: [0.25, 0.46, 0.45, 0.94] },
  }),
};

export default function TermsPage() {
  const { t } = useLandingLocale();

  const permittedItems = tList(t, 'termsPage.sections.1.items', 4);
  const prohibitedItems = tList(t, 'termsPage.sections.2.items', 4);

  return (
    <main className="relative">
      <Navbar />

      <section className="relative min-h-[40vh] flex items-center justify-center overflow-hidden pt-24 pb-12">
        <div className="absolute inset-0 bg-hero-glow" />
        <div className="relative z-10 max-w-3xl mx-auto px-4 sm:px-6 text-center">
          <motion.div
            variants={fadeUp}
            initial="hidden"
            animate="visible"
            custom={0}
            className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full glass-strong mb-8"
          >
            <Scale className="w-4 h-4 text-accent-amber" />
            <span className="text-xs font-semibold tracking-wide text-white/80 uppercase">
              {t('termsPage.badge')}
            </span>
          </motion.div>
          <motion.h1
            variants={fadeUp}
            initial="hidden"
            animate="visible"
            custom={1}
            className="text-4xl sm:text-5xl font-extrabold tracking-tight leading-[1.1] mb-6"
          >
            <span className="text-white">{t('termsPage.title')}</span>
          </motion.h1>
          <motion.p
            variants={fadeUp}
            initial="hidden"
            animate="visible"
            custom={2}
            className="text-base sm:text-lg text-white/50"
          >
            {t('termsPage.updated')}
          </motion.p>
        </div>
      </section>

      <section className="py-12 relative">
        <div className="max-w-3xl mx-auto px-4 sm:px-6">
          <motion.div
            variants={fadeUp}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            className="glass-card rounded-2xl p-6 sm:p-8 space-y-8"
          >
            <div>
              <h2 className="text-lg font-bold text-white mb-3">{t('termsPage.sections.0.title')}</h2>
              <p className="text-sm text-white/50 leading-relaxed">
                {t('termsPage.sections.0.body')}
              </p>
            </div>

            <div>
              <h2 className="text-lg font-bold text-white mb-3">{t('termsPage.sections.1.title')}</h2>
              <ul className="space-y-2 text-sm text-white/50 leading-relaxed list-disc pl-5">
                {permittedItems.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>

            <div>
              <h2 className="text-lg font-bold text-white mb-3">{t('termsPage.sections.2.title')}</h2>
              <ul className="space-y-2 text-sm text-white/50 leading-relaxed list-disc pl-5">
                {prohibitedItems.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>

            <div>
              <h2 className="text-lg font-bold text-white mb-3">{t('termsPage.sections.3.title')}</h2>
              <p className="text-sm text-white/50 leading-relaxed">
                {t('termsPage.sections.3.body')}
              </p>
            </div>

            <div>
              <h2 className="text-lg font-bold text-white mb-3">{t('termsPage.sections.4.title')}</h2>
              <p className="text-sm text-white/50 leading-relaxed">
                {t('termsPage.sections.4.body')}
              </p>
            </div>

            <div>
              <h2 className="text-lg font-bold text-white mb-3">{t('termsPage.sections.5.title')}</h2>
              <p className="text-sm text-white/50 leading-relaxed">
                {t('termsPage.sections.5.body')}
              </p>
            </div>

            <div>
              <h2 className="text-lg font-bold text-white mb-3">{t('termsPage.sections.6.title')}</h2>
              <p className="text-sm text-white/50 leading-relaxed">
                {t('termsPage.sections.6.body')}
              </p>
            </div>

            <div>
              <h2 className="text-lg font-bold text-white mb-3">{t('termsPage.sections.7.title')}</h2>
              <p className="text-sm text-white/50 leading-relaxed">
                {t('termsPage.sections.7.body')}
              </p>
            </div>

            <p className="text-xs text-white/35 leading-relaxed border-t border-white/10 pt-6">
              {t('termsPage.disclaimer')}
            </p>
          </motion.div>
        </div>
      </section>

      <Footer />
    </main>
  );
}
