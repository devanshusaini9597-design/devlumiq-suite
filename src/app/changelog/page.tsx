"use client";

import { useLandingLocale } from '@/components/providers/LandingLocaleProvider';
import { motion } from "framer-motion";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import { GitBranch, Sparkles, Tag, CheckCircle2 } from "lucide-react";

const fadeUp = {
  hidden: { opacity: 0, y: 40 },
  visible: (i: number = 0) => ({
    opacity: 1, y: 0,
    transition: { duration: 0.6, delay: i * 0.1, ease: [0.25, 0.46, 0.45, 0.94] },
  }),
};

const releases = [
  {
    version: "v2.0.0",
    date: "Current",
    tag: "major",
    items: [
      "CSRF protection with origin validation",
      "Redis-backed rate limiting (in-memory fallback)",
      "API key hashing & session token versioning",
      "Email verification & password reset flows",
      "CSP, HSTS, X-Frame-Options security headers",
      "RBAC with role-based access control and permission guards",
      "AI Resume Parsing / Ranking / Screening / JD Gen / Email Drafting (all with fallbacks)",
      "Checkr, Zapier, Chrome Extension, WhatsApp, DocuSign stubs",
      "S3 / Cloudflare R2 file storage with local fallback",
      "CI/CD pipeline",
    ],
  },
  {
    version: "v1.0.0",
    date: "Original",
    tag: "initial",
    items: [
      "Homepage, Features, Pricing, About, Contact, FAQ, Careers portal",
      "Multi-language i18n support (EN, ES, AR, FR, DE, PT, HI, ZH, JA, RU)",
      "SEO-ready with sitemap, robots.txt, Open Graph",
      "Live stats, candidate CRUD, Kanban pipeline, Jobs management",
      "Calendar, Analytics & Reports, Inbox & Messages",
      "Smart Search, Email Studio, Interview Scoring, Offer Letters",
      "Next.js 15, React 19, TypeScript, Prisma ORM, PostgreSQL",
      "JWT auth with bcrypt and REST API routes",
    ],
  },
];

export default function ChangelogPage() {
  const { t } = useLandingLocale();
  return (
    <main className="relative">
      <Navbar />
      <section className="relative min-h-[45vh] flex items-center justify-center overflow-hidden pt-24 pb-12">
        <div className="absolute inset-0 bg-hero-glow" />
        <div className="absolute top-1/3 left-1/3 w-[500px] h-[500px] rounded-full bg-brand-600/10 blur-[120px]" />
        <div className="relative z-10 max-w-3xl mx-auto px-4 sm:px-6 text-center">
          <motion.div variants={fadeUp} initial="hidden" animate="visible" custom={0} className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full glass-strong mb-8">
            <GitBranch className="w-4 h-4 text-accent-cyan" />
            <span className="text-xs font-semibold tracking-wide text-white/80 uppercase">Changelog</span>
          </motion.div>
          <motion.h1 variants={fadeUp} initial="hidden" animate="visible" custom={1} className="text-4xl sm:text-5xl md:text-6xl font-extrabold tracking-tight leading-[1.1] mb-6">
            <span className="text-white">What&apos;s</span> <span className="gradient-text">New</span>
          </motion.h1>
          <motion.p variants={fadeUp} initial="hidden" animate="visible" custom={2} className="max-w-xl mx-auto text-base sm:text-lg text-white/50 leading-relaxed">
            A transparent record of every security patch, feature addition, and architectural improvement.
          </motion.p>
        </div>
      </section>

      <section className="py-16 relative">
        <div className="section-divider" />
        <div className="max-w-3xl mx-auto px-4 sm:px-6 pt-12 space-y-12">
          {releases.map((rel, ri) => (
            <motion.div key={rel.version} variants={fadeUp} initial="hidden" whileInView="visible" viewport={{ once: true }} custom={ri}>
              <div className="flex items-center gap-3 mb-6">
                <Tag className="w-5 h-5 text-brand-300" />
                <h2 className="text-2xl font-bold text-white">{rel.version}</h2>
                <span className={`text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full ${rel.tag === "major" ? "bg-accent-emerald/15 text-accent-emerald" : "bg-white/10 text-white/50"}`}>{rel.date}</span>
              </div>
              <div className="glass-card rounded-2xl p-6 md:p-8 space-y-3">
                {rel.items.map((item) => (
                  <div key={item} className="flex items-start gap-3 text-sm text-white/55">
                    <CheckCircle2 className="w-4 h-4 text-accent-emerald flex-shrink-0 mt-0.5" />
                    {item}
                  </div>
                ))}
              </div>
            </motion.div>
          ))}
        </div>
      </section>

      <section className="py-16 relative">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 text-center">
          <motion.div variants={fadeUp} initial="hidden" whileInView="visible" viewport={{ once: true }}>
            <div className="glass rounded-2xl p-8">
              <Sparkles className="w-8 h-8 text-accent-cyan mx-auto mb-4" />
              <h3 className="text-xl font-bold text-white mb-2">Updates Included</h3>
              <p className="text-sm text-white/40 max-w-md mx-auto">
                Both Regular and Extended licenses include updates for the current major version.
              </p>
            </div>
          </motion.div>
        </div>
      </section>

      <Footer />
    </main>
  );
}
