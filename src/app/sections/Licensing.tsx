'use client';

import { motion } from 'framer-motion';
import { Package, Rocket, Shield, Check, Minus } from 'lucide-react';
import { fadeUp, stagger, scaleIn } from '@/lib/landing-animations';

const comparisonRows = [
  { feature: 'Full ATS source code', regular: true, extended: true },
  { feature: 'Full HRMS source code', regular: true, extended: true },
  { feature: 'Prisma database models', regular: true, extended: true },
  { feature: 'AI features (resume parsing, ranking, JD generation)', regular: true, extended: true },
  { feature: 'Chrome extension for LinkedIn import', regular: true, extended: true },
  { feature: 'Multi-language i18n support', regular: true, extended: true },
  { feature: 'Marketing & landing pages included', regular: true, extended: true },
  { feature: 'Pre-seeded demo data & accounts', regular: true, extended: true },
  { feature: 'Documentation & setup guides', regular: true, extended: true },
  { feature: 'Updates included', regular: true, extended: true },
  { feature: 'Use in a single end product', regular: true, extended: true },
  { feature: 'End users can be charged for access', regular: false, extended: true },
  { feature: 'SaaS / subscription model allowed', regular: false, extended: true },
  { feature: 'Multi-tenant deployment for clients', regular: false, extended: true },
  { feature: 'White-label & rebrand permitted', regular: false, extended: true },
];

export default function Licensing() {
  return (
    <section id="licensing" className="py-28 relative overflow-hidden">
      <div className="max-w-5xl mx-auto px-4 sm:px-6">
        <motion.div
          variants={fadeUp}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
          className="text-center mb-16"
        >
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full glass-strong mb-5">
            <Package className="w-3.5 h-3.5 text-accent-emerald" />
            <span className="text-[11px] font-semibold tracking-widest text-white/60 uppercase">
              Licensing
            </span>
          </div>
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-extrabold text-white mb-5">
            Two Licenses.{" "}
            <span className="gradient-text">Choose Yours.</span>
          </h2>
          <p className="max-w-2xl mx-auto text-base sm:text-lg text-white/60 px-2">
            Both licenses include the complete source code for ATS and HRMS.
            Pricing depends on the marketplace where you purchase.
          </p>
        </motion.div>

        <motion.div
          variants={stagger}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
          className="grid md:grid-cols-2 gap-6 max-w-3xl mx-auto mb-16"
        >
          <motion.div variants={scaleIn} className="rounded-[20px] group/regular">
            <div className="glass-card rounded-[20px] p-8 h-full group/regular">
              <div className="w-12 h-12 rounded-xl bg-brand-500/15 flex items-center justify-center mb-5 transition-all duration-500 group-hover/regular:shadow-[0_0_20px_-4px_rgba(13,148,136,0.3)] group-hover/regular:scale-110">
                <Package className="w-6 h-6 text-brand-300 transition-transform duration-500 group-hover/regular:scale-110" />
              </div>
              <h3 className="text-xl font-bold text-white mb-2 group-hover/regular:text-brand-200 transition-colors duration-300">Regular License</h3>
              <p className="text-sm text-white/60 leading-relaxed mb-6">
                For a single end product where end users are <strong className="text-white/70">not</strong> charged
                for access. Ideal for internal tools, company portals, or personal projects.
              </p>
              <ul className="space-y-3">
                {['Full ATS + HRMS source code', 'All database models & migrations', 'AI features included', 'Updates included', 'Use for one project'].map((item) => (
                  <li key={item} className="flex items-center gap-2.5 text-sm text-white/55 hover:text-white/75 transition-colors duration-300">
                    <Check className="w-4 h-4 text-accent-emerald flex-shrink-0" />
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          </motion.div>

          <motion.div variants={scaleIn} className="rounded-[20px] p-[1px] popular-glow group/extended">
            <div className="rounded-[20px] p-8 h-full relative bg-surface-50 border border-brand-500/30 group/extended">
              <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-4 py-1 rounded-full bg-gradient-to-r from-brand-500 to-accent-cyan text-xs font-bold text-white whitespace-nowrap">
                For SaaS Products
              </div>
              <div className="w-12 h-12 rounded-xl bg-accent-cyan/15 flex items-center justify-center mb-5 transition-all duration-500 group-hover/extended:shadow-[0_0_20px_-4px_rgba(34,211,238,0.4)] group-hover/extended:scale-110">
                <Rocket className="w-6 h-6 text-accent-cyan transition-transform duration-500 group-hover/extended:scale-110" />
              </div>
              <h3 className="text-xl font-bold text-white mb-2 group-hover/extended:text-brand-200 transition-colors duration-300">Extended License</h3>
              <p className="text-sm text-white/50 leading-relaxed mb-6">
                For a single SaaS product where end users <strong className="text-white/80">are</strong> charged
                for access. Ideal for launching your own HR platform or multi-tenant service.
              </p>
              <ul className="space-y-3">
                {['Everything in Regular License', 'Charge end-users for access', 'SaaS / subscription model allowed', 'Multi-tenant deployment', 'White-label & rebrand permitted'].map((item) => (
                  <li key={item} className="flex items-center gap-2.5 text-sm text-white/65 hover:text-white/85 transition-colors duration-300">
                    <Check className="w-4 h-4 text-accent-emerald flex-shrink-0" />
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          </motion.div>
        </motion.div>

        <motion.div variants={fadeUp} initial="hidden" whileInView="visible" viewport={{ once: true }}>
          <h3 className="text-xl sm:text-2xl font-bold text-white text-center mb-8">
            Detailed License Comparison
          </h3>
          <div className="glass-card rounded-2xl overflow-hidden overflow-x-auto">
            <table className="license-table">
              <thead>
                <tr className="border-b border-white/10">
                  <th className="!text-white/50 !font-semibold !text-xs">What&apos;s Included</th>
                  <th className="!text-brand-300 !text-xs">Regular</th>
                  <th className="!text-accent-cyan !text-xs">Extended</th>
                </tr>
              </thead>
              <tbody>
                {comparisonRows.map((row) => (
                  <tr key={row.feature} className="transition-colors duration-300 hover:bg-white/[0.02]">
                    <td className="text-white/60">{row.feature}</td>
                    <td>{row.regular ? <Check className="w-4 h-4 text-accent-emerald mx-auto" /> : <Minus className="w-4 h-4 text-white/45 mx-auto" />}</td>
                    <td>{row.extended ? <Check className="w-4 h-4 text-accent-emerald mx-auto" /> : <Minus className="w-4 h-4 text-white/45 mx-auto" />}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </motion.div>

        <motion.div variants={fadeUp} initial="hidden" whileInView="visible" viewport={{ once: true }} className="mt-10 text-center">
          <div className="inline-flex items-center gap-3 glass rounded-full px-6 py-3">
            <Shield className="w-5 h-5 text-accent-emerald flex-shrink-0" />
            <span className="text-xs sm:text-sm text-white/60">
              <strong className="text-white/80">One-time purchase</strong> — no recurring fees, no per-seat pricing. Updates included with your license.
            </span>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
