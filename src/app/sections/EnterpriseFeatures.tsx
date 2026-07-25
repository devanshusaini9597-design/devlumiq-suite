'use client';

import { motion } from 'framer-motion';
import { 
  Shield, Lock, Globe, Key, 
  CheckCircle, ArrowRight, Building2,
  Puzzle, CreditCard, FileText
} from 'lucide-react';
import { fadeUp, stagger } from '@/lib/landing-animations';
import { useLandingLocale } from '@/components/providers/LandingLocaleProvider';
import { tList } from '@/lib/landing-i18n-helpers';

const FEATURE_ICONS = [Lock, CreditCard, FileText, Key, Globe, Puzzle];
const FEATURE_COLORS = [
  'from-purple-500 to-indigo-600',
  'from-green-500 to-emerald-600',
  'from-blue-500 to-cyan-600',
  'from-amber-500 to-orange-600',
  'from-teal-500 to-cyan-600',
  'from-pink-500 to-rose-600',
];
const BADGE_ICONS = [Shield, Lock, FileText, Key];

export default function EnterpriseFeatures() {
  const { t } = useLandingLocale();

  const features = FEATURE_ICONS.map((icon, i) => ({
    icon,
    title: t(`enterpriseFeatures.items.${i}.title`),
    description: t(`enterpriseFeatures.items.${i}.description`),
    color: FEATURE_COLORS[i],
    highlights: tList(t, `enterpriseFeatures.items.${i}.highlights`, 3),
  }));

  const badges = BADGE_ICONS.map((icon, i) => ({
    label: t(`enterpriseFeatures.badges.${i}`),
    icon,
  }));

  return (
    <section className="py-16 sm:py-24 lg:py-28 relative overflow-x-clip">
      <div className="section-divider" />
      
      {/* Background effects */}
      <div className="absolute inset-0 -z-10">
        <div className="absolute top-1/4 left-0 w-[500px] h-[500px] bg-brand-500/5 rounded-full blur-[150px]" />
        <div className="absolute bottom-1/4 right-0 w-[400px] h-[400px] bg-purple-500/5 rounded-full blur-[150px]" />
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-12 sm:pt-20">
        {/* Header */}
        <motion.div
          variants={stagger}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
          className="text-center mb-16"
        >
          <motion.div
            variants={fadeUp}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-purple-500/10 border border-purple-500/20 mb-6"
          >
            <Building2 className="w-4 h-4 text-purple-400" />
            <span className="text-sm font-medium text-purple-300">{t('enterpriseFeatures.badge')}</span>
          </motion.div>

          <motion.h2
            variants={fadeUp}
            className="text-3xl sm:text-4xl md:text-5xl font-extrabold text-white mb-5"
          >
            {t('enterpriseFeatures.title')}{' '}
            <span className="bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent">
              {t('enterpriseFeatures.titleHighlight')}
            </span>
          </motion.h2>

          <motion.p
            variants={fadeUp}
            className="max-w-2xl mx-auto text-base sm:text-lg text-white/60"
          >
            {t('enterpriseFeatures.sub')}
          </motion.p>
        </motion.div>

        {/* Compliance Badges */}
        <motion.div
          variants={stagger}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
          className="flex flex-wrap items-center justify-center gap-4 mb-16"
        >
          {badges.map((badge, index) => (
            <motion.div
              key={badge.label}
              variants={fadeUp}
              custom={index}
              className="flex items-center gap-2 px-4 py-2 rounded-lg bg-white/5 border border-white/10"
            >
              <badge.icon className="w-4 h-4 text-green-400" />
              <span className="text-sm font-medium text-white/70">{badge.label}</span>
            </motion.div>
          ))}
        </motion.div>

        {/* Features Grid */}
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {features.map((feature, index) => {
            const Icon = feature.icon;
            return (
              <motion.div
                key={feature.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.1 }}
                className="group relative p-6 rounded-2xl bg-white/[0.02] border border-white/10 hover:border-white/20 hover:bg-white/[0.04] transition-all duration-300"
              >
                {/* Icon */}
                <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${feature.color} flex items-center justify-center mb-4 shadow-lg group-hover:scale-110 transition-transform duration-300`}>
                  <Icon className="w-6 h-6 text-white" />
                </div>

                {/* Content */}
                <h3 className="text-lg font-bold text-white mb-2">{feature.title}</h3>
                <p className="text-sm text-white/50 mb-4 leading-relaxed">{feature.description}</p>

                {/* Highlights */}
                <div className="flex flex-wrap gap-2">
                  {feature.highlights.map((highlight) => (
                    <span
                      key={highlight}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-white/5 text-[11px] font-medium text-white/60"
                    >
                      <CheckCircle className="w-3 h-3 text-green-400" />
                      {highlight}
                    </span>
                  ))}
                </div>
              </motion.div>
            );
          })}
        </div>

        {/* Bottom CTA */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="mt-16 text-center"
        >
          <a
            href="/portal/integrations"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-semibold text-white bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 transition-all duration-300 hover:scale-105"
          >
            <Puzzle className="w-4 h-4" />
            {t('enterpriseFeatures.cta')}
            <ArrowRight className="w-4 h-4" />
          </a>
        </motion.div>
      </div>
    </section>
  );
}
