"use client";

import { useLandingLocale } from '@/components/providers/LandingLocaleProvider';
import { motion } from "framer-motion";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import {
  Layers,
  Target,
  Code2,
  Users,
  Zap,
  Globe,
  Shield,
  Sparkles,
  ArrowRight,
  Check,
  Heart,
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

const values = [
  {
    icon: Code2,
    title: "Code Quality First",
    desc: "Every line is written to be read, maintained, and extended. Strict TypeScript, clean Prisma schemas, and zero obfuscation.",
  },
  {
    icon: Shield,
    title: "Security by Design",
    desc: "Auth, rate limiting, CSRF, CSP, and multi-tenancy are not plugins — they are foundational architectural decisions.",
  },
  {
    icon: Zap,
    title: "Ship Faster",
    desc: "One-command setup, pre-seeded demo data, and comprehensive documentation mean you go from download to deployed in hours.",
  },
  {
    icon: Heart,
    title: "Developer Experience",
    desc: "We dogfood our own stack. If it frustrates us, we fix it. That is why the setup script exists and the docs are thorough.",
  },
];

export default function AboutPage() {
  const { t } = useLandingLocale();
  return (
    <main className="relative">
      <Navbar />

      {/* Hero */}
      <section className="relative min-h-[60vh] flex items-center justify-center overflow-hidden pt-24 pb-16">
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
              About DevLumiq Suite
            </span>
          </motion.div>

          <motion.h1
            variants={fadeUp}
            initial="hidden"
            animate="visible"
            custom={1}
            className="text-4xl sm:text-5xl md:text-6xl font-extrabold tracking-tight leading-[1.1] mb-6"
          >
            <span className="text-white">Built by Developers,</span>
            <br />
            <span className="gradient-text">For Developers.</span>
          </motion.h1>

          <motion.p
            variants={fadeUp}
            initial="hidden"
            animate="visible"
            custom={2}
            className="max-w-2xl mx-auto text-base sm:text-lg md:text-xl text-white/50 leading-relaxed"
          >
            DevLumiq Suite started as a single question: why is every HR SaaS either a
            black box or a half-baked tutorial project? We built the middle
            ground — a production-ready, fully source-included platform you can
            actually own, customize, and deploy.
          </motion.p>
        </div>
      </section>

      {/* Mission */}
      <section className="py-20 relative">
        <div className="section-divider" />
        <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-16">
          <div className="grid md:grid-cols-2 gap-12 items-center">
            <motion.div
              variants={fadeUp}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true }}
            >
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full glass-strong mb-5">
                <Target className="w-3.5 h-3.5 text-brand-300" />
                <span className="text-[11px] font-semibold tracking-widest text-white/60 uppercase">
                  Our Mission
                </span>
              </div>
              <h2 className="text-3xl sm:text-4xl font-extrabold text-white mb-5">
                Own Your{" "}
                <span className="gradient-text">Infrastructure</span>
              </h2>
              <p className="text-base text-white/45 leading-relaxed mb-6">
                We believe HR and recruitment software should not be a recurring
                tax on your business. You should own the code, own the data, and
                own the roadmap. DevLumiq Suite gives you a head start — not a handcuff.
              </p>
              <ul className="space-y-3">
                {[
                  "Full TypeScript source code with no obfuscation",
                  "PostgreSQL + Prisma — no proprietary database lock-in",
                  "Self-host on Vercel, Netlify, AWS, or your own VPS",
                  "One-time license with updates included",
                  "Clean architecture that your team can extend",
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
            </motion.div>

            <motion.div
              variants={fadeUp}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true }}
              custom={1}
              className="glass-card rounded-2xl p-6 md:p-8"
            >
              <div className="grid grid-cols-2 gap-4">
                {[
                  { label: "Apps", value: "2", sub: "ATS + HRMS" },
                  { label: "Models", value: "Many", sub: "Prisma schemas" },
                  { label: "APIs", value: "Many", sub: "REST endpoints" },
                  { label: "Languages", value: "Multiple", sub: "i18n ready" },
                ].map((stat) => (
                  <div
                    key={stat.label}
                    className="glass rounded-xl p-4 text-center"
                  >
                    <p className="text-2xl md:text-3xl font-extrabold gradient-text mb-1">
                      {stat.value}
                    </p>
                    <p className="text-xs font-semibold text-white/60">
                      {stat.label}
                    </p>
                    <p className="text-[10px] text-white/55">{stat.sub}</p>
                  </div>
                ))}
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Values */}
      <section className="py-20 relative">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <motion.div
            variants={fadeUp}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            className="text-center mb-14"
          >
            <h2 className="text-3xl sm:text-4xl font-extrabold text-white mb-5">
              What We <span className="gradient-text-warm">Believe In</span>
            </h2>
            <p className="max-w-xl mx-auto text-base text-white/60">
              These principles guide every feature, every schema, and every line
              of documentation.
            </p>
          </motion.div>

          <motion.div
            variants={stagger}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: "-80px" }}
            className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5"
          >
            {values.map((v, i) => {
              const Icon = v.icon;
              return (
                <motion.div
                  key={v.title}
                  variants={fadeUp}
                  custom={i}
                  className="glass-card bento-glow rounded-2xl p-6"
                >
                  <div className="w-11 h-11 rounded-xl bg-brand-500/15 flex items-center justify-center mb-4">
                    <Icon className="w-5 h-5 text-brand-300" />
                  </div>
                  <h3 className="text-sm font-bold text-white mb-2">
                    {v.title}
                  </h3>
                  <p className="text-xs text-white/60 leading-relaxed">
                    {v.desc}
                  </p>
                </motion.div>
              );
            })}
          </motion.div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20 relative">
        <div className="section-divider" />
        <div className="max-w-4xl mx-auto px-4 sm:px-6 pt-16 text-center">
          <motion.div
            variants={fadeUp}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
          >
            <h2 className="text-3xl sm:text-4xl md:text-5xl font-extrabold text-white mb-6">
              Want to Know{" "}
              <span className="gradient-text">More?</span>
            </h2>
            <p className="max-w-xl mx-auto text-base text-white/60 mb-8">
              Explore the full source, read the API docs, or reach out with
              questions. We are builders too — we reply.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <a href={`${process.env.NEXT_PUBLIC_ATS_URL ?? 'https://ats.workflow.mk'}/register`} target="_blank" rel="noopener noreferrer" className="btn-primary">
                <Zap className="w-5 h-5" />
                Get Started
              </a>
              <a href="/contact" className="btn-secondary">
                Contact Us
                <ArrowRight className="w-4 h-4" />
              </a>
            </div>
          </motion.div>
        </div>
      </section>

      <Footer />
    </main>
  );
}
