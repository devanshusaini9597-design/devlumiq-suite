'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { DatabaseZap, Layers, Globe, Workflow } from 'lucide-react';
import { fadeUp, useCounter } from '@/lib/landing-animations';
import { useLandingLocale } from '@/components/providers/LandingLocaleProvider';
import { useLandingCms } from '@/components/providers/LandingCmsProvider';

const STAT_VALUES = [80, 15, 2, 150];
const STAT_ICONS = [DatabaseZap, Layers, Globe, Workflow];

function StatCounter({ stat, index }: { stat: { value: number; suffix: string; label: string; icon: React.ElementType }; index: number }) {
  const { count, ref } = useCounter(stat.value);
  const Icon = stat.icon;
  return (
    <motion.div
      variants={fadeUp}
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, margin: '-50px' }}
      custom={index}
      className="glass-card bento-glow rounded-2xl p-4 sm:p-5 md:p-6 text-center group cursor-default"
    >
      <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl glass mb-4 transition-all duration-500 group-hover:shadow-[0_0_20px_-4px_rgba(13,148,136,0.4)] group-hover:bg-brand-500/10">
        <Icon className="w-6 h-6 text-brand-400 transition-transform duration-500 group-hover:scale-110" />
      </div>
      <div className="text-3xl sm:text-4xl md:text-5xl font-extrabold text-white mb-2">
        <span ref={ref} className="transition-all duration-300 group-hover:text-brand-200">{count}</span>
        <span className="gradient-text">{stat.suffix}</span>
      </div>
      <p className="text-[11px] sm:text-sm text-white/60 group-hover:text-white/80 transition-colors duration-300 leading-tight">{stat.label}</p>
    </motion.div>
  );
}

export default function Stats() {
  const { t } = useLandingLocale();
  const { stats: cmsStats } = useLandingCms();
  const stats = (cmsStats.length ? cmsStats : STAT_VALUES.map((value, i) => ({
    value,
    suffix: t(`stats.${i}.suffix`),
    label: t(`stats.${i}.label`),
  }))).map((row, i) => ({
    ...row,
    icon: STAT_ICONS[i % STAT_ICONS.length],
  }));

  return (
    <section className="py-16 sm:py-20 lg:py-24 relative mesh-gradient overflow-x-clip">
      <div className="section-divider" />
      <motion.div
        animate={{ rotate: 360 }}
        transition={{ duration: 120, repeat: Infinity, ease: 'linear' }}
        className="absolute top-10 right-[15%] w-[300px] h-[300px] opacity-[0.04] pointer-events-none"
      >
        <svg viewBox="0 0 300 300" fill="none">
          <circle cx="150" cy="150" r="120" stroke="#22d3ee" strokeWidth="0.5" />
          <circle cx="150" cy="150" r="80" stroke="#14b8a6" strokeWidth="0.5" />
        </svg>
      </motion.div>
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-20">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6 md:gap-8">
          {stats.map((stat, i) => (
            <StatCounter key={stat.label} stat={stat} index={i} />
          ))}
        </div>
      </div>
      <div className="section-divider" />
    </section>
  );
}
