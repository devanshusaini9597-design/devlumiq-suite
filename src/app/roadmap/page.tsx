"use client";

import { useLandingLocale } from '@/components/providers/LandingLocaleProvider';
import { motion } from "framer-motion";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import {
  Sparkles,
  CheckCircle2,
  Clock,
  Circle,
  Zap,
  ArrowRight,
  GitBranch,
  Calendar,
  Users,
  Briefcase,
  Building2,
  Globe,
  Smartphone,
  BarChart3,
  Shield,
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

const quarters = [
  {
    quarter: "Q2 2025",
    status: "completed",
    items: [
      {
        icon: Shield,
        title: "Security Hardening",
        desc: "CSRF protection, Redis rate limiting, session token versioning, CSP headers.",
        done: true,
      },
      {
        icon: Zap,
        title: "AI Feature Expansion",
        desc: "Resume parsing, candidate ranking, screening, JD generation, and email drafting with fallbacks.",
        done: true,
      },
      {
        icon: Globe,
        title: "i18n Completion",
        desc: "Full UI translation for 10 languages with RTL support for Arabic.",
        done: true,
      },
      {
        icon: Briefcase,
        title: "Chrome Extension v1",
        desc: "LinkedIn profile import with name, title, company, and URL extraction.",
        done: true,
      },
    ],
  },
  {
    quarter: "Q3 2025",
    status: "in-progress",
    items: [
      {
        icon: Users,
        title: "Employee Self-Service Portal",
        desc: "Employees can view payslips, request leaves, update tax declarations, and mark attendance.",
        done: false,
      },
      {
        icon: BarChart3,
        title: "Advanced Analytics v2",
        desc: "Predictive attrition models, hiring funnel conversion rates, and custom report builder.",
        done: false,
      },
      {
        icon: Smartphone,
        title: "PWA Support",
        desc: "Install the HRMS as a progressive web app with offline access to core features.",
        done: false,
      },
      {
        icon: Building2,
        title: "Multi-Company Dashboard",
        desc: "Admin dashboard to manage multiple tenant companies from a single super-admin interface.",
        done: false,
      },
    ],
  },
  {
    quarter: "Q4 2025",
    status: "planned",
    items: [
      {
        icon: Globe,
        title: "Job Board Auto-Posting",
        desc: "Publish jobs to Indeed, LinkedIn, and Naukri automatically via API integrations.",
        done: false,
      },
      {
        icon: Calendar,
        title: "Calendar Sync",
        desc: "Two-way sync with Google Calendar and Microsoft Outlook for interviews and leave blocks.",
        done: false,
      },
      {
        icon: Briefcase,
        title: "Referral Program Module",
        desc: "Employee referral tracking with bonus calculation and leaderboard.",
        done: false,
      },
      {
        icon: Shield,
        title: "SOC 2 Compliance Kit",
        desc: "Documentation, audit logs, and policy templates to help you achieve SOC 2 Type I.",
        done: false,
      },
    ],
  },
  {
    quarter: "2026",
    status: "planned",
    items: [
      {
        icon: Smartphone,
        title: "Native Mobile Apps",
        desc: "React Native companion apps for iOS and Android with push notifications.",
        done: false,
      },
      {
        icon: BarChart3,
        title: "BI Connector",
        desc: "Direct connection to Metabase, Tableau, and Power BI with pre-built dashboards.",
        done: false,
      },
      {
        icon: Users,
        title: "Video Interviews",
        desc: "Built-in video interviewing with recording, AI transcription, and sentiment analysis.",
        done: false,
      },
      {
        icon: Globe,
        title: "5 More Languages",
        desc: "Korean, Vietnamese, Turkish, Italian, and Dutch translation packs.",
        done: false,
      },
    ],
  },
];

export default function RoadmapPage() {
  const { t } = useLandingLocale();
  return (
    <main className="relative">
      <Navbar />

      {/* Hero */}
      <section className="relative min-h-[50vh] flex items-center justify-center overflow-hidden pt-24 pb-12">
        <div className="absolute inset-0 bg-hero-glow" />
        <div className="absolute top-1/4 right-1/4 w-[500px] h-[500px] rounded-full bg-accent-cyan/8 blur-[100px]" />

        <div className="relative z-10 max-w-4xl mx-auto px-4 sm:px-6 text-center">
          <motion.div
            variants={fadeUp}
            initial="hidden"
            animate="visible"
            custom={0}
            className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full glass-strong mb-8"
          >
            <GitBranch className="w-4 h-4 text-accent-cyan" />
            <span className="text-xs font-semibold tracking-wide text-white/80 uppercase">
              Public Roadmap
            </span>
          </motion.div>

          <motion.h1
            variants={fadeUp}
            initial="hidden"
            animate="visible"
            custom={1}
            className="text-4xl sm:text-5xl md:text-6xl font-extrabold tracking-tight leading-[1.1] mb-6"
          >
            <span className="text-white">Where We Are</span>
            <br />
            <span className="gradient-text">Where We&apos;re Going.</span>
          </motion.h1>

          <motion.p
            variants={fadeUp}
            initial="hidden"
            animate="visible"
            custom={2}
            className="max-w-2xl mx-auto text-base sm:text-lg md:text-xl text-white/50 leading-relaxed"
          >
            This roadmap is our public commitment. Everything marked completed is
            live in the current release. Everything planned is actively being
            researched or developed.
          </motion.p>
        </div>
      </section>

      {/* Timeline */}
      <section className="py-16 relative">
        <div className="section-divider" />
        <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-12">
          <div className="space-y-16">
            {quarters.map((q, qi) => (
              <motion.div
                key={q.quarter}
                variants={fadeUp}
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true }}
                custom={qi}
              >
                {/* Quarter header */}
                <div className="flex items-center gap-4 mb-8">
                  <div
                    className={`w-3 h-3 rounded-full flex-shrink-0 ${
                      q.status === "completed"
                        ? "bg-accent-emerald"
                        : q.status === "in-progress"
                        ? "bg-accent-amber animate-pulse"
                        : "bg-white/20"
                    }`}
                  />
                  <h2 className="text-2xl font-bold text-white">{q.quarter}</h2>
                  <span
                    className={`text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full ${
                      q.status === "completed"
                        ? "bg-accent-emerald/15 text-accent-emerald"
                        : q.status === "in-progress"
                        ? "bg-accent-amber/15 text-accent-amber"
                        : "bg-white/10 text-white/40"
                    }`}
                  >
                    {q.status === "completed"
                      ? "Shipped"
                      : q.status === "in-progress"
                      ? "In Progress"
                      : "Planned"}
                  </span>
                </div>

                {/* Items grid */}
                <div className="grid sm:grid-cols-2 gap-4">
                  {q.items.map((item, ii) => {
                    const Icon = item.icon;
                    return (
                      <motion.div
                        key={item.title}
                        variants={fadeUp}
                        custom={ii}
                        className="glass-card rounded-2xl p-6 flex items-start gap-4"
                      >
                        <div
                          className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${
                            item.done
                              ? "bg-accent-emerald/15"
                              : "bg-white/5"
                          }`}
                        >
                          <Icon
                            className={`w-5 h-5 ${
                              item.done ? "text-accent-emerald" : "text-white/55"
                            }`}
                          />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <h3 className="text-sm font-bold text-white">
                              {item.title}
                            </h3>
                            {item.done && (
                              <CheckCircle2 className="w-3.5 h-3.5 text-accent-emerald flex-shrink-0" />
                            )}
                          </div>
                          <p className="text-xs text-white/40 leading-relaxed">
                            {item.desc}
                          </p>
                        </div>
                      </motion.div>
                    );
                  })}
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Contribute */}
      <section className="py-16 relative">
        <div className="section-divider" />
        <div className="max-w-4xl mx-auto px-4 sm:px-6 pt-12 text-center">
          <motion.div
            variants={fadeUp}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
          >
            <div className="glass-card rounded-2xl p-8 md:p-12">
              <Sparkles className="w-8 h-8 text-accent-cyan mx-auto mb-4" />
              <h2 className="text-2xl sm:text-3xl font-extrabold text-white mb-4">
                Shape the Future
              </h2>
              <p className="text-sm sm:text-base text-white/40 max-w-lg mx-auto mb-8">
                Have a feature request or want to vote on what we build next?
                Send us a message.
              </p>
              <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
                <a
                  href="/contact"
                  className="btn-primary"
                >
                  <Zap className="w-5 h-5" />
                  Submit Idea
                </a>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      <Footer />
    </main>
  );
}
