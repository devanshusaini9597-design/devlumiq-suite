'use client';

import { motion } from 'framer-motion';
import { fadeUp } from '@/lib/landing-animations';

const techs = ['Next.js 15', 'React 19', 'TypeScript', 'Prisma', 'PostgreSQL', 'Tailwind CSS'];

export default function HeroTrustedBy() {
  const items = [...techs, ...techs, ...techs, ...techs];

  return (
    <motion.div
      variants={fadeUp}
      initial="hidden"
      animate="visible"
      custom={6}
      className="flex flex-col sm:flex-row items-center gap-4"
    >
      <p className="text-[10px] font-semibold text-white/50 tracking-[0.15em] uppercase whitespace-nowrap shrink-0">
        Built with the technologies you trust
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
