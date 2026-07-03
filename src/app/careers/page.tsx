"use client";

import { useLandingLocale } from '@/components/providers/LandingLocaleProvider';
import { motion } from "framer-motion";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import {
  Sparkles,
  MapPin,
  Briefcase,
  Clock,
  DollarSign,
  CheckCircle2,
  ArrowRight,
  Users,
  Zap,
  Globe,
  Heart,
  Laptop,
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

const openings: { title: string; team: string; location: string; type: string; salary: string; description: string; requirements: string[]; niceToHave: string[] }[] = [
  {
    title: "Open Source Contributor",
    team: "Community",
    location: "Remote (Global)",
    type: "Volunteer / Paid Bounty",
    salary: "Bounty-based",
    description:
      "Contribute to the DevLumiq Suite codebase. We periodically post paid bounties for bug fixes, feature implementations, and documentation improvements.",
    requirements: [
      "Solid TypeScript and React knowledge",
      "Familiarity with Next.js App Router",
      "Ability to write clean, documented code",
      "Active open-source profile",
    ],
    niceToHave: [
      "Prisma ORM experience",
      "Previous open source contributions",
      "HR/recruitment domain knowledge",
    ],
  },
];

const perks = [
  { icon: Zap, title: "Real Impact", desc: "Your code ships to production and helps real companies hire and manage people." },
  { icon: Globe, title: "Remote Forever", desc: "Contribute from anywhere with reliable internet." },
  { icon: Heart, title: "Open Source", desc: "Work on a public codebase. Build your portfolio with verifiable contributions." },
  { icon: Laptop, title: "Skill Growth", desc: "Deep exposure to Next.js 15, Prisma, PostgreSQL, and multi-tenant architecture." },
  { icon: Users, title: "Community", desc: "Join discussions with other developers building on DevLumiq Suite." },
  { icon: Clock, title: "Flexible Commitment", desc: "Contribute at your own pace. No mandatory schedules." },
];

export default function CareersPage() {
  const { t } = useLandingLocale();
  return (
    <main className="relative">
      <Navbar />

      {/* Hero */}
      <section className="relative min-h-[55vh] flex items-center justify-center overflow-hidden pt-24 pb-16">
        <div className="absolute inset-0 bg-hero-glow" />
        <div className="absolute top-1/4 left-1/4 w-[500px] h-[500px] rounded-full bg-brand-600/10 blur-[120px]" />

        <div className="relative z-10 max-w-4xl mx-auto px-6 text-center">
          <motion.div
            variants={fadeUp}
            initial="hidden"
            animate="visible"
            custom={0}
            className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full glass-strong mb-8"
          >
            <Sparkles className="w-4 h-4 text-accent-cyan" />
            <span className="text-xs font-semibold tracking-wide text-white/80 uppercase">
              Join the Team
            </span>
          </motion.div>

          <motion.h1
            variants={fadeUp}
            initial="hidden"
            animate="visible"
            custom={1}
            className="text-4xl sm:text-5xl md:text-6xl font-extrabold tracking-tight leading-[1.1] mb-6"
          >
            <span className="text-white">Build the Future of</span>
            <br />
            <span className="gradient-text">HR Technology</span>
          </motion.h1>

          <motion.p
            variants={fadeUp}
            initial="hidden"
            animate="visible"
            custom={2}
            className="max-w-2xl mx-auto text-base sm:text-lg md:text-xl text-white/70 leading-relaxed"
          >
            We're a small, distributed team building tools that power thousands of
            hiring decisions and payroll runs. If you care about code quality and
            real impact, you'll fit right in.
          </motion.p>
        </div>
      </section>

      {/* Perks */}
      <section className="py-16 relative">
        <div className="section-divider" />
        <div className="max-w-6xl mx-auto px-6 pt-12">
          <motion.div
            variants={fadeUp}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            className="text-center mb-12"
          >
            <h2 className="text-2xl sm:text-3xl font-extrabold text-white mb-3">
              How We <span className="gradient-text-warm">Work</span>
            </h2>
            <p className="text-base text-white/60 max-w-xl mx-auto">
              Principles that guide how we build, communicate, and ship.
            </p>
          </motion.div>

          <motion.div
            variants={stagger}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: "-50px" }}
            className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4"
          >
            {perks.map((perk, i) => {
              const Icon = perk.icon;
              return (
                <motion.div
                  key={perk.title}
                  variants={fadeUp}
                  custom={i}
                  className="glass-card bento-glow rounded-2xl p-5"
                >
                  <Icon className="w-5 h-5 text-brand-300 mb-3" />
                  <h3 className="text-sm font-bold text-white mb-1">{perk.title}</h3>
                  <p className="text-xs text-white/60 leading-relaxed">{perk.desc}</p>
                </motion.div>
              );
            })}
          </motion.div>
        </div>
      </section>

      {/* Openings */}
      <section className="py-16 relative">
        <div className="max-w-5xl mx-auto px-4 sm:px-6">
          <motion.div
            variants={fadeUp}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            className="text-center mb-12"
          >
            <h2 className="text-2xl sm:text-3xl font-extrabold text-white mb-3">
              Contribute to <span className="gradient-text">DevLumiq Suite</span>
            </h2>
            <p className="text-base text-white/60 max-w-xl mx-auto">
              No full-time openings right now. We post paid bounties and welcome open source contributions.
            </p>
          </motion.div>

          <motion.div
            variants={stagger}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            className="space-y-5"
          >
            {openings.map((job, i) => (
              <motion.div
                key={job.title}
                variants={fadeUp}
                custom={i}
                className="glass-card rounded-2xl overflow-hidden"
              >
                <div className="p-5 sm:p-6">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <Briefcase className="w-3.5 h-3.5 text-brand-400 flex-shrink-0" />
                        <span className="text-[11px] font-semibold text-white/70 uppercase tracking-wider">
                          {job.team}
                        </span>
                      </div>
                      <h3 className="text-lg font-bold text-white">{job.title}</h3>
                    </div>
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full glass text-[11px] text-white/70 font-medium self-start flex-shrink-0">
                      <Clock className="w-3 h-3 flex-shrink-0" />
                      {job.type}
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-3 mb-4 text-xs text-white/60">
                    <span className="flex items-center gap-1">
                      <MapPin className="w-3 h-3 flex-shrink-0" /> {job.location}
                    </span>
                    <span className="flex items-center gap-1">
                      <DollarSign className="w-3 h-3 flex-shrink-0" /> {job.salary}
                    </span>
                  </div>

                  <p className="text-sm text-white/70 leading-relaxed mb-5">{job.description}</p>

                  <div className="grid sm:grid-cols-2 gap-5 mb-5">
                    <div>
                      <p className="text-[10px] uppercase tracking-wider text-white/55 font-semibold mb-2">
                        Requirements
                      </p>
                      <ul className="space-y-1.5">
                        {job.requirements.map((r) => (
                          <li key={r} className="flex items-start gap-2 text-xs text-white/70">
                            <CheckCircle2 className="w-3 h-3 text-accent-emerald flex-shrink-0 mt-0.5" />
                            {r}
                          </li>
                        ))}
                      </ul>
                    </div>
                    <div>
                      <p className="text-[10px] uppercase tracking-wider text-white/55 font-semibold mb-2">
                        Nice to Have
                      </p>
                      <ul className="space-y-1.5">
                        {job.niceToHave.map((r) => (
                          <li key={r} className="flex items-start gap-2 text-xs text-white/70">
                            <CheckCircle2 className="w-3 h-3 text-accent-cyan flex-shrink-0 mt-0.5" />
                            {r}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  <a
                    href="/contact"
                    className="btn-secondary !py-2.5 !px-5 !text-sm"
                  >
                    Get in Touch
                    <ArrowRight className="w-4 h-4" />
                  </a>
                </div>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      <Footer />
    </main>
  );
}
