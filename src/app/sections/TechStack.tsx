'use client';

import { motion } from 'framer-motion';
import { DatabaseZap } from 'lucide-react';
import { fadeUp, stagger } from '@/lib/landing-animations';

export default function TechStack() {
  const stack = [
    { name: 'Next.js 15', desc: 'App Router, Server Components, Turbopack', color: 'text-white' },
    { name: 'React 19', desc: 'Latest with Concurrent Features', color: 'text-accent-cyan' },
    { name: 'TypeScript', desc: 'Strict mode, full type coverage', color: 'text-blue-400' },
    { name: 'Prisma ORM', desc: 'Relational models, migrations, seeding', color: 'text-accent-teal' },
    { name: 'PostgreSQL', desc: 'Production-grade relational database', color: 'text-blue-300' },
    { name: 'Tailwind CSS', desc: 'Utility-first with custom design system', color: 'text-accent-cyan' },
    { name: 'Framer Motion', desc: 'Smooth, performant animations', color: 'text-accent-pink' },
    { name: 'Chart.js', desc: 'Interactive analytics visualizations', color: 'text-accent-amber' },
  ];

  return (
    <section id="tech" className="py-28 relative overflow-hidden">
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
              Modern Stack
            </span>
          </div>
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-extrabold text-white mb-5">
            Powered by the{' '}
            <span className="gradient-text-cool">Best Tools</span>
          </h2>
          <p className="max-w-xl mx-auto text-base sm:text-lg text-white/60 px-2">
            Built on the most loved technologies in the JavaScript ecosystem.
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
