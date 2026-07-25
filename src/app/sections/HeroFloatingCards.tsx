'use client';

import { motion } from 'framer-motion';
import { Brain, Shield, Globe } from 'lucide-react';
import { useLandingLocale } from '@/components/providers/LandingLocaleProvider';
import { tList } from '@/lib/landing-i18n-helpers';

function GradientBorderCard({
  children,
  glowFrom,
  glowTo,
}: {
  children: React.ReactNode;
  glowFrom: string;
  glowTo: string;
}) {
  return (
    <div className="relative group">
      <div
        className="absolute -inset-[1px] rounded-xl opacity-60 group-hover:opacity-100 transition-opacity duration-500"
        style={{
          background: `linear-gradient(135deg, ${glowFrom}, ${glowTo}, ${glowFrom})`,
          backgroundSize: '200% 200%',
          animation: 'gradientX 4s ease infinite',
        }}
      />
      <div className="relative rounded-xl bg-[#041716]/90 backdrop-blur-xl p-3.5 overflow-hidden">
        <div
          className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500"
          style={{
            background: `radial-gradient(circle at 50% 0%, ${glowFrom.replace('0.4', '0.08')}, transparent 60%)`,
          }}
        />
        <div className="relative z-10">{children}</div>
      </div>
    </div>
  );
}

export default function HeroFloatingCards() {
  const { t } = useLandingLocale();
  const aiTags = tList(t, 'heroFloatingCards.ai.tags', 3);

  return (
    <>
      <motion.div
        animate={{ y: [-8, 8, -8] }}
        transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }}
        className="absolute right-2 lg:right-2 xl:right-4 -top-4 lg:-top-8 hidden lg:block z-20"
      >
        <GradientBorderCard glowFrom="rgba(34,211,238,0.4)" glowTo="rgba(13,148,136,0.3)">
          <div className="flex items-center gap-2 mb-2">
            <div className="w-7 h-7 rounded-lg bg-accent-cyan/15 flex items-center justify-center ring-1 ring-accent-cyan/20">
              <Brain className="w-3.5 h-3.5 text-accent-cyan" />
            </div>
            <span className="text-[11px] font-bold text-white/80 tracking-wide">{t('heroFloatingCards.ai.title')}</span>
          </div>
          <p className="text-[10px] text-white/50 leading-snug">{t('heroFloatingCards.ai.desc')}</p>
          <div className="mt-2 flex gap-1.5">
            {aiTags.map((tag) => (
              <span key={tag} className="px-1.5 py-0.5 rounded-md text-[9px] font-medium bg-white/5 text-white/50 border border-white/[0.04]">
                {tag}
              </span>
            ))}
          </div>
        </GradientBorderCard>
      </motion.div>

      <motion.div
        animate={{ y: [8, -8, 8] }}
        transition={{ duration: 7, repeat: Infinity, ease: 'easeInOut' }}
        className="absolute right-0 lg:-right-2 xl:-right-4 top-24 lg:top-36 hidden lg:block z-20"
      >
        <GradientBorderCard glowFrom="rgba(13,148,136,0.4)" glowTo="rgba(34,211,238,0.2)">
          <div className="flex items-center gap-2 mb-2">
            <div className="w-7 h-7 rounded-lg bg-brand-500/15 flex items-center justify-center ring-1 ring-brand-500/20">
              <Shield className="w-3.5 h-3.5 text-brand-400" />
            </div>
            <span className="text-[11px] font-bold text-white/80 tracking-wide">{t('heroFloatingCards.tenant.title')}</span>
          </div>
          <p className="text-[10px] text-white/50 leading-snug">{t('heroFloatingCards.tenant.desc')}</p>
          <p className="text-[10px] text-brand-400/80 mt-1.5 font-medium">{t('heroFloatingCards.tenant.sub')}</p>
        </GradientBorderCard>
      </motion.div>

      <motion.div
        animate={{ y: [-6, 10, -6] }}
        transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}
        className="absolute right-4 lg:right-10 xl:right-14 -bottom-2 lg:-bottom-6 hidden lg:block z-20"
      >
        <GradientBorderCard glowFrom="rgba(251,191,36,0.3)" glowTo="rgba(245,158,11,0.2)">
          <div className="flex items-center gap-2 mb-2">
            <div className="w-7 h-7 rounded-lg bg-accent-amber/15 flex items-center justify-center ring-1 ring-accent-amber/20">
              <Globe className="w-3.5 h-3.5 text-accent-amber" />
            </div>
            <span className="text-[11px] font-bold text-white/80 tracking-wide">{t('heroFloatingCards.i18n.title')}</span>
          </div>
          <p className="text-[10px] text-white/50 leading-snug">{t('heroFloatingCards.i18n.desc')}</p>
          <p className="text-[10px] text-accent-amber/80 mt-1.5 font-medium max-w-[160px] lg:max-w-[200px] leading-tight">{t('heroFloatingCards.i18n.langs')}</p>
        </GradientBorderCard>
      </motion.div>
    </>
  );
}
