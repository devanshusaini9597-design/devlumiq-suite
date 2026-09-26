"use client";

import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import {
  Check,
  Sparkles,
  Rocket,
  ArrowRight,
  Shield,
  HelpCircle,
  Building2,
  Users,
} from "lucide-react";
import { useLandingLocale } from '@/components/providers/LandingLocaleProvider';
import {
  SAAS_PLAN_ORDER,
  SAAS_PLANS,
  formatMkd,
  type SaasPlan,
  type SaasPlanId,
} from '@/lib/saas-plans';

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

function registerHref(plan: SaasPlanId) {
  return plan === 'FREE' ? '/register' : `/register?plan=${plan}`;
}

export default function PricingPage() {
  const { t } = useLandingLocale();
  const [plans, setPlans] = useState<Record<SaasPlanId, SaasPlan>>(SAAS_PLANS);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch('/api/platform/plans', { cache: 'no-store' });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !Array.isArray(data.plans) || cancelled) return;
        const next = { ...SAAS_PLANS } as Record<SaasPlanId, SaasPlan>;
        for (const row of data.plans) {
          const id = row.plan as SaasPlanId;
          if (!next[id]) continue;
          next[id] = {
            ...next[id],
            name: row.name || next[id].name,
            description: row.description || next[id].description,
            monthlyPrice: typeof row.monthlyPrice === 'number' ? row.monthlyPrice : next[id].monthlyPrice,
            yearlyPrice: typeof row.yearlyPrice === 'number' ? row.yearlyPrice : next[id].yearlyPrice,
            popular: !!row.popular,
            features: row.features || next[id].features,
            limits: row.limits || next[id].limits,
          };
        }
        setPlans(next);
      } catch { /* keep defaults */ }
    })();
    return () => { cancelled = true; };
  }, []);

  const faqs = useMemo(
    () => Array.from({ length: 6 }, (_, i) => ({
      q: t(`saasPricing.faq.items.${i}.q`),
      a: t(`saasPricing.faq.items.${i}.a`),
    })),
    [t],
  );

  const comparisonRows = useMemo(
    () => [
      { feature: t('saasPricing.compare.atsHrms'), free: true, starter: true, pro: true, enterprise: true },
      { feature: t('saasPricing.compare.hireSync'), free: true, starter: true, pro: true, enterprise: true },
      { feature: t('saasPricing.compare.portal'), free: true, starter: true, pro: true, enterprise: true },
      { feature: t('saasPricing.compare.ai'), free: false, starter: true, pro: true, enterprise: true },
      { feature: t('saasPricing.compare.payroll'), free: false, starter: false, pro: true, enterprise: true },
      { feature: t('saasPricing.compare.api'), free: false, starter: false, pro: true, enterprise: true },
      { feature: t('saasPricing.compare.sso'), free: false, starter: false, pro: false, enterprise: true },
      { feature: t('saasPricing.compare.whiteLabel'), free: false, starter: false, pro: false, enterprise: true },
    ],
    [t],
  );

  return (
    <main className="relative">
      <Navbar />

      <section className="relative min-h-[50vh] flex items-center justify-center overflow-hidden pt-24 pb-12">
        <div className="absolute inset-0 bg-hero-glow" />
        <div className="absolute top-1/4 left-1/4 w-[500px] h-[500px] rounded-full bg-brand-600/10 blur-[120px]" />

        <div className="relative z-10 max-w-4xl mx-auto px-4 sm:px-6 text-center">
          <motion.div variants={fadeUp} initial="hidden" animate="visible" custom={0} className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full glass-strong mb-8">
            <Sparkles className="w-4 h-4 text-accent-cyan" />
            <span className="text-xs font-semibold tracking-wide text-white/80 uppercase">{t('saasPricing.badge')}</span>
          </motion.div>

          <motion.h1 variants={fadeUp} initial="hidden" animate="visible" custom={1} className="text-4xl sm:text-5xl md:text-6xl font-extrabold tracking-tight leading-[1.1] mb-6">
            <span className="text-white">{t('saasPricing.title')}</span>
            <br />
            <span className="gradient-text">{t('saasPricing.titleHighlight')}</span>
          </motion.h1>

          <motion.p variants={fadeUp} initial="hidden" animate="visible" custom={2} className="max-w-2xl mx-auto text-base sm:text-lg md:text-xl text-white/50 leading-relaxed">
            {t('saasPricing.sub')}
          </motion.p>
        </div>
      </section>

      <section className="py-16 relative">
        <div className="section-divider" />
        <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-12">
          <motion.div variants={stagger} initial="hidden" whileInView="visible" viewport={{ once: true }} className="grid sm:grid-cols-2 xl:grid-cols-4 gap-5">
            {SAAS_PLAN_ORDER.map((id) => {
              const plan = plans[id];
              const popular = !!plan.popular;
              const highlights = [
                ...plan.features.platform.slice(0, 2),
                ...plan.features.ats.slice(0, 2),
                ...plan.features.hrms.slice(0, 2),
              ];

              return (
                <motion.div key={id} variants={scaleIn} className={popular ? 'rounded-[20px] p-[1px] popular-glow' : 'rounded-[20px]'}>
                  <div className={popular ? 'rounded-[20px] p-7 h-full relative bg-surface-50 border border-brand-500/30 flex flex-col' : 'glass-card rounded-[20px] p-7 h-full flex flex-col'}>
                    {popular && (
                      <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-4 py-1 rounded-full bg-gradient-to-r from-brand-500 to-accent-cyan text-xs font-bold text-white whitespace-nowrap">
                        {t('saasPricing.popular')}
                      </div>
                    )}
                    <div className="w-11 h-11 rounded-xl bg-brand-500/15 flex items-center justify-center mb-4">
                      {id === 'ENTERPRISE' ? <Building2 className="w-5 h-5 text-accent-cyan" /> : id === 'FREE' ? <Users className="w-5 h-5 text-brand-300" /> : <Rocket className="w-5 h-5 text-brand-300" />}
                    </div>
                    <h3 className="text-lg font-bold text-white mb-1">{plan.name}</h3>
                    <p className="text-sm text-white/55 leading-relaxed mb-5 min-h-[40px]">{plan.description}</p>
                    <div className="mb-5">
                      <span className="text-2xl font-extrabold text-white">
                        {plan.monthlyPrice === 0 ? t('saasPricing.free') : formatMkd(plan.monthlyPrice)}
                      </span>
                      {plan.monthlyPrice > 0 && <span className="text-sm text-white/45 ml-1">{t('saasPricing.perMonth')}</span>}
                    </div>
                    <ul className="space-y-2.5 mb-7 flex-1">
                      {highlights.map((item) => (
                        <li key={item} className="flex items-start gap-2 text-sm text-white/60">
                          <Check className="w-4 h-4 text-accent-emerald flex-shrink-0 mt-0.5" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                    <a href={registerHref(id)} className={popular ? 'btn-primary w-full justify-center' : 'btn-secondary w-full justify-center'}>
                      {id === 'FREE' ? t('saasPricing.ctaFree') : t('saasPricing.ctaPaid')}
                      <ArrowRight className="w-4 h-4" />
                    </a>
                  </div>
                </motion.div>
              );
            })}
          </motion.div>
          <p className="text-center text-sm text-white/45 mt-8 max-w-2xl mx-auto">{t('saasPricing.note')}</p>
        </div>
      </section>

      <section className="py-16 relative">
        <div className="max-w-5xl mx-auto px-4 sm:px-6">
          <motion.div variants={fadeUp} initial="hidden" whileInView="visible" viewport={{ once: true }}>
            <h2 className="text-xl sm:text-2xl font-bold text-white text-center mb-8">{t('saasPricing.compare.title')}</h2>
            <div className="glass-card rounded-2xl overflow-hidden overflow-x-auto">
              <table className="license-table">
                <thead>
                  <tr className="border-b border-white/10">
                    <th className="!text-white/50 !font-semibold !text-xs">{t('saasPricing.compare.feature')}</th>
                    <th className="!text-brand-300 !text-xs">Free</th>
                    <th className="!text-brand-300 !text-xs">Starter</th>
                    <th className="!text-accent-cyan !text-xs">Pro</th>
                    <th className="!text-accent-cyan !text-xs">Enterprise</th>
                  </tr>
                </thead>
                <tbody>
                  {comparisonRows.map((row) => (
                    <tr key={row.feature}>
                      <td className="text-white/60">{row.feature}</td>
                      {(['free', 'starter', 'pro', 'enterprise'] as const).map((col) => (
                        <td key={col}>
                          {row[col] ? <Check className="w-4 h-4 text-accent-emerald mx-auto" /> : <span className="text-white/20 mx-auto block text-center">—</span>}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </motion.div>
        </div>
      </section>

      <section className="py-16 relative">
        <div className="section-divider" />
        <div className="max-w-4xl mx-auto px-4 sm:px-6 pt-12">
          <motion.div variants={fadeUp} initial="hidden" whileInView="visible" viewport={{ once: true }} className="text-center mb-12">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-white mb-4">{t('saasPricing.faq.title')}</h2>
            <p className="text-base text-white/60 max-w-xl mx-auto">{t('saasPricing.faq.sub')}</p>
          </motion.div>
          <motion.div variants={stagger} initial="hidden" whileInView="visible" viewport={{ once: true }} className="grid sm:grid-cols-2 gap-5">
            {faqs.map((faq, i) => (
              <motion.div key={faq.q} variants={fadeUp} custom={i} className="glass-card rounded-2xl p-6 text-left">
                <div className="flex items-start gap-3 mb-2">
                  <HelpCircle className="w-4 h-4 text-brand-400 flex-shrink-0 mt-0.5" />
                  <h3 className="text-sm font-bold text-white/80">{faq.q}</h3>
                </div>
                <p className="text-xs text-white/60 leading-relaxed pl-7">{faq.a}</p>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      <section className="py-16 relative">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 text-center">
          <motion.div variants={fadeUp} initial="hidden" whileInView="visible" viewport={{ once: true }}>
            <div className="inline-flex items-center gap-3 glass rounded-full px-4 sm:px-6 py-3">
              <Shield className="w-5 h-5 text-accent-emerald flex-shrink-0" />
              <span className="text-xs sm:text-sm text-white/60">{t('saasPricing.trust')}</span>
            </div>
          </motion.div>
        </div>
      </section>

      <Footer />
    </main>
  );
}
