"use client";

import { motion } from "framer-motion";
import {
  GitBranch,
  ArrowRight,
  ShieldCheck,
  Cpu,
  Globe,
  Layers,
  CheckCircle2,
} from "lucide-react";

const fadeUp = {
  hidden: { opacity: 0, y: 40 },
  visible: (i: number = 0) => ({
    opacity: 1,
    y: 0,
    transition: { duration: 0.6, delay: i * 0.1, ease: [0.25, 0.46, 0.45, 0.94] },
  }),
};

const releases = [
  {
    version: "v2.0",
    date: "Latest",
    icon: ShieldCheck,
    color: "text-accent-emerald",
    bg: "bg-accent-emerald/15",
    highlights: [
      "CSRF protection with origin validation",
      "Redis-backed rate limiting",
      "API key hashing for secure storage",
      "Session token versioning & instant invalidation",
      "Email verification & password reset flows",
      "Security headers: CSP, HSTS, X-Frame-Options",
    ],
  },
  {
    version: "v2.0 — RBAC",
    date: "Latest",
    icon: Layers,
    color: "text-brand-300",
    bg: "bg-brand-500/15",
    highlights: [
      "Role-based access control with multiple roles",
      "Permission guards on API routes",
      "withPermission() middleware guards",
      "Organization-scoped queries throughout",
    ],
  },
  {
    version: "v2.0 — AI",
    date: "Latest",
    icon: Cpu,
    color: "text-accent-cyan",
    bg: "bg-accent-cyan/15",
    highlights: [
      "AI Resume Parsing with regex fallback",
      "AI Candidate Ranking with skill-match fallback",
      "AI Screening with rule-based verdict fallback",
      "AI JD Generator with structured template fallback",
      "AI Email Drafting with pre-built template fallback",
    ],
  },
  {
    version: "v2.0 — Integrations",
    date: "Latest",
    icon: Globe,
    color: "text-accent-amber",
    bg: "bg-accent-amber/15",
    highlights: [
      "Checkr background checks with HMAC verification",
      "Zapier webhook triggers",
      "Chrome Extension token auth for LinkedIn",
      "WhatsApp Business API messaging",
      "DocuSign stub workflow (SDK-ready)",
      "S3 / Cloudflare R2 file storage",
    ],
  },
];

export default function ChangelogPreview() {
  return (
    <section id="changelog-preview" className="py-28 relative overflow-hidden">
      <div className="section-divider" />
      <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-20">
        <motion.div
          variants={fadeUp}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
          className="text-center mb-16"
        >
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full glass-strong mb-5">
            <GitBranch className="w-3.5 h-3.5 text-accent-teal" />
            <span className="text-[11px] font-semibold tracking-widest text-white/60 uppercase">
              What&apos;s New
            </span>
          </div>
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-extrabold text-white mb-5">
            Continuously{" "}
            <span className="gradient-text-cool">Improving</span>
          </h2>
          <p className="max-w-xl mx-auto text-base sm:text-lg text-white/40 px-2">
            Major v2 upgrade brings enterprise security, RBAC, optional AI, and
            deeper integrations. Check the changelog for full release notes.
          </p>
        </motion.div>

        <div className="space-y-6">
          {releases.map((rel, i) => {
            const Icon = rel.icon;
            return (
              <motion.div
                key={rel.version}
                variants={fadeUp}
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true }}
                custom={i}
                className="glass-card rounded-2xl p-6 md:p-8 group"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5">
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-10 h-10 rounded-xl ${rel.bg} flex items-center justify-center transition-all duration-500 group-hover:shadow-[0_0_20px_-4px_rgba(13,148,136,0.3)] group-hover:scale-110`}
                    >
                      <Icon className={`w-5 h-5 ${rel.color} transition-transform duration-500 group-hover:scale-110`} />
                    </div>
                    <div>
                      <h3 className="text-base font-bold text-white group-hover:text-brand-200 transition-colors duration-300">
                        {rel.version}
                      </h3>
                      <span className="text-xs text-white/55">{rel.date}</span>
                    </div>
                  </div>
                  <span
                    className={`self-start sm:self-auto text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full glass ${rel.color}`}
                  >
                    Included Now
                  </span>
                </div>
                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {rel.highlights.map((h) => (
                    <div
                      key={h}
                      className="flex items-start gap-2.5 text-sm text-white/50 hover:text-white/70 transition-colors duration-300"
                    >
                      <CheckCircle2
                        className={`w-4 h-4 ${rel.color} flex-shrink-0 mt-0.5`}
                      />
                      {h}
                    </div>
                  ))}
                </div>
              </motion.div>
            );
          })}
        </div>

        <motion.div
          variants={fadeUp}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
          className="mt-10 text-center"
        >
          <a
            href="/changelog"
            className="inline-flex items-center gap-2 text-sm font-semibold text-brand-300 hover:text-brand-200 transition-colors group"
          >
            View Full Changelog
            <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
          </a>
        </motion.div>
      </div>
    </section>
  );
}
