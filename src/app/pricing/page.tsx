"use client";

import { useLandingLocale } from '@/components/providers/LandingLocaleProvider';
import { motion } from "framer-motion";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import {
  Check,
  Minus,
  Sparkles,
  Zap,
  Rocket,
  Package,
  ArrowRight,
  Shield,
  HelpCircle,
} from "lucide-react";

const fadeUp = {
  hidden: { opacity: 0, y: 40 },
  visible: (i: number = 0) => ({
    opacity: 1,
    y: 0,
    transition: { duration: 0.6, delay: i * 0.1, ease: [0.25, 0.46, 0.45, 0.94] },
  }),
};

const stagger = {
  visible: { transition: { staggerChildren: 0.08 } },
};

const scaleIn = {
  hidden: { opacity: 0, scale: 0.9 },
  visible: {
    opacity: 1,
    scale: 1,
    transition: { duration: 0.5, ease: "easeOut" },
  },
};

const comparisonRows = [
  { feature: "Full ATS source code", regular: true, extended: true },
  { feature: "Full HRMS source code", regular: true, extended: true },
  { feature: "Prisma database models", regular: true, extended: true },
  { feature: "AI features (resume parsing, ranking, JD generation)", regular: true, extended: true },
  { feature: "Chrome extension for LinkedIn import", regular: true, extended: true },
  { feature: "Multi-language i18n support", regular: true, extended: true },
  { feature: "Marketing & landing pages included", regular: true, extended: true },
  { feature: "Pre-seeded demo data & accounts", regular: true, extended: true },
  { feature: "Documentation & setup guides", regular: true, extended: true },
  { feature: "Updates included", regular: true, extended: true },
  { feature: "Use in a single end product", regular: true, extended: true },
  { feature: "End users can be charged for access", regular: false, extended: true },
  { feature: "SaaS / subscription model allowed", regular: false, extended: true },
  { feature: "Multi-tenant deployment for clients", regular: false, extended: true },
  { feature: "White-label & rebrand permitted", regular: false, extended: true },
];

