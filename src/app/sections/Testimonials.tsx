"use client";

import { motion } from "framer-motion";
import {
  Code2,
  GitBranch,
  Shield,
  Zap,
  Layers,
  Terminal,
  FileCode2,
  CheckCircle2,
} from "lucide-react";
import { useLandingLocale } from '@/components/providers/LandingLocaleProvider';
import { useLandingCms } from '@/components/providers/LandingCmsProvider';

const fadeUp = {
  hidden: { opacity: 0, y: 40 },
  visible: (i: number = 0) => ({
    opacity: 1,
    y: 0,
    transition: { duration: 0.6, delay: i * 0.1, ease: [0.25, 0.46, 0.45, 0.94] },
  }),
};

const stagger = {
  visible: { transition: { staggerChildren: 0.1 } },
};

const qualityIcons = [Code2, Layers, GitBranch, Shield, Zap, Terminal];
const qualityStyles = [
  { color: "text-accent-cyan", bg: "bg-accent-cyan/15" },
  { color: "text-brand-300", bg: "bg-brand-500/15" },
  { color: "text-accent-emerald", bg: "bg-accent-emerald/15" },
  { color: "text-accent-pink", bg: "bg-accent-pink/15" },
  { color: "text-accent-amber", bg: "bg-accent-amber/15" },
  { color: "text-accent-teal", bg: "bg-accent-teal/15" },
];

export default function TestimonialsSection() {
  const { t } = useLandingLocale();
  const { testimonials } = useLandingCms();

  if (testimonials.length) {
    return (
      <section id="testimonials" className="py-16 sm:py-24 lg:py-28 relative overflow-x-clip">
        <div className="section-divider" />
        <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-12 sm:pt-20">
          <div className="text-center mb-12">
            <h2 className="text-3xl sm:text-4xl font-extrabold text-white mb-3">
              {t('testimonials.title')}{' '}
              <span className="gradient-text-warm">{t('testimonials.titleHighlight')}</span>
            </h2>
          </div>
          <div className="grid md:grid-cols-2 gap-5">
            {testimonials.map((item) => (
              <blockquote key={item.quote} className="glass-card rounded-2xl p-6">
                <p className="text-white/80 text-sm leading-relaxed mb-4">“{item.quote}”</p>
                <footer className="text-xs text-white/45">
                  <span className="font-semibold text-white/70">{item.name}</span>
                  {item.role ? ` · ${item.role}` : ''}
                </footer>
              </blockquote>
            ))}
          </div>
        </div>
      </section>
    );
  }

  const qualities = qualityIcons.map((icon, i) => ({
    icon,
    title: t(`testimonials.qualities.${i}.title`),
    desc: t(`testimonials.qualities.${i}.desc`),
    detail: t(`testimonials.qualities.${i}.detail`),
    color: qualityStyles[i].color,
    bg: qualityStyles[i].bg,
  }));

  return (
    <section id="testimonials" className="py-16 sm:py-24 lg:py-28 relative overflow-x-clip">
      <div className="section-divider" />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-12 sm:pt-20">
        <motion.div
          variants={fadeUp}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
          className="text-center mb-16"
        >
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full glass-strong mb-5">
            <FileCode2 className="w-3.5 h-3.5 text-accent-cyan" />
            <span className="text-[11px] font-semibold tracking-widest text-white/60 uppercase">
              {t('testimonials.badge')}
            </span>
          </div>
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-extrabold text-white mb-5">
            {t('testimonials.title')}{" "}
            <span className="gradient-text-warm">{t('testimonials.titleHighlight')}</span>
          </h2>
          <p className="max-w-2xl mx-auto text-base sm:text-lg text-white/60 px-2">
            {t('testimonials.sub')}
          </p>
        </motion.div>

        <motion.div
          variants={stagger}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-80px" }}
          className="grid md:grid-cols-2 lg:grid-cols-3 gap-5"
        >
          {qualities.map((q, i) => {
            const Icon = q.icon;
            return (
              <motion.div
                key={q.title}
                variants={fadeUp}
                custom={i}
                className="glass-card bento-glow rounded-2xl p-6 flex flex-col group"
              >
                <div className="flex items-center justify-between mb-4">
                  <div className={`w-10 h-10 rounded-xl ${q.bg} flex items-center justify-center transition-all duration-500 group-hover:shadow-[0_0_20px_-4px_rgba(13,148,136,0.3)] group-hover:scale-110`}>
                    <Icon className={`w-5 h-5 ${q.color} transition-transform duration-500 group-hover:scale-110`} />
                  </div>
                  <CheckCircle2 className="w-4 h-4 text-accent-emerald/50 group-hover:text-accent-emerald transition-colors duration-300" />
                </div>
                <h3 className="text-sm font-bold text-white mb-2 group-hover:text-brand-200 transition-colors duration-300">
                  {q.title}
                </h3>
                <p className="text-xs text-white/45 leading-relaxed mb-4 flex-1 group-hover:text-white/65 transition-colors duration-300">
                  {q.desc}
                </p>
                <div className="pt-3 border-t border-white/5">
                  <p className="text-[11px] text-white/55 font-mono group-hover:text-brand-300/70 transition-colors duration-300">
                    {q.detail}
                  </p>
                </div>
              </motion.div>
            );
          })}
        </motion.div>
      </div>
    </section>
  );
}
