"use client";

import { useLandingLocale } from '@/components/providers/LandingLocaleProvider';
import { motion } from "framer-motion";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import {
  Sparkles,
  BookOpen,
  Rocket,
  Code2,
  Database,
  Shield,
  Globe,
  Zap,
  ArrowRight,
  FileText,
  Wrench,
  Layers,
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

const guides = [
  {
    icon: Rocket,
    title: "Quick Start",
    desc: "Get both ATS and HRMS running locally in under 15 minutes with the automated setup script.",
    links: [
      { label: "One-Command Setup", href: "/docs", isExternal: false },
      { label: "Environment Variables", href: "/docs", isExternal: false },
      { label: "Seeding Demo Data", href: "/docs", isExternal: false },
    ],
    color: "text-accent-cyan",
    bg: "bg-accent-cyan/15",
  },
  {
    icon: Database,
    title: "Database & Schema",
    desc: "Prisma schema reference, migration workflows, seed scripts, and multi-tenant data model explained.",
    links: [
      { label: "Schema Overview", href: "/docs", isExternal: false },
      { label: "Multi-Tenant Design", href: "/docs", isExternal: false },
      { label: "Migration Guide", href: "/docs", isExternal: false },
    ],
    color: "text-brand-300",
    bg: "bg-brand-500/15",
  },
  {
    icon: Code2,
    title: "API Reference",
    desc: "REST endpoint documentation for candidates, jobs, employees, payroll, leaves, and authentication.",
    links: [
      { label: "ATS API Endpoints", href: "/docs", isExternal: false },
      { label: "HRMS API Endpoints", href: "/docs", isExternal: false },
      { label: "Webhook Signatures", href: "/docs", isExternal: false },
    ],
    color: "text-accent-pink",
    bg: "bg-accent-pink/15",
  },
  {
    icon: Shield,
    title: "Security & Auth",
    desc: "Session auth, RBAC middleware, rate limiting, CSP headers, and multi-tenant isolation patterns.",
    links: [
      { label: "Authentication Flow", href: "/docs", isExternal: false },
      { label: "Role-Based Access", href: "/docs", isExternal: false },
      { label: "Deployment Hardening", href: "/docs", isExternal: false },
    ],
    color: "text-accent-emerald",
    bg: "bg-accent-emerald/15",
  },
  {
    icon: Globe,
    title: "Internationalization",
    desc: "How to add new languages, translate UI strings, and configure RTL layouts for Arabic and Hebrew.",
    links: [
      { label: "i18n File Structure", href: "/docs", isExternal: false },
      { label: "Adding a Language", href: "/docs", isExternal: false },
      { label: "RTL Support", href: "/docs", isExternal: false },
    ],
    color: "text-accent-amber",
    bg: "bg-accent-amber/15",
  },
  {
    icon: Wrench,
    title: "Customization",
    desc: "Brand theming, feature toggles, custom pipelines, and extending the Prisma schema for your needs.",
    links: [
      { label: "Theming & Colors", href: "/docs", isExternal: false },
      { label: "Feature Flags", href: "/docs", isExternal: false },
      { label: "Extending Models", href: "/docs", isExternal: false },
    ],
    color: "text-accent-teal",
    bg: "bg-accent-teal/15",
  },
];

const quickLinks = [
  { icon: FileText, label: "README", desc: "Project overview and structure", href: "/docs" },
  { icon: Layers, label: "Changelog", desc: "Version history and releases", href: "/changelog" },
  { icon: Zap, label: "Roadmap", desc: "Upcoming features and timeline", href: "/roadmap" },
];

export default function DocsPage() {
  const { t } = useLandingLocale();
  return (
    <main className="relative">
      <Navbar />

      {/* Hero */}
      <section className="relative min-h-[50vh] flex items-center justify-center overflow-hidden pt-24 pb-12">
        <div className="absolute inset-0 bg-hero-glow" />
        <div className="absolute top-1/4 right-1/4 w-[400px] h-[400px] rounded-full bg-accent-cyan/8 blur-[100px]" />

        <div className="relative z-10 max-w-3xl mx-auto px-4 sm:px-6 text-center">
          <motion.div
            variants={fadeUp}
            initial="hidden"
            animate="visible"
            custom={0}
            className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full glass-strong mb-8"
          >
            <BookOpen className="w-4 h-4 text-accent-cyan" />
            <span className="text-xs font-semibold tracking-wide text-white/80 uppercase">
              Documentation
            </span>
          </motion.div>

          <motion.h1
            variants={fadeUp}
            initial="hidden"
            animate="visible"
            custom={1}
            className="text-4xl sm:text-5xl md:text-6xl font-extrabold tracking-tight leading-[1.1] mb-6"
          >
            <span className="text-white">Everything You Need</span>
            <br />
            <span className="gradient-text">to Ship Fast</span>
          </motion.h1>

          <motion.p
            variants={fadeUp}
            initial="hidden"
            animate="visible"
            custom={2}
            className="max-w-xl mx-auto text-base sm:text-lg text-white/50 leading-relaxed"
          >
            Comprehensive guides for setup, deployment, API integration, and
            customization. Built for developers who value their time.
          </motion.p>
        </div>
      </section>

      {/* Quick links bar */}
      <section className="py-10 relative">
        <div className="max-w-5xl mx-auto px-4 sm:px-6">
          <motion.div
            variants={stagger}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            className="grid grid-cols-2 md:grid-cols-4 gap-3"
          >
            {quickLinks.map((link, i) => {
              const Icon = link.icon;
              const isExternal = link.href.startsWith("http");
              return (
                <motion.a
                  key={link.label}
                  variants={fadeUp}
                  custom={i}
                  href={link.href}
                  target={isExternal ? "_blank" : undefined}
                  rel={isExternal ? "noopener noreferrer" : undefined}
                  className="glass-card rounded-xl p-4 hover:border-brand-500/30 transition-colors group"
                >
                  <Icon className="w-5 h-5 text-brand-300 mb-2 group-hover:text-brand-200 transition-colors" />
                  <p className="text-sm font-semibold text-white mb-0.5">{link.label}</p>
                  <p className="text-[11px] text-white/60">{link.desc}</p>
                </motion.a>
              );
            })}
          </motion.div>
        </div>
      </section>

      {/* Guides grid */}
      <section className="py-16 relative">
        <div className="section-divider" />
        <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-12">
          <motion.div
            variants={fadeUp}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            className="text-center mb-12"
          >
            <h2 className="text-2xl sm:text-3xl font-extrabold text-white mb-3">
              Developer <span className="gradient-text">Guides</span>
            </h2>
            <p className="text-base text-white/60 max-w-xl mx-auto">
              Step-by-step documentation for every part of the platform.
            </p>
          </motion.div>

          <motion.div
            variants={stagger}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: "-50px" }}
            className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5"
          >
            {guides.map((guide, i) => {
              const Icon = guide.icon;
              return (
                <motion.div
                  key={guide.title}
                  variants={fadeUp}
                  custom={i}
                  className="glass-card bento-glow rounded-2xl p-6 flex flex-col"
                >
                  <div className={`w-11 h-11 rounded-xl ${guide.bg} flex items-center justify-center mb-4`}>
                    <Icon className={`w-5 h-5 ${guide.color}`} />
                  </div>
                  <h3 className="text-sm font-bold text-white mb-2">{guide.title}</h3>
                  <p className="text-xs text-white/60 leading-relaxed mb-5 flex-1">
                    {guide.desc}
                  </p>
                  <div className="space-y-2">
                    {guide.links.map((link) => (
                      <a
                        key={link.label}
                        href={link.href}
                        target={link.isExternal ? "_blank" : undefined}
                        rel={link.isExternal ? "noopener noreferrer" : undefined}
                        className="flex items-center gap-2 text-xs text-brand-300 hover:text-brand-200 transition-colors group/link"
                      >
                        <ArrowRight className="w-3 h-3 transition-transform group-hover/link:translate-x-0.5" />
                        {link.label}
                      </a>
                    ))}
                  </div>
                </motion.div>
              );
            })}
          </motion.div>
        </div>
      </section>

      {/* Support CTA */}
      <section className="py-16 relative">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 text-center">
          <motion.div
            variants={fadeUp}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            className="glass-card rounded-2xl p-8 md:p-12"
          >
            <Sparkles className="w-8 h-8 text-accent-cyan mx-auto mb-4" />
            <h2 className="text-2xl sm:text-3xl font-extrabold text-white mb-4">
              Can't Find What You Need?
            </h2>
            <p className="text-sm sm:text-base text-white/60 max-w-lg mx-auto mb-8">
              Our team responds to every support request via email.
              For priority support, Extended license holders get direct email access.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
              <a href="/contact" className="btn-primary">
                Contact Support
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
