'use client';

import { motion } from 'framer-motion';
import { DatabaseZap } from 'lucide-react';
import { fadeUp, stagger } from '@/lib/landing-animations';
import { useLandingLocale } from '@/components/providers/LandingLocaleProvider';

const stackColors = [
  'text-white',
  'text-accent-cyan',
  'text-blue-400',
  'text-accent-teal',
  'text-blue-300',
  'text-accent-cyan',
  'text-accent-pink',
  'text-accent-amber',
];

export default function TechStack() {
  const { t } = useLandingLocale();
  const stack = stackColors.map((color, i) => ({
    name: t(`techStack.items.${i}.name`),
    desc: t(`techStack.items.${i}.desc`),
    color,
  }));

  return (
    <section id="tech" className="py-16 sm:py-24 lg:py-28 relative overflow-x-clip">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <motion.div
          variants={fadeUp}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
          className="text-center mb-16"
        >
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full glass-strong mb-5">
            <DatabaseZap className="w-3.5 h-3.5 text-accent-teal" />
            <span className="text-[11px] font-semibold tracking-widest text-white/60 uppercase">
              {t('techStack.badge')}
            </span>
          </div>
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-extrabold text-white mb-5">
            {t('techStack.title')}{' '}
            <span className="gradient-text-cool">{t('techStack.titleHighlight')}</span>
          </h2>
          <p className="max-w-xl mx-auto text-base sm:text-lg text-white/60 px-2">
            {t('techStack.sub')}
          </p>
        </motion.div>

        <motion.div
          variants={stagger}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: '-50px' }}
          className="grid grid-cols-2 md:grid-cols-4 gap-4"
        >
          {stack.map((tech, i) => (
            <motion.div
              key={tech.name}
              variants={fadeUp}
              custom={i}
              className="glass-card bento-glow rounded-2xl p-5 text-center group"
            >
              <h3 className={`text-lg font-bold ${tech.color} mb-1 group-hover:brightness-125 transition-all duration-300`}>{tech.name}</h3>
              <p className="text-xs text-white/35 group-hover:text-white/70 transition-colors duration-300">
                {tech.desc}
              </p>
            </motion.div>
          ))}
        </motion.div>
      </div>
    </section>
  );
}
