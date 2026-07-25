"use client";

import { useLandingLocale } from '@/components/providers/LandingLocaleProvider';
import { useMemo } from "react";
import { motion } from "framer-motion";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import {
  Check,
  Minus,
  Sparkles,
  Rocket,
  Package,
  ArrowRight,
  Shield,
  HelpCircle,
} from "lucide-react";
import { tList } from '@/lib/landing-i18n-helpers';

const fadeUp = {
  hidden: { opacity: 0, y: 40 },
  visible: (i: number = 0) => ({
    opacity: 1,
    y: 0,
    transition: { duration: 0.6, delay: i * 0.1, ease: [0.25, 0.46, 0.45, 0.94] },
  }),
};

const stagger = {
  visible: { transition: { staggerChildren: 0.08 } },
};

const scaleIn = {
  hidden: { opacity: 0, scale: 0.9 },
  visible: {
    opacity: 1,
    scale: 1,
    transition: { duration: 0.5, ease: "easeOut" },
  },
};

const COMPARISON_FLAGS = [
  { regular: true, extended: true },
  { regular: true, extended: true },
  { regular: true, extended: true },
  { regular: true, extended: true },
  { regular: true, extended: true },
  { regular: true, extended: true },
  { regular: true, extended: true },
  { regular: true, extended: true },
  { regular: true, extended: true },
  { regular: true, extended: true },
  { regular: true, extended: true },
  { regular: false, extended: true },
  { regular: false, extended: true },
  { regular: false, extended: true },
  { regular: false, extended: true },
];

