'use client';

import { motion } from 'framer-motion';
import Link from 'next/link';
import { Sparkles, ArrowRight, Play, Shield, Globe2, Zap } from 'lucide-react';
import FadeIn from './FadeIn';
import DashboardMockup from './DashboardMockup';
import { clientBundleRegisterUrl, clientLandingUrl } from '@/lib/platform-urls';
import { PRODUCT_NAME } from '@/lib/product';

const REGISTER_URL = clientBundleRegisterUrl();
const DEMO_URL = `${clientLandingUrl()}/demo`;

const STATS = [
  { value: '20+', label: 'HR Modules' },
  { value: '7', label: 'Role Profiles' },
  { value: '12+', label: 'Currencies' },
  { value: 'Self-hosted', label: 'Deploy anywhere' },
];

export default function Hero() {
  return (
    <section className="relative min-h-screen flex flex-col justify-center bg-[#050e1a] overflow-hidden pt-16">
      <div className="absolute -top-40 -left-40 w-[600px] h-[600px] rounded-full bg-brand-600/20 blur-[120px] pointer-events-none" />
      <div className="absolute -bottom-20 -right-20 w-[500px] h-[500px] rounded-full bg-violet-700/15 blur-[120px] pointer-events-none" />
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] rounded-full bg-teal-900/10 blur-[160px] pointer-events-none" />
      <div className="absolute inset-0 pointer-events-none" style={{ backgroundImage: 'radial-gradient(rgba(255,255,255,0.04) 1px, transparent 1px)', backgroundSize: '40px 40px' }} />

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 lg:py-28">
        <div className="grid lg:grid-cols-2 gap-12 lg:gap-16 items-center">
          <div>
            <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
              <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-brand-900/60 border border-brand-700/50 text-brand-300 text-xs font-semibold mb-6 backdrop-blur-sm">
                <Sparkles className="w-3.5 h-3.5" />
                All-in-one HR platform · 20+ modules
              </span>
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.1 }}
              className="text-4xl sm:text-5xl lg:text-6xl font-extrabold text-white leading-[1.08] tracking-tight"
            >
              HR that works as
              <br />
              hard as{' '}
              <span className="bg-gradient-to-r from-brand-400 to-teal-300 bg-clip-text text-transparent">
                your team
              </span>
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.2 }}
              className="mt-5 text-lg text-white/60 leading-relaxed max-w-lg"
            >
              From first-day onboarding to payslip generation — {PRODUCT_NAME} gives every role exactly what they need, nothing they don&apos;t.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.3 }}
              className="mt-8 flex flex-wrap gap-3"
            >
              <Link href={REGISTER_URL} className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-brand-500 hover:bg-brand-400 text-white font-bold text-sm shadow-xl shadow-brand-900/40 transition-all hover:-translate-y-0.5">
                Start free trial <ArrowRight className="w-4 h-4" />
              </Link>
              <a href={DEMO_URL} className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl border border-white/15 bg-white/5 hover:bg-white/10 text-white font-semibold text-sm backdrop-blur-sm transition-all">
                <Play className="w-3.5 h-3.5 fill-white/60" /> Try live demo
              </a>
            </motion.div>

            <motion.div
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.6, delay: 0.5 }}
              className="mt-8 flex flex-wrap items-center gap-4"
            >
              {[
                { icon: Shield, text: 'Role-based access' },
                { icon: Globe2, text: 'Multi-currency' },
                { icon: Zap, text: 'No setup fee' },
              ].map(({ icon: Icon, text }) => (
                <div key={text} className="flex items-center gap-1.5 text-white/45 text-xs font-medium">
                  <Icon className="w-3.5 h-3.5 text-brand-400" /> {text}
                </div>
              ))}
            </motion.div>
          </div>

          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} transition={{ duration: 0.8, delay: 0.3, ease: [0.16, 1, 0.3, 1] }}
            className="relative"
          >
            <div className="absolute -inset-4 rounded-3xl bg-gradient-to-br from-brand-600/20 via-transparent to-violet-700/10 blur-xl" />
            <DashboardMockup />
          </motion.div>
        </div>
      </div>

      <div className="relative border-t border-white/5 bg-white/[0.02] backdrop-blur-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-6">
            {STATS.map((s, i) => (
              <FadeIn key={s.label} delay={i * 0.08}>
                <div className="text-center">
                  <p className="text-2xl sm:text-3xl font-extrabold text-white">{s.value}</p>
                  <p className="text-xs text-white/40 font-medium mt-0.5">{s.label}</p>
                </div>
              </FadeIn>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
