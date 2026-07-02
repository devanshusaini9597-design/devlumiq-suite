'use client';

import { motion } from 'framer-motion';
import { Zap, Play } from 'lucide-react';
import { fadeUp } from '@/lib/landing-animations';

export default function FinalCTA() {
  return (
    <section className="py-28 relative overflow-hidden">
      <div className="section-divider" />
      <div className="max-w-4xl mx-auto px-4 sm:px-6 pt-20 text-center">
        <motion.div
          variants={fadeUp}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
        >
          <h2 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-extrabold text-white mb-6">
            Ready to Build Your
            <br />
            <span className="gradient-text">HR Platform?</span>
          </h2>
          <p className="max-w-xl mx-auto text-base sm:text-lg text-white/60 mb-10 px-2">
            Stop building from scratch. Get a production-ready HR suite and launch
            your product in days, not months.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <a href={`${process.env.NEXT_PUBLIC_ATS_URL ?? 'https://ats.workflow.mk'}/register`} target="_blank" rel="noopener noreferrer" className="btn-primary text-base group">
              <Zap className="w-5 h-5 transition-transform duration-300 group-hover:rotate-12" />
              Get Started
            </a>
            <a href="#demo" className="btn-secondary text-base group">
              <Play className="w-5 h-5 transition-transform duration-300 group-hover:scale-110" />
              Explore Demo
            </a>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