export default function PricingPage() {
  const { t } = useLandingLocale();
  return (
    <main className="relative">
      <Navbar />

      {/* Hero */}
      <section className="relative min-h-[50vh] flex items-center justify-center overflow-hidden pt-24 pb-12">
        <div className="absolute inset-0 bg-hero-glow" />
        <div className="absolute top-1/4 left-1/4 w-[500px] h-[500px] rounded-full bg-brand-600/10 blur-[120px]" />

        <div className="relative z-10 max-w-4xl mx-auto px-4 sm:px-6 text-center">
          <motion.div
            variants={fadeUp}
            initial="hidden"
            animate="visible"
            custom={0}
            className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full glass-strong mb-8"
          >
            <Sparkles className="w-4 h-4 text-accent-cyan" />
            <span className="text-xs font-semibold tracking-wide text-white/80 uppercase">
              Transparent Pricing
            </span>
          </motion.div>

          <motion.h1
            variants={fadeUp}
            initial="hidden"
            animate="visible"
            custom={1}
            className="text-4xl sm:text-5xl md:text-6xl font-extrabold tracking-tight leading-[1.1] mb-6"
          >
            <span className="text-white">One-Time Purchase.</span>
            <br />
            <span className="gradient-text">Lifetime Value.</span>
          </motion.h1>

          <motion.p
            variants={fadeUp}
            initial="hidden"
            animate="visible"
            custom={2}
            className="max-w-2xl mx-auto text-base sm:text-lg md:text-xl text-white/50 leading-relaxed"
          >
            No subscriptions. No per-seat fees. No hidden costs. Choose a
            license that matches your use case and own the code forever.
          </motion.p>
        </div>
      </section>

      {/* Pricing Cards */}
      <section className="py-16 relative">
        <div className="section-divider" />
        <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-12">
          <motion.div
            variants={stagger}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            className="grid md:grid-cols-2 gap-6 max-w-3xl mx-auto"
          >
            {/* Regular */}
            <motion.div variants={scaleIn} className="rounded-[20px]">
              <div className="glass-card rounded-[20px] p-8 h-full flex flex-col">
                <div className="w-12 h-12 rounded-xl bg-brand-500/15 flex items-center justify-center mb-5">
                  <Package className="w-6 h-6 text-brand-300" />
                </div>
                <h3 className="text-xl font-bold text-white mb-2">
                  Regular License
                </h3>
                <p className="text-sm text-white/60 leading-relaxed mb-6">
                  For a single end product where end users are{" "}
                  <strong className="text-white/70">not</strong> charged for
                  access. Ideal for internal tools, company portals, or personal
                  learning projects.
                </p>
                <div className="mb-6">
                  <span className="text-2xl font-extrabold text-white">
                    Contact for Pricing
                  </span>
                </div>
                <ul className="space-y-3 mb-8 flex-1">
                  {[
                    "Full ATS + HRMS source code",
                    "All database models & migrations",
                    "AI features included",
                    "Updates included",
                    "Use for one project",
                  ].map((item) => (
                    <li
                      key={item}
                      className="flex items-center gap-2.5 text-sm text-white/55"
                    >
                      <Check className="w-4 h-4 text-accent-emerald flex-shrink-0" />
                      {item}
                    </li>
                  ))}
                </ul>
                <a
                  href="/contact"
                  className="btn-secondary w-full justify-center"
                >
                  Get Regular License
                  <ArrowRight className="w-4 h-4" />
                </a>
              </div>
            </motion.div>

            {/* Extended */}
            <motion.div variants={scaleIn} className="rounded-[20px] p-[1px] popular-glow">
              <div className="rounded-[20px] p-8 h-full relative bg-surface-50 border border-brand-500/30 flex flex-col">
                <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-4 py-1 rounded-full bg-gradient-to-r from-brand-500 to-accent-cyan text-xs font-bold text-white whitespace-nowrap">
                  For SaaS Products
                </div>
                <div className="w-12 h-12 rounded-xl bg-accent-cyan/15 flex items-center justify-center mb-5">
                  <Rocket className="w-6 h-6 text-accent-cyan" />
                </div>
                <h3 className="text-xl font-bold text-white mb-2">
                  Extended License
                </h3>
                <p className="text-sm text-white/50 leading-relaxed mb-6">
                  For a single SaaS product where end users{" "}
                  <strong className="text-white/80">are</strong> charged for
                  access. Ideal for launching your own HR platform or
                  multi-tenant service.
                </p>
                <div className="mb-6">
                  <span className="text-2xl font-extrabold text-white">
                    Contact for Pricing
                  </span>
                </div>
                <ul className="space-y-3 mb-8 flex-1">
                  {[
                    "Everything in Regular License",
                    "Charge end-users for access",
                    "SaaS / subscription model allowed",
                    "Multi-tenant deployment",
                    "White-label & rebrand permitted",
                  ].map((item) => (
                    <li
                      key={item}
                      className="flex items-center gap-2.5 text-sm text-white/65"
                    >
                      <Check className="w-4 h-4 text-accent-emerald flex-shrink-0" />
                      {item}
                    </li>
                  ))}
                </ul>
                <a
                  href="/contact"
                  className="btn-primary w-full justify-center"
                >
                  Get Extended License
                  <ArrowRight className="w-4 h-4" />
                </a>
              </div>
            </motion.div>
          </motion.div>
        </div>
      </section>

      {/* Comparison Table */}
      <section className="py-16 relative">
        <div className="max-w-5xl mx-auto px-4 sm:px-6">
          <motion.div
            variants={fadeUp}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
          >
            <h2 className="text-xl sm:text-2xl font-bold text-white text-center mb-8">
              Detailed License Comparison
            </h2>
            <div className="glass-card rounded-2xl overflow-hidden overflow-x-auto">
              <table className="license-table">
                <thead>
                  <tr className="border-b border-white/10">
                    <th className="!text-white/50 !font-semibold !text-xs">
                      What&apos;s Included
                    </th>
                    <th className="!text-brand-300 !text-xs">Regular</th>
                    <th className="!text-accent-cyan !text-xs">Extended</th>
                  </tr>
                </thead>
                <tbody>
                  {comparisonRows.map((row) => (
                    <tr key={row.feature}>
                      <td className="text-white/60">{row.feature}</td>
                      <td>
                        {row.regular ? (
                          <Check className="w-4 h-4 text-accent-emerald mx-auto" />
                        ) : (
                          <Minus className="w-4 h-4 text-white/20 mx-auto" />
                        )}
                      </td>
                      <td>
                        {row.extended ? (
                          <Check className="w-4 h-4 text-accent-emerald mx-auto" />
                        ) : (
                          <Minus className="w-4 h-4 text-white/20 mx-auto" />
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </motion.div>
        </div>
      </section>

      {/* FAQ / Trust */}
      <section className="py-16 relative">
        <div className="section-divider" />
        <div className="max-w-4xl mx-auto px-4 sm:px-6 pt-12">
          <motion.div
            variants={fadeUp}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            className="text-center mb-12"
          >
            <h2 className="text-2xl sm:text-3xl font-extrabold text-white mb-4">
              Common Questions About Pricing
            </h2>
            <p className="text-base text-white/60 max-w-xl mx-auto">
              Straight answers. No surprises.
            </p>
          </motion.div>

          <motion.div
            variants={stagger}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            className="grid sm:grid-cols-2 gap-5"
          >
            {[
              {
                q: "How is pricing determined?",
                a: "Pricing is set by the marketplace where the product is listed. Contact us for current rates and any active promotions.",
              },
              {
                q: "Can I upgrade from Regular to Extended?",
                a: "Yes. Contact us and we will provide an upgrade path where you only pay the difference.",
              },
              {
                q: "What does 'one end product' mean?",
                a: "One deployed instance or branded application. You can modify the code freely, but reselling the raw source requires Extended.",
              },
              {
                q: "Do you offer refunds?",
                a: "Due to the nature of source code, we do not offer refunds. Please explore the live demo thoroughly before purchasing.",
              },
              {
                q: "Are there per-seat charges?",
                a: "No. The license covers unlimited users within your single end product. You control your infrastructure costs.",
              },
              {
                q: "What about installation support?",
                a: "Documentation is comprehensive. For hands-on help, we offer a paid onboarding package — contact us for details.",
              },
            ].map((faq, i) => (
              <motion.div
                key={faq.q}
                variants={fadeUp}
                custom={i}
                className="glass-card rounded-2xl p-6 text-left"
              >
                <div className="flex items-start gap-3 mb-2">
                  <HelpCircle className="w-4 h-4 text-brand-400 flex-shrink-0 mt-0.5" />
                  <h3 className="text-sm font-bold text-white/80">{faq.q}</h3>
                </div>
                <p className="text-xs text-white/60 leading-relaxed pl-7">
                  {faq.a}
                </p>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* Security note */}
      <section className="py-16 relative">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 text-center">
          <motion.div
            variants={fadeUp}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
          >
            <div className="inline-flex items-center gap-3 glass rounded-full px-4 sm:px-6 py-3">
              <Shield className="w-5 h-5 text-accent-emerald flex-shrink-0" />
              <span className="text-xs sm:text-sm text-white/60">
                <strong className="text-white/80">Available on marketplace</strong>{" "}
                — download instantly after purchase.
              </span>
            </div>
          </motion.div>
        </div>
      </section>

      <Footer />
    </main>
  );
}
