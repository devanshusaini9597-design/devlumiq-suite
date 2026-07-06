'use client';

import { motion } from 'framer-motion';
import { Zap, Play, ArrowRight } from 'lucide-react';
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
            Ready to Transform Your
            <br />
            <span className="gradient-text">HR Operations?</span>
          </h2>
          <p className="max-w-xl mx-auto text-base sm:text-lg text-white/60 mb-10 px-2">
            Join thousands of companies using DevLumiq to hire smarter and manage better.
            Start with a free trial or explore the demo.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <a href="/register" className="btn-primary text-base group">
              <Zap className="w-5 h-5 transition-transform duration-300 group-hover:rotate-12" />
              Start Free Trial
              <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
            </a>
            <a href="/demo" className="btn-secondary text-base group">
              <Play className="w-5 h-5 transition-transform duration-300 group-hover:scale-110" />
              Try Demo
              <span className="ml-1 px-2 py-0.5 text-[10px] font-bold bg-brand-500/20 text-brand-300 rounded-full">No Signup</span>
            </a>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