export default function PricingPage() {
  const { t } = useLandingLocale();

  const regularItems = tList(t, 'licensing.regular.items', 5);
  const extendedItems = tList(t, 'licensing.extended.items', 5);
  const comparisonRows = useMemo(
    () => tList(t, 'licensing.rows', 15).map((feature, i) => ({
      feature,
      regular: COMPARISON_FLAGS[i].regular,
      extended: COMPARISON_FLAGS[i].extended,
    })),
    [t],
  );
  const faqs = useMemo(
    () => Array.from({ length: 6 }, (_, i) => ({
      q: t(`pricingPage.faq.items.${i}.q`),
      a: t(`pricingPage.faq.items.${i}.a`),
    })),
    [t],
  );

  return (
    <main className="relative">
      <Navbar />

      {/* Hero */}
      <section className="relative min-h-[50vh] flex items-center justify-center overflow-hidden pt-24 pb-12">
        <div className="absolute inset-0 bg-hero-glow" />
        <div className="absolute top-1/4 left-1/4 w-[500px] h-[500px] rounded-full bg-brand-600/10 blur-[120px]" />

        <div className="relative z-10 max-w-4xl mx-auto px-4 sm:px-6 text-center">
          <motion.div
            variants={fadeUp}
            initial="hidden"
            animate="visible"
            custom={0}
            className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full glass-strong mb-8"
          >
            <Sparkles className="w-4 h-4 text-accent-cyan" />
            <span className="text-xs font-semibold tracking-wide text-white/80 uppercase">
              {t('pricingPage.badge')}
            </span>
          </motion.div>

          <motion.h1
            variants={fadeUp}
            initial="hidden"
            animate="visible"
            custom={1}
            className="text-4xl sm:text-5xl md:text-6xl font-extrabold tracking-tight leading-[1.1] mb-6"
          >
            <span className="text-white">{t('pricingPage.title')}</span>
            <br />
            <span className="gradient-text">{t('pricingPage.titleHighlight')}</span>
          </motion.h1>

          <motion.p
            variants={fadeUp}
            initial="hidden"
            animate="visible"
            custom={2}
            className="max-w-2xl mx-auto text-base sm:text-lg md:text-xl text-white/50 leading-relaxed"
          >
            {t('pricingPage.sub')}
          </motion.p>
        </div>
      </section>

      {/* Pricing Cards */}
      <section className="py-16 relative">
        <div className="section-divider" />
        <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-12">
          <motion.div
            variants={stagger}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            className="grid md:grid-cols-2 gap-6 max-w-3xl mx-auto"
          >
            {/* Regular */}
            <motion.div variants={scaleIn} className="rounded-[20px]">
              <div className="glass-card rounded-[20px] p-8 h-full flex flex-col">
                <div className="w-12 h-12 rounded-xl bg-brand-500/15 flex items-center justify-center mb-5">
                  <Package className="w-6 h-6 text-brand-300" />
                </div>
                <h3 className="text-xl font-bold text-white mb-2">
                  {t('licensing.regular.title')}
                </h3>
                <p className="text-sm text-white/60 leading-relaxed mb-6">
                  {t('licensing.regular.desc')}
                </p>
                <div className="mb-6">
                  <span className="text-2xl font-extrabold text-white">
                    {t('pricingPage.contactPrice')}
                  </span>
                </div>
                <ul className="space-y-3 mb-8 flex-1">
                  {regularItems.map((item) => (
                    <li
                      key={item}
                      className="flex items-center gap-2.5 text-sm text-white/55"
                    >
                      <Check className="w-4 h-4 text-accent-emerald flex-shrink-0" />
                      {item}
                    </li>
                  ))}
                </ul>
                <a
                  href="/contact"
                  className="btn-secondary w-full justify-center"
                >
                  {t('pricingPage.regular.cta')}
                  <ArrowRight className="w-4 h-4" />
                </a>
              </div>
            </motion.div>

            {/* Extended */}
            <motion.div variants={scaleIn} className="rounded-[20px] p-[1px] popular-glow">
              <div className="rounded-[20px] p-8 h-full relative bg-surface-50 border border-brand-500/30 flex flex-col">
                <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-4 py-1 rounded-full bg-gradient-to-r from-brand-500 to-accent-cyan text-xs font-bold text-white whitespace-nowrap">
                  {t('licensing.extended.badge')}
                </div>
                <div className="w-12 h-12 rounded-xl bg-accent-cyan/15 flex items-center justify-center mb-5">
                  <Rocket className="w-6 h-6 text-accent-cyan" />
                </div>
                <h3 className="text-xl font-bold text-white mb-2">
                  {t('licensing.extended.title')}
                </h3>
                <p className="text-sm text-white/50 leading-relaxed mb-6">
                  {t('licensing.extended.desc')}
                </p>
                <div className="mb-6">
                  <span className="text-2xl font-extrabold text-white">
                    {t('pricingPage.contactPrice')}
                  </span>
                </div>
                <ul className="space-y-3 mb-8 flex-1">
                  {extendedItems.map((item) => (
                    <li
                      key={item}
                      className="flex items-center gap-2.5 text-sm text-white/65"
                    >
                      <Check className="w-4 h-4 text-accent-emerald flex-shrink-0" />
                      {item}
                    </li>
                  ))}
                </ul>
                <a
                  href="/contact"
                  className="btn-primary w-full justify-center"
                >
                  {t('pricingPage.extended.cta')}
                  <ArrowRight className="w-4 h-4" />
                </a>
              </div>
            </motion.div>
          </motion.div>
        </div>
      </section>

      {/* Comparison Table */}
      <section className="py-16 relative">
        <div className="max-w-5xl mx-auto px-4 sm:px-6">
          <motion.div
            variants={fadeUp}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
          >
            <h2 className="text-xl sm:text-2xl font-bold text-white text-center mb-8">
              {t('licensing.comparisonTitle')}
            </h2>
            <div className="glass-card rounded-2xl overflow-hidden overflow-x-auto">
              <table className="license-table">
                <thead>
                  <tr className="border-b border-white/10">
                    <th className="!text-white/50 !font-semibold !text-xs">
                      {t('licensing.table.included')}
                    </th>
                    <th className="!text-brand-300 !text-xs">{t('licensing.table.regular')}</th>
                    <th className="!text-accent-cyan !text-xs">{t('licensing.table.extended')}</th>
                  </tr>
                </thead>
                <tbody>
                  {comparisonRows.map((row) => (
                    <tr key={row.feature}>
                      <td className="text-white/60">{row.feature}</td>
                      <td>
                        {row.regular ? (
                          <Check className="w-4 h-4 text-accent-emerald mx-auto" />
                        ) : (
                          <Minus className="w-4 h-4 text-white/20 mx-auto" />
                        )}
                      </td>
                      <td>
                        {row.extended ? (
                          <Check className="w-4 h-4 text-accent-emerald mx-auto" />
                        ) : (
                          <Minus className="w-4 h-4 text-white/20 mx-auto" />
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </motion.div>
        </div>
      </section>

      {/* FAQ / Trust */}
      <section className="py-16 relative">
        <div className="section-divider" />
        <div className="max-w-4xl mx-auto px-4 sm:px-6 pt-12">
          <motion.div
            variants={fadeUp}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            className="text-center mb-12"
          >
            <h2 className="text-2xl sm:text-3xl font-extrabold text-white mb-4">
              {t('pricingPage.faq.title')}
            </h2>
            <p className="text-base text-white/60 max-w-xl mx-auto">
              {t('pricingPage.faq.sub')}
            </p>
          </motion.div>

          <motion.div
            variants={stagger}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            className="grid sm:grid-cols-2 gap-5"
          >
            {faqs.map((faq, i) => (
              <motion.div
                key={faq.q}
                variants={fadeUp}
                custom={i}
                className="glass-card rounded-2xl p-6 text-left"
              >
                <div className="flex items-start gap-3 mb-2">
                  <HelpCircle className="w-4 h-4 text-brand-400 flex-shrink-0 mt-0.5" />
                  <h3 className="text-sm font-bold text-white/80">{faq.q}</h3>
                </div>
                <p className="text-xs text-white/60 leading-relaxed pl-7">
                  {faq.a}
                </p>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* Security note */}
      <section className="py-16 relative">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 text-center">
          <motion.div
            variants={fadeUp}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
          >
            <div className="inline-flex items-center gap-3 glass rounded-full px-4 sm:px-6 py-3">
              <Shield className="w-5 h-5 text-accent-emerald flex-shrink-0" />
              <span className="text-xs sm:text-sm text-white/60">
                {t('pricingPage.marketplaceNote')}
              </span>
            </div>
          </motion.div>
        </div>
      </section>

      <Footer />
    </main>
  );
}
