'use client';

import { motion } from 'framer-motion';
import { fadeUp } from '@/lib/landing-animations';
import { useLandingLocale } from '@/components/providers/LandingLocaleProvider';
import { tList } from '@/lib/landing-i18n-helpers';

export default function HeroTrustedBy() {
  const { t } = useLandingLocale();
  const techs = tList(t, 'heroTrustedBy.tech', 6);
  const items = [...techs, ...techs, ...techs, ...techs];

  return (
    <motion.div
      variants={fadeUp}
      initial="hidden"
      animate="visible"
      custom={6}
      className="flex flex-col sm:flex-row items-center gap-3 sm:gap-4 w-full min-w-0"
    >
      <p className="text-[10px] font-semibold text-white/50 tracking-[0.12em] sm:tracking-[0.15em] uppercase text-center sm:text-left shrink-0 max-w-full">
        {t('heroTrustedBy.label')}
      </p>
      <div className="h-4 w-[1px] bg-white/15 hidden sm:block" />
      <div className="relative w-full overflow-hidden mask-marquee">
        <div className="flex animate-marquee whitespace-nowrap">
          {items.map((tech, i) => (
            <span
              key={`${tech}-${i}`}
              className="text-[11px] font-medium tracking-wide text-white/55 mx-5 shrink-0 hover:text-brand-300 transition-colors cursor-default"
            >
              {tech}
            </span>
          ))}
        </div>
      </div>
    </motion.div>
  );
}
