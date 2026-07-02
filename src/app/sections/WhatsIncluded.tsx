'use client';

import { motion } from 'framer-motion';
import { FileText, DatabaseZap, Globe, UserCheck, Zap } from 'lucide-react';
import { fadeUp, stagger } from '@/lib/landing-animations';

export default function WhatsIncluded() {
  const items = [
    { icon: FileText, title: 'Full Source Code', desc: 'Clean, commented TypeScript codebase — no obfuscation, no lock-in' },
    { icon: DatabaseZap, title: 'Database Schema', desc: 'Prisma models across both apps with migrations and comprehensive seed data' },
    { icon: FileText, title: 'Documentation', desc: 'Step-by-step setup guides, API reference, and deployment instructions' },
    { icon: Globe, title: 'Marketing Pages', desc: 'Home, About, Features, Pricing, FAQ, Contact, Careers — all included' },
    { icon: UserCheck, title: 'Demo Accounts', desc: 'Pre-seeded demo users for every role — ready for instant exploration' },
    { icon: Zap, title: 'One-Command Setup', desc: "npm run setup and you're live. Seed data, migrations, env — all automated" },
  ];

  return (
    <section className="py-28 relative overflow-hidden">
      <div className="section-divider" />
      <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-20">
        <motion.div
          variants={fadeUp}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
          className="text-center mb-14"
        >
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-extrabold text-white mb-5">
            What&apos;s{' '}
            <span className="gradient-text">Included</span>
          </h2>
          <p className="max-w-xl mx-auto text-base sm:text-lg text-white/60 px-2">
            Everything you need to launch, customize, and scale.
          </p>
        </motion.div>

        <motion.div
          variants={stagger}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: '-50px' }}
          className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4"
        >
          {items.map((item, i) => {
            const Icon = item.icon;
            return (
              <motion.div
                key={item.title}
                variants={fadeUp}
                custom={i}
                className="glass-card bento-glow rounded-2xl p-6 flex items-start gap-4 group"
              >
                <div className="w-10 h-10 rounded-xl bg-brand-500/15 flex items-center justify-center flex-shrink-0 transition-all duration-500 group-hover:shadow-[0_0_20px_-4px_rgba(13,148,136,0.3)] group-hover:scale-110">
                  <Icon className="w-5 h-5 text-brand-300 transition-transform duration-500 group-hover:scale-110" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white mb-1 group-hover:text-brand-200 transition-colors duration-300">{item.title}</h3>
                  <p className="text-xs text-white/60 leading-relaxed group-hover:text-white/75 transition-colors duration-300">{item.desc}</p>
                </div>
              </motion.div>
            );
          })}
        </motion.div>
      </div>
    </section>
  );
}
