'use client';

import { useRef, useEffect, useState } from 'react';
import { motion, useInView } from 'framer-motion';
import { Sparkles, Zap, Play, Brain, Shield, Globe, ArrowRight } from 'lucide-react';
import { fadeUp } from '@/lib/landing-animations';

const pills = [
  { icon: Brain, label: 'AI-Powered' },
  { icon: Shield, label: 'Multi-Tenant' },
  { icon: Globe, label: 'i18n Ready' },
];

const headlineWords = ['Hire', 'Smarter.', 'Manage', 'Better.'];

function AnimatedBadge() {
  return (
    <motion.div
      variants={fadeUp}
      initial="hidden"
      animate="visible"
      custom={0}
      className="relative inline-flex items-center gap-2 px-4 py-1.5 rounded-full mb-8 group"
    >
      {/* Animated gradient border */}
      <div className="absolute inset-0 rounded-full bg-gradient-to-r from-brand-500/40 via-accent-cyan/40 to-brand-500/40 p-[1px] opacity-70 group-hover:opacity-100 transition-opacity">
        <div className="absolute inset-[1px] rounded-full bg-[#041716]/80 backdrop-blur-xl" />
      </div>
      <div className="absolute inset-0 rounded-full bg-gradient-to-r from-brand-500/20 via-accent-cyan/20 to-brand-500/20 animate-pulse opacity-50" />
      <Sparkles className="w-3.5 h-3.5 text-brand-300 relative z-10" />
      <span className="text-[11px] font-semibold tracking-widest text-white/70 uppercase relative z-10">
        Full-Stack HR & Recruitment Platform
      </span>
    </motion.div>
  );
}

function AnimatedHeadline() {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true });
  const [started, setStarted] = useState(false);

  useEffect(() => {
    if (inView) {
      const t = setTimeout(() => setStarted(true), 100);
      return () => clearTimeout(t);
    }
  }, [inView]);

  return (
    <div ref={ref} className="mb-7">
      <h1 className="text-[2.6rem] sm:text-5xl lg:text-[3.8rem] xl:text-[4.4rem] font-black tracking-tight leading-[1.08]">
        <span className="block">
          {headlineWords.slice(0, 2).map((word, i) => (
            <span
              key={word}
              className={`inline-block mr-[0.25em] transition-all duration-700 ${
                started
                  ? 'opacity-100 translate-y-0 blur-0'
                  : 'opacity-0 translate-y-6 blur-sm'
              }`}
              style={{ transitionDelay: `${i * 120}ms` }}
            >
              {i === 1 ? (
                <span className="gradient-text glow-shimmer">{word}</span>
              ) : (
                <span className="text-white">{word}</span>
              )}
            </span>
          ))}
        </span>
        <span className="block mt-1">
          {headlineWords.slice(2).map((word, i) => (
            <span
              key={word}
              className={`inline-block mr-[0.25em] transition-all duration-700 ${
                started
                  ? 'opacity-100 translate-y-0 blur-0'
                  : 'opacity-0 translate-y-6 blur-sm'
              }`}
              style={{ transitionDelay: `${(i + 2) * 120}ms` }}
            >
              {i === 1 ? (
                <span className="gradient-text glow-shimmer">{word}</span>
              ) : (
                <span className="text-white">{word}</span>
              )}
            </span>
          ))}
        </span>
      </h1>
    </div>
  );
}

export default function HeroContent() {
  return (
    <div className="relative z-10">
      <AnimatedBadge />
      <AnimatedHeadline />

      <motion.p
        variants={fadeUp}
        initial="hidden"
        animate="visible"
        custom={2}
        className="max-w-lg text-base sm:text-lg text-white/55 leading-relaxed mb-9"
      >
        A complete Applicant Tracking System and Human Resource Management System
        in one unified platform. Built with{' '}
        <span className="text-brand-300 font-medium">Next.js 15</span>,{' '}
        <span className="text-brand-300 font-medium">React 19</span>,{' '}
        <span className="text-brand-300 font-medium">Prisma</span> &{' '}
        <span className="text-brand-300 font-medium">PostgreSQL</span>.
      </motion.p>

      <motion.div
        variants={fadeUp}
        initial="hidden"
        animate="visible"
        custom={3}
        className="flex flex-col sm:flex-row items-start gap-4 mb-12"
      >
        <a href={`${process.env.NEXT_PUBLIC_ATS_URL ?? 'https://ats.workflow.mk'}/register`} target="_blank" rel="noopener noreferrer" className="group relative inline-flex items-center gap-2.5 px-7 py-3.5 rounded-xl text-sm font-semibold text-white overflow-hidden transition-all duration-300 hover:scale-[1.03] hover:shadow-[0_12px_40px_-8px_rgba(13,148,136,0.5)] active:scale-[0.97]">
          <div className="absolute inset-0 bg-gradient-to-r from-brand-600 via-brand-500 to-brand-600 bg-[length:200%_100%] animate-gradient-x" />
          <div className="absolute inset-0 bg-gradient-to-br from-white/20 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
          <Zap className="w-4 h-4 relative z-10 transition-transform group-hover:rotate-12" />
          <span className="relative z-10">Get Started</span>
          <ArrowRight className="w-4 h-4 relative z-10 opacity-0 -translate-x-2 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-300" />
        </a>

        <a href="#demo" className="group inline-flex items-center gap-2.5 px-7 py-3.5 rounded-xl text-sm font-semibold text-brand-200 bg-brand-500/10 border border-brand-500/20 hover:bg-brand-500/20 hover:border-brand-500/40 transition-all duration-300 hover:scale-[1.03] active:scale-[0.97]">
          <span className="relative flex items-center justify-center w-6 h-6 rounded-full bg-brand-500/20">
            <Play className="w-3 h-3 fill-current text-brand-300" />
          </span>
          <span>View Live Demo</span>
        </a>
      </motion.div>

      <motion.div
        variants={fadeUp}
        initial="hidden"
        animate="visible"
        custom={4}
        className="flex flex-wrap items-center gap-3"
      >
        {pills.map((pill, i) => {
          const Icon = pill.icon;
          return (
            <motion.div
              key={pill.label}
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.6 + i * 0.1, duration: 0.4, ease: 'backOut' }}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg glass text-[11px] font-medium text-white/60 hover:text-white/80 hover:border-white/10 transition-colors cursor-default"
            >
              <Icon className="w-3.5 h-3.5 text-brand-400" />
              {pill.label}
            </motion.div>
          );
        })}
      </motion.div>
    </div>
  );
}
