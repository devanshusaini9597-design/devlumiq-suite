'use client';

import { useRef, useEffect, useState } from 'react';
import { motion, useInView } from 'framer-motion';
import { Sparkles, Zap, Play, Brain, Shield, Globe, ArrowRight } from 'lucide-react';
import { fadeUp } from '@/lib/landing-animations';
import { useLandingLocale } from '@/components/providers/LandingLocaleProvider';
import { useLandingCms } from '@/components/providers/LandingCmsProvider';
import { tList } from '@/lib/landing-i18n-helpers';
import { SHOW_DEMO_LOGIN } from '@/lib/landing-mode';

const pillIcons = [Brain, Shield, Globe];

function AnimatedBadge({ text }: { text: string }) {
  return (
    <motion.div
      variants={fadeUp}
      initial="hidden"
      animate="visible"
      custom={0}
      className="relative inline-flex items-center gap-2 px-3 sm:px-4 py-1.5 rounded-full mb-6 sm:mb-8 group max-w-full"
    >
      <div className="absolute inset-0 rounded-full bg-gradient-to-r from-brand-500/40 via-accent-cyan/40 to-brand-500/40 p-[1px] opacity-70 group-hover:opacity-100 transition-opacity">
        <div className="absolute inset-[1px] rounded-full bg-[#041716]/80 backdrop-blur-xl" />
      </div>
      <div className="absolute inset-0 rounded-full bg-gradient-to-r from-brand-500/20 via-accent-cyan/20 to-brand-500/20 animate-pulse opacity-50" />
      <Sparkles className="w-3.5 h-3.5 text-brand-300 relative z-10" />
      <span className="text-[10px] sm:text-[11px] font-semibold tracking-widest text-white/70 uppercase relative z-10 text-center sm:text-left">
        {text}
      </span>
    </motion.div>
  );
}

function AnimatedHeadline({ words }: { words: string[] }) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true });
  const [started, setStarted] = useState(false);

  useEffect(() => {
    if (inView) {
      const timer = setTimeout(() => setStarted(true), 100);
      return () => clearTimeout(timer);
    }
  }, [inView]);

  return (
    <div ref={ref} className="mb-6 sm:mb-7 min-w-0">
      <h1 className="text-[2rem] min-[380px]:text-[2.25rem] sm:text-5xl lg:text-[3.8rem] xl:text-[4.4rem] font-black tracking-tight leading-[1.1] sm:leading-[1.08] break-words">
        <span className="block">
          {words.slice(0, 2).map((word, i) => (
            <span
              key={`${word}-${i}`}
              className={`inline-block mr-[0.25em] transition-all duration-700 ${
                started ? 'opacity-100 translate-y-0 blur-0' : 'opacity-0 translate-y-6 blur-sm'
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
          {words.slice(2).map((word, i) => (
            <span
              key={`${word}-${i}`}
              className={`inline-block mr-[0.25em] transition-all duration-700 ${
                started ? 'opacity-100 translate-y-0 blur-0' : 'opacity-0 translate-y-6 blur-sm'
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
  const { t } = useLandingLocale();
  const { copy, content } = useLandingCms();
  const headlineWords = copy.headline.split(/\s+/).filter(Boolean);
  const pills = tList(t, 'hero.pill', 3);
  const primaryHref = content.primaryCtaHref || '/register';
  const secondaryHref = content.secondaryCtaHref || '/pricing';

  return (
    <div className="relative z-10 min-w-0 w-full">
      <AnimatedBadge text={copy.badge || t('hero.badge')} />
      <AnimatedHeadline words={headlineWords.length ? headlineWords : Array.from({ length: 4 }, (_, i) => t(`hero.headline.word${i}`))} />

      <motion.p
        variants={fadeUp}
        initial="hidden"
        animate="visible"
        custom={2}
        className="max-w-lg text-sm sm:text-base md:text-lg text-white/55 leading-relaxed mb-8 sm:mb-9"
      >
        {copy.sub || t('hero.sub')}
      </motion.p>

      <motion.div
        variants={fadeUp}
        initial="hidden"
        animate="visible"
        custom={3}
        className="flex flex-col sm:flex-row items-stretch sm:items-start gap-3 sm:gap-4 mb-10 sm:mb-12 w-full"
      >
        <a href={primaryHref} className="group relative inline-flex items-center justify-center gap-2.5 px-5 sm:px-7 py-3 sm:py-3.5 rounded-xl text-sm font-semibold text-white overflow-hidden transition-all duration-300 hover:scale-[1.03] hover:shadow-[0_12px_40px_-8px_rgba(13,148,136,0.5)] active:scale-[0.97] w-full sm:w-auto">
          <div className="absolute inset-0 bg-gradient-to-r from-brand-600 via-brand-500 to-brand-600 bg-[length:200%_100%] animate-gradient-x" />
          <div className="absolute inset-0 bg-gradient-to-br from-white/20 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
          <Zap className="w-4 h-4 relative z-10 transition-transform group-hover:rotate-12" />
          <span className="relative z-10">{copy.ctaPrimary || t('hero.cta.start')}</span>
          <ArrowRight className="w-4 h-4 relative z-10 opacity-0 -translate-x-2 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-300" />
        </a>

        {SHOW_DEMO_LOGIN && content.showDemo && (
        <a href={secondaryHref} className="group inline-flex items-center justify-center gap-2 sm:gap-2.5 px-5 sm:px-7 py-3 sm:py-3.5 rounded-xl text-sm font-semibold text-white bg-white/5 border border-white/10 hover:bg-white/10 hover:border-white/20 transition-all duration-300 hover:scale-[1.03] active:scale-[0.97] w-full sm:w-auto flex-wrap">
          <span className="relative flex items-center justify-center w-6 h-6 rounded-full bg-brand-500/30 shrink-0">
            <Play className="w-3 h-3 fill-current text-brand-300" />
          </span>
          <span>{copy.ctaSecondary || t('hero.cta.demo')}</span>
          <span className="px-2 py-0.5 text-[10px] font-bold bg-brand-500/20 text-brand-300 rounded-full shrink-0">{t('hero.cta.noSignup')}</span>
        </a>
        )}
      </motion.div>

      <motion.div
        variants={fadeUp}
        initial="hidden"
        animate="visible"
        custom={4}
        className="flex flex-wrap items-center gap-3"
      >
        {pills.map((label, i) => {
          const Icon = pillIcons[i];
          return (
            <motion.div
              key={label}
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.6 + i * 0.1, duration: 0.4, ease: 'backOut' }}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg glass text-[11px] font-medium text-white/60 hover:text-white/80 hover:border-white/10 transition-colors cursor-default"
            >
              <Icon className="w-3.5 h-3.5 text-brand-400" />
              {label}
            </motion.div>
          );
        })}
      </motion.div>
    </div>
  );
}
