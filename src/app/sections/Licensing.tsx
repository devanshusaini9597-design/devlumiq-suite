'use client';

import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Package, Rocket, Shield, Check, ArrowRight, Building2, Users } from 'lucide-react';
import { fadeUp, stagger, scaleIn } from '@/lib/landing-animations';
import { useLandingLocale } from '@/components/providers/LandingLocaleProvider';
import { SAAS_PLAN_ORDER, SAAS_PLANS, formatMkd, type SaasPlan, type SaasPlanId } from '@/lib/saas-plans';

function registerHref(plan: SaasPlanId) {
  return plan === 'FREE' ? '/register' : `/register?plan=${plan}`;
}

const ICONS = {
  FREE: Users,
  STARTER: Package,
  PRO: Rocket,
  ENTERPRISE: Building2,
} as const;

export default function Licensing() {
  const { t } = useLandingLocale();
  const [plans, setPlans] = useState(SAAS_PLANS);

  useEffect(() => {
    let cancelled = false;
    fetch('/api/platform/plans', { cache: 'no-store' })
      .then((r) => r.json())
      .then((data) => {
        if (cancelled || !Array.isArray(data.plans)) return;
        const next = { ...SAAS_PLANS } as Record<SaasPlanId, SaasPlan>;
        for (const row of data.plans) {
          const id = row.plan as SaasPlanId;
          if (!next[id]) continue;
          next[id] = {
            ...next[id],
            name: row.name || next[id].name,
            description: row.description || next[id].description,
            monthlyPrice: typeof row.monthlyPrice === 'number' ? row.monthlyPrice : next[id].monthlyPrice,
            popular: !!row.popular,
            features: row.features || next[id].features,
          };
        }
        setPlans(next);
      })
      .catch(() => {});
    return () => { cancelled = true; };
  }, []);

  return (
    <section id="pricing" className="py-16 sm:py-24 lg:py-28 relative overflow-x-clip">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <motion.div variants={fadeUp} initial="hidden" whileInView="visible" viewport={{ once: true }} className="text-center mb-16">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full glass-strong mb-5">
            <Package className="w-3.5 h-3.5 text-accent-emerald" />
            <span className="text-[11px] font-semibold tracking-widest text-white/60 uppercase">{t('saasPricing.badge')}</span>
          </div>
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-extrabold text-white mb-5">
            {t('saasPricing.title')}{' '}
            <span className="gradient-text">{t('saasPricing.titleHighlight')}</span>
          </h2>
          <p className="max-w-2xl mx-auto text-base sm:text-lg text-white/60 px-2">{t('saasPricing.sub')}</p>
        </motion.div>

        <motion.div variants={stagger} initial="hidden" whileInView="visible" viewport={{ once: true }} className="grid sm:grid-cols-2 xl:grid-cols-4 gap-5 mb-12">
          {SAAS_PLAN_ORDER.map((id) => {
            const plan = plans[id];
            const Icon = ICONS[id];
            const popular = !!plan.popular;
            const items = [
              ...plan.features.platform.slice(0, 1),
              ...plan.features.ats.slice(0, 2),
              ...plan.features.hrms.slice(0, 1),
            ];

            return (
              <motion.div key={id} variants={scaleIn} className={popular ? 'rounded-[20px] p-[1px] popular-glow' : 'rounded-[20px]'}>
                <div className={popular ? 'rounded-[20px] p-6 h-full relative bg-surface-50 border border-brand-500/30 flex flex-col' : 'glass-card rounded-[20px] p-6 h-full flex flex-col'}>
                  {popular && (
                    <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full bg-gradient-to-r from-brand-500 to-accent-cyan text-[10px] font-bold text-white whitespace-nowrap">
                      {t('saasPricing.popular')}
                    </div>
                  )}
                  <div className="w-10 h-10 rounded-xl bg-brand-500/15 flex items-center justify-center mb-4">
                    <Icon className="w-5 h-5 text-brand-300" />
                  </div>
                  <h3 className="text-lg font-bold text-white mb-1">{plan.name}</h3>
                  <div className="mb-4">
                    <span className="text-xl font-extrabold text-white">
                      {plan.monthlyPrice === 0 ? t('saasPricing.free') : formatMkd(plan.monthlyPrice)}
                    </span>
                    {plan.monthlyPrice > 0 && <span className="text-xs text-white/45 ml-1">{t('saasPricing.perMonth')}</span>}
                  </div>
                  <ul className="space-y-2 mb-6 flex-1">
                    {items.map((item) => (
                      <li key={item} className="flex items-start gap-2 text-sm text-white/55">
                        <Check className="w-4 h-4 text-accent-emerald flex-shrink-0 mt-0.5" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                  <a href={registerHref(id)} className={popular ? 'btn-primary w-full justify-center text-sm' : 'btn-secondary w-full justify-center text-sm'}>
                    {id === 'FREE' ? t('saasPricing.ctaFree') : t('saasPricing.ctaPaid')}
                    <ArrowRight className="w-3.5 h-3.5" />
                  </a>
                </div>
              </motion.div>
            );
          })}
        </motion.div>

        <motion.div variants={fadeUp} initial="hidden" whileInView="visible" viewport={{ once: true }} className="text-center">
          <a href="/pricing" className="inline-flex items-center gap-2 text-sm font-semibold text-brand-300 hover:text-brand-200 transition-colors">
            {t('saasPricing.seeAll')}
            <ArrowRight className="w-4 h-4" />
          </a>
          <div className="mt-8 inline-flex items-center gap-3 glass rounded-full px-6 py-3">
            <Shield className="w-5 h-5 text-accent-emerald flex-shrink-0" />
            <span className="text-xs sm:text-sm text-white/60">{t('saasPricing.note')}</span>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
