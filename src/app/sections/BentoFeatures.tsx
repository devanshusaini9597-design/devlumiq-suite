'use client';

import { motion } from 'framer-motion';
import { Zap, Building2, Shield, Brain, MonitorSmartphone, Workflow } from 'lucide-react';
import { fadeUp, stagger, scaleIn } from '@/lib/landing-animations';
import { useLandingLocale } from '@/components/providers/LandingLocaleProvider';
import { tList } from '@/lib/landing-i18n-helpers';

export default function BentoFeatures() {
  const { t } = useLandingLocale();
  const companies = tList(t, 'bentoFeatures.multiTenant.companies', 3);
  const securityItems = tList(t, 'bentoFeatures.security.items', 7);
  const aiTags = tList(t, 'bentoFeatures.aiReady.tags', 3);

  return (
    <section id="features" className="py-16 sm:py-24 lg:py-28 relative overflow-x-clip">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <motion.div
          variants={fadeUp}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
          className="text-center mb-16"
        >
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full glass-strong mb-5">
            <Zap className="w-3.5 h-3.5 text-accent-amber" />
            <span className="text-[11px] font-semibold tracking-widest text-white/60 uppercase">
              {t('bentoFeatures.badge')}
            </span>
          </div>
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-extrabold text-white mb-5">
            {t('bentoFeatures.title')}{' '}
            <span className="gradient-text-warm">{t('bentoFeatures.titleHighlight')}</span>
          </h2>
          <p className="max-w-2xl mx-auto text-base sm:text-lg text-white/60 px-2">
            {t('bentoFeatures.sub')}
          </p>
        </motion.div>

        <motion.div
          variants={stagger}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: '-100px' }}
          className="grid grid-cols-1 md:grid-cols-6 gap-4"
        >
          <motion.div variants={scaleIn} className="md:col-span-4 glass-card bento-glow rounded-2xl p-4 sm:p-8">
            <div className="flex items-start gap-4 mb-6">
              <div className="w-12 h-12 rounded-xl bg-brand-500/20 flex items-center justify-center flex-shrink-0">
                <Building2 className="w-6 h-6 text-brand-300" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-white mb-1">{t('bentoFeatures.multiTenant.title')}</h3>
                <p className="text-sm text-white/60">
                  {t('bentoFeatures.multiTenant.desc')}
                </p>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {companies.map((co, i) => (
                <div key={co} className="glass rounded-xl p-4 text-center group/mini transition-all duration-300 hover:bg-white/[0.05] hover:border-white/10">
                  <div className={`w-8 h-8 rounded-lg mx-auto mb-2 bg-gradient-to-br ${
                    i === 0 ? 'from-brand-400 to-brand-600' :
                    i === 1 ? 'from-accent-cyan to-accent-teal' :
                    'from-accent-pink to-accent-rose'
                  } flex items-center justify-center transition-transform duration-300 group-hover/mini:scale-110`}>
                    <Building2 className="w-4 h-4 text-white" />
                  </div>
                  <p className="text-xs font-semibold text-white/70 group-hover/mini:text-white/90 transition-colors">{co}</p>
                  <p className="text-[10px] text-white/55 mt-1">{t('bentoFeatures.multiTenant.isolated')}</p>
                </div>
              ))}
            </div>
          </motion.div>

          <motion.div variants={scaleIn} className="md:col-span-2 glass-card bento-glow rounded-2xl p-6 group">
            <div className="w-11 h-11 rounded-xl bg-accent-emerald/15 flex items-center justify-center mb-4 transition-all duration-500 group-hover:shadow-[0_0_20px_-4px_rgba(16,185,129,0.3)] group-hover:bg-accent-emerald/20">
              <Shield className="w-5 h-5 text-accent-emerald transition-transform duration-500 group-hover:scale-110" />
            </div>
            <h3 className="text-base font-bold text-white mb-2">{t('bentoFeatures.security.title')}</h3>
            <ul className="space-y-2.5 mt-4">
              {securityItems.map((item) => (
                <li key={item} className="flex items-center gap-2 text-xs text-white/60">
                  <span className="w-1.5 h-1.5 rounded-full bg-accent-emerald flex-shrink-0" />
                  {item}
                </li>
              ))}
            </ul>
          </motion.div>

          <motion.div variants={scaleIn} className="md:col-span-2 glass-card bento-glow rounded-2xl p-6 group">
            <div className="w-11 h-11 rounded-xl bg-accent-cyan/15 flex items-center justify-center mb-4 transition-all duration-500 group-hover:shadow-[0_0_20px_-4px_rgba(34,211,238,0.3)] group-hover:bg-accent-cyan/20">
              <Brain className="w-5 h-5 text-accent-cyan transition-transform duration-500 group-hover:scale-110" />
            </div>
            <h3 className="text-base font-bold text-white mb-2">{t('bentoFeatures.aiReady.title')}</h3>
            <p className="text-xs text-white/60 mb-3">
              {t('bentoFeatures.aiReady.desc')}
            </p>
            <div className="flex gap-2">
              {aiTags.map((tag) => (
                <span key={tag} className="px-2 py-1 rounded-md glass text-[10px] text-white/50">{tag}</span>
              ))}
            </div>
          </motion.div>

          <motion.div variants={scaleIn} className="md:col-span-2 glass-card bento-glow rounded-2xl p-6 group">
            <div className="w-11 h-11 rounded-xl bg-accent-amber/15 flex items-center justify-center mb-4 transition-all duration-500 group-hover:shadow-[0_0_20px_-4px_rgba(245,158,11,0.3)] group-hover:bg-accent-amber/20">
              <MonitorSmartphone className="w-5 h-5 text-accent-amber transition-transform duration-500 group-hover:scale-110" />
            </div>
            <h3 className="text-base font-bold text-white mb-2">{t('bentoFeatures.responsive.title')}</h3>
            <p className="text-xs text-white/60 mb-3">
              {t('bentoFeatures.responsive.desc')}
            </p>
            <div className="flex items-end gap-2 mt-2">
              <div className="w-16 h-10 rounded-md glass" />
              <div className="w-8 h-12 rounded-md glass" />
              <div className="w-6 h-8 rounded-md glass" />
            </div>
          </motion.div>

          <motion.div variants={scaleIn} className="md:col-span-2 glass-card bento-glow rounded-2xl p-6 group">
            <div className="w-11 h-11 rounded-xl bg-brand-400/15 flex items-center justify-center mb-4 transition-all duration-500 group-hover:shadow-[0_0_20px_-4px_rgba(13,148,136,0.3)] group-hover:bg-brand-400/20">
              <Workflow className="w-5 h-5 text-brand-300 transition-transform duration-500 group-hover:scale-110" />
            </div>
            <h3 className="text-base font-bold text-white mb-2">{t('bentoFeatures.apiFirst.title')}</h3>
            <p className="text-xs text-white/60 mb-3">
              {t('bentoFeatures.apiFirst.desc')}
            </p>
            <div className="font-mono text-[10px] text-white/25 glass rounded-lg p-2.5">
              <span className="text-accent-emerald">GET</span> /api/candidates<br />
              <span className="text-accent-cyan">POST</span> /api/jobs<br />
              <span className="text-accent-amber">PATCH</span> /api/applications/:id
            </div>
          </motion.div>
        </motion.div>
      </div>
    </section>
  );
}
