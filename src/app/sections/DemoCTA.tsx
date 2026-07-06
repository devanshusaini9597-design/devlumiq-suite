'use client';

import { motion } from 'framer-motion';
import { Play, Briefcase, Building2, ArrowUpRight, CircleCheckBig, Sparkles } from 'lucide-react';
import { scaleIn } from '@/lib/landing-animations';

export default function DemoCTA() {
  return (
    <section id="demo" className="py-28 relative overflow-hidden">
      <div className="section-divider" />
      <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-20">
        <motion.div
          variants={scaleIn}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
          className="relative gradient-border rounded-[24px]"
        >
          <div className="relative glass-strong rounded-[23px] p-10 md:p-16 text-center overflow-hidden">
            <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[500px] h-[300px] rounded-full bg-brand-500/15 blur-[100px]" />

            <div className="relative z-10">
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ duration: 20, repeat: Infinity, ease: 'linear' }}
                className="w-16 h-16 mx-auto mb-8 rounded-2xl bg-gradient-to-br from-brand-500 to-accent-cyan flex items-center justify-center shadow-glow-lg"
              >
                <Play className="w-7 h-7 text-white ml-0.5" />
              </motion.div>

              <h2 className="text-3xl sm:text-4xl md:text-5xl font-extrabold text-white mb-5">
                See It in Action
              </h2>
              <p className="max-w-xl mx-auto text-sm sm:text-base md:text-lg text-white/60 mb-10 px-2">
                Explore the full platform with pre-loaded demo data. No signup required
                — choose a role and start exploring instantly.
              </p>

              {/* Main Demo Button */}
              <a
                href="/demo"
                className="inline-flex items-center gap-3 px-10 py-4 rounded-2xl text-lg font-bold text-white bg-gradient-to-r from-brand-500 via-brand-600 to-cyan-500 hover:from-brand-600 hover:via-brand-700 hover:to-cyan-600 shadow-[0_8px_32px_rgba(13,148,136,0.4)] hover:shadow-[0_12px_48px_rgba(13,148,136,0.5)] transition-all duration-300 hover:scale-105 active:scale-[0.98] mb-6"
              >
                <Sparkles className="w-6 h-6" />
                Try Interactive Demo
                <ArrowUpRight className="w-5 h-5" />
              </a>

              <p className="text-sm text-white/40 mb-8">No signup required • 2-hour session • All features unlocked</p>

              <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
                <a
                  href="/demo"
                  className="btn-primary text-base group"
                >
                  <Briefcase className="w-5 h-5 transition-transform duration-300 group-hover:scale-110" />
                  Try ATS Demo
                  <ArrowUpRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </a>
                <a
                  href="/demo"
                  className="btn-secondary text-base group"
                >
                  <Building2 className="w-5 h-5 transition-transform duration-300 group-hover:scale-110" />
                  Try HRMS Demo
                  <ArrowUpRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </a>
              </div>

              <div className="mt-6 text-center">
                <p className="text-sm text-white/50 mb-2">Already have an account?</p>
                <a
                  href="/login"
                  className="text-sm font-medium text-brand-300 hover:text-brand-200 transition-colors"
                >
                  Sign in to your account →
                </a>
              </div>

              <div className="mt-6 flex flex-wrap justify-center gap-4 text-xs text-white/55">
                <span className="flex items-center gap-1.5">
                  <CircleCheckBig className="w-3.5 h-3.5 text-accent-emerald" />
                  No credit card
                </span>
                <span className="flex items-center gap-1.5">
                  <CircleCheckBig className="w-3.5 h-3.5 text-accent-emerald" />
                  Pre-loaded data
                </span>
                <span className="flex items-center gap-1.5">
                  <CircleCheckBig className="w-3.5 h-3.5 text-accent-emerald" />
                  All roles available
                </span>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
