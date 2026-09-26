'use client';

import { motion } from 'framer-motion';
import { Briefcase, Users, Link2 } from 'lucide-react';
import { fadeUp, stagger } from '@/lib/landing-animations';
import { useLandingCms } from '@/components/providers/LandingCmsProvider';

const icons = [Briefcase, Users, Link2];

export default function CmsServices() {
  const { services, locale } = useLandingCms();
  if (!services.length) return null;

  return (
    <section className="py-16 sm:py-24 relative overflow-x-clip" id="services">
      <div className="section-divider" />
      <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-12 sm:pt-16">
        <motion.div
          variants={fadeUp}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
          className="text-center mb-12"
        >
          <h2 className="text-3xl sm:text-4xl font-extrabold text-white mb-3">
            {locale === 'mk' ? 'Што нудиме' : 'What you get'}
          </h2>
          <p className="text-white/55 max-w-xl mx-auto text-sm sm:text-base">
            {locale === 'mk'
              ? 'Регрутација, HR и еден компаниски workspace.'
              : 'Recruitment, HR, and one company workspace.'}
          </p>
        </motion.div>
        <motion.div
          variants={stagger}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
          className="grid sm:grid-cols-3 gap-4"
        >
          {services.map((s, i) => {
            const Icon = icons[i % icons.length];
            return (
              <motion.div key={`${s.title}-${i}`} variants={fadeUp} custom={i} className="glass-card rounded-2xl p-6">
                <div className="w-10 h-10 rounded-xl bg-brand-500/20 flex items-center justify-center mb-4">
                  <Icon className="w-5 h-5 text-brand-300" />
                </div>
                <h3 className="text-lg font-bold text-white mb-2">{s.title}</h3>
                <p className="text-sm text-white/55 leading-relaxed">{s.description}</p>
              </motion.div>
            );
          })}
        </motion.div>
      </div>
    </section>
  );
}
