"use client";

import { useLandingLocale } from '@/components/providers/LandingLocaleProvider';
import { motion } from "framer-motion";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import {
  Building2,
  Rocket,
  Users,
  Briefcase,
  ArrowUpRight,
  Target,
  Check,
  Sparkles,
  Code2,
  Globe,
  Shield,
  Wrench,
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

/* Honest use case descriptions. No fake companies, metrics, or quotes. */
const useCases = [
  {
    title: "Startup Internal Hiring",
    icon: Rocket,
    tags: ["ATS", "Small Team"],
    problem:
      "Early-stage teams often track candidates in spreadsheets and lose context when multiple people interview. Email threads get buried.",
    whatTheCodeDoes: [
      "Kanban pipeline shows every candidate's current stage",
      "Interview scorecards store structured feedback per role",
      "Automated email templates for scheduling and rejection",
      "Chrome extension imports LinkedIn profiles directly into the pipeline",
    ],
    deployPath: "Deploy the ATS app to Vercel, connect a PostgreSQL database, invite your team. Setup takes under 30 minutes.",
    color: "from-brand-500 to-accent-cyan",
  },
  {
    title: "Mid-Size Company HR Operations",
    icon: Users,
    tags: ["HRMS", "Payroll"],
    problem:
      "Managing attendance, leaves, and payroll across departments with Excel leads to version conflicts and manual errors every month.",
    whatTheCodeDoes: [
      "Shift-based attendance with approval workflows",
      "Leave balance tracking with manager approval chains",
      "Payroll engine with CTC breakdown, tax declarations, and payslip generation",
      "Employee self-service portal for profile and document updates",
    ],
    deployPath: "Deploy the HRMS app, seed demo data, customize pay components for your region, and roll out to managers first.",
    color: "from-accent-cyan to-accent-emerald",
  },
  {
    title: "Staffing Agency Multi-Client",
    icon: Briefcase,
    tags: ["ATS", "Multi-Tenant"],
    problem:
      "Recruitment agencies need separate candidate pools per client but do not want to maintain multiple software instances.",
    whatTheCodeDoes: [
      "Multi-tenant architecture isolates each client's data at the database level",
      "Shared admin dashboard to manage all client pipelines",
      "Custom careers portals per client with their own branding domain",
      "Role-based access so client users only see their own candidates",
    ],
    deployPath: "Enable multi-tenant mode in environment config. Each new client gets their own company workspace automatically.",
    color: "from-accent-emerald to-accent-amber",
  },
  {
    title: "Developer Learning & Freelancing",
    icon: Code2,
    tags: ["Education", "Source Code"],
    problem:
      "Learning full-stack patterns by reading tutorials is slow. Building a real project from scratch takes months before you see results.",
    whatTheCodeDoes: [
      "Production-grade Next.js 15 App Router patterns you can study and modify",
      "Prisma schema design for real-world relational data models",
      "RBAC middleware implementation with JWT session handling",
      "Complete deployment pipeline with Docker, Vercel, and AWS examples",
    ],
    deployPath: "Clone the repo, run the setup script, and start reading the code. Every major pattern is documented in the code comments.",
    color: "from-accent-amber to-brand-500",
  },
];

export default function CaseStudiesPage() {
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
              Use Cases
            </span>
          </motion.div>

          <motion.h1
            variants={fadeUp}
            initial="hidden"
            animate="visible"
            custom={1}
            className="text-4xl sm:text-5xl md:text-6xl font-extrabold tracking-tight leading-[1.1] mb-6"
          >
            <span className="text-white">What You Can</span>
            <br />
            <span className="gradient-text">Build With This</span>
          </motion.h1>

          <motion.p
            variants={fadeUp}
            initial="hidden"
            animate="visible"
            custom={2}
            className="max-w-2xl mx-auto text-base sm:text-lg text-white/60 px-2"
          >
            These are honest descriptions of what the codebase is designed for. No
            fake metrics, no made-up companies — just real capabilities you can verify
            by reading the source.
          </motion.p>
        </div>
      </section>

      {/* Use Cases */}
      <section className="py-16">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <motion.div
            variants={stagger}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            className="space-y-12"
          >
            {useCases.map((uc, i) => {
              const Icon = uc.icon;
              return (
                <motion.article
                  key={uc.title}
                  variants={fadeUp}
                  custom={i}
                  className="glass-card rounded-2xl overflow-hidden"
                >
                  {/* Header */}
                  <div className={`p-6 sm:p-8 bg-gradient-to-r ${uc.color} bg-opacity-5`}>
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div>
                        <div className="flex items-center gap-2 mb-2">
                          <Icon className="w-4 h-4 text-white/60" />
                          <span className="text-xs font-semibold text-white/50 uppercase tracking-wider">
                            Use Case
                          </span>
                        </div>
                        <h2 className="text-xl sm:text-2xl font-bold text-white">{uc.title}</h2>
                        <div className="flex flex-wrap gap-2 mt-2">
                          {uc.tags.map((tag) => (
                            <span key={tag} className="px-2 py-0.5 rounded text-[10px] glass text-white/50 font-medium">
                              {tag}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Content */}
                  <div className="p-6 sm:p-8">
                    <div className="grid lg:grid-cols-2 gap-8">
                      <div>
                        <h3 className="text-sm font-bold text-white/80 mb-3 flex items-center gap-2">
                          <Target className="w-4 h-4 text-accent-rose" />
                          Problem This Solves
                        </h3>
                        <p className="text-sm text-white/45 leading-relaxed mb-6">
                          {uc.problem}
                        </p>

                        <h3 className="text-sm font-bold text-white/80 mb-3 flex items-center gap-2">
                          <Check className="w-4 h-4 text-accent-emerald" />
                          What the Code Provides
                        </h3>
                        <ul className="space-y-2">
                          {uc.whatTheCodeDoes.map((item) => (
                            <li key={item} className="flex items-start gap-2 text-sm text-white/45">
                              <span className="mt-1.5 w-1 h-1 rounded-full bg-brand-400 flex-shrink-0" />
                              {item}
                            </li>
                          ))}
                        </ul>
                      </div>

                      <div>
                        <h3 className="text-sm font-bold text-white/80 mb-3 flex items-center gap-2">
                          <Wrench className="w-4 h-4 text-brand-300" />
                          Deployment Path
                        </h3>
                        <div className="glass rounded-xl p-5 mb-6">
                          <p className="text-sm text-white/50 leading-relaxed">
                            {uc.deployPath}
                          </p>
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                          <div className="glass rounded-xl p-4 text-center">
                            <Shield className="w-4 h-4 text-brand-300 mx-auto mb-2" />
                            <p className="text-xs text-white/50">Source Included</p>
                          </div>
                          <div className="glass rounded-xl p-4 text-center">
                            <Globe className="w-4 h-4 text-accent-cyan mx-auto mb-2" />
                            <p className="text-xs text-white/50">Self-Hosted</p>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </motion.article>
              );
            })}
          </motion.div>
        </div>
      </section>

      {/* Bottom CTA */}
      <section className="py-20">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 text-center">
          <motion.div
            variants={fadeUp}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            className="glass-card rounded-2xl p-10"
          >
            <h2 className="text-2xl sm:text-3xl font-extrabold text-white mb-4">
              Explore the Source
            </h2>
            <p className="text-sm text-white/60 max-w-lg mx-auto mb-6">
              The best way to evaluate if this fits your use case is to clone the
              repository and run it locally. The setup script handles everything.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
              <a href="/docs" className="btn-primary">
                Read Setup Guide
                <ArrowUpRight className="w-4 h-4" />
              </a>
            </div>
          </motion.div>
        </div>
      </section>

      <Footer />
    </main>
  );
}
