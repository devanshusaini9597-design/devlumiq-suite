"use client";

import { motion } from "framer-motion";
import {
  Shield,
  Lock,
  Eye,
  Fingerprint,
  Server,
  FileCheck,
  AlertTriangle,
  RefreshCw,
  Check,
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

const layers = [
  {
    icon: Lock,
    title: "Authentication",
    items: [
      "Session-based auth with httpOnly cookies",
      "bcrypt password hashing (salt rounds: 10)",
      "Email verification & password reset flows",
      "Invite-token based user onboarding",
      "Session token versioning for instant invalidation",
    ],
    color: "text-accent-emerald",
    bg: "bg-accent-emerald/15",
  },
  {
    icon: Eye,
    title: "Authorization",
    items: [
      "Role-based access control in ATS and HRMS",
      "Permission guards enforced on API routes",
      "Permission guards via withPermission() middleware",
      "Organization-scoped queries for multi-tenant isolation",
    ],
    color: "text-brand-300",
    bg: "bg-brand-500/15",
  },
  {
    icon: Server,
    title: "Infrastructure",
    items: [
      "Redis-backed rate limiting (falls back to in-memory)",
      "API key hashing for secure third-party storage",
      "CSP, HSTS, X-Frame-Options, X-Content-Type-Options headers",
      "CSRF protection with origin validation",
      "Input sanitization on all public-facing routes",
    ],
    color: "text-accent-cyan",
    bg: "bg-accent-cyan/15",
  },
  {
    icon: Fingerprint,
    title: "Data Protection",
    items: [
      "Company-level data isolation (organizationId on all models)",
      "No hardcoded demo data in production API responses",
      "S3 / Cloudflare R2 file storage with local fallback",
      "HMAC webhook signature verification",
      "Audit-friendly schema design with createdAt / updatedAt",
    ],
    color: "text-accent-amber",
    bg: "bg-accent-amber/15",
  },
];

export default function SecurityDeepDive() {
  return (
    <section id="security" className="py-28 relative overflow-hidden">
      <div className="section-divider" />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-20">
        <motion.div
          variants={fadeUp}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
          className="text-center mb-16"
        >
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full glass-strong mb-5">
            <Shield className="w-3.5 h-3.5 text-accent-emerald" />
            <span className="text-[11px] font-semibold tracking-widest text-white/60 uppercase">
              Security
            </span>
          </div>
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-extrabold text-white mb-5">
            Enterprise-Grade{" "}
            <span className="gradient-text">Protection</span>
          </h2>
          <p className="max-w-2xl mx-auto text-base sm:text-lg text-white/60 px-2">
            Security is not an afterthought. Every layer — from auth to
            infrastructure — is designed for production deployment.
          </p>
        </motion.div>

        <div className="grid lg:grid-cols-2 gap-6">
          {layers.map((layer, i) => {
            const Icon = layer.icon;
            return (
              <motion.div
                key={layer.title}
                variants={fadeUp}
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true }}
                custom={i}
                className="glass-card bento-glow rounded-2xl p-6 md:p-8 group"
              >
                <div className="flex items-center gap-3 mb-6">
                  <div
                    className={`w-11 h-11 rounded-xl ${layer.bg} flex items-center justify-center transition-all duration-500 group-hover:shadow-[0_0_20px_-4px_rgba(13,148,136,0.3)] group-hover:scale-110`}
                  >
                    <Icon className={`w-5 h-5 ${layer.color} transition-transform duration-500 group-hover:scale-110`} />
                  </div>
                  <h3 className="text-lg font-bold text-white group-hover:text-brand-200 transition-colors duration-300">{layer.title}</h3>
                </div>
                <ul className="space-y-3">
                  {layer.items.map((item) => (
                    <li
                      key={item}
                      className="flex items-start gap-3 text-sm text-white/50 hover:text-white/75 transition-colors duration-300"
                    >
                      <Check
                        className={`w-4 h-4 ${layer.color} flex-shrink-0 mt-0.5`}
                      />
                      {item}
                    </li>
                  ))}
                </ul>
              </motion.div>
            );
          })}
        </div>

        <motion.div
          variants={fadeUp}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
          className="mt-12 grid sm:grid-cols-3 gap-4"
        >
          {[
            {
              icon: AlertTriangle,
              label: "Vulnerability Reporting",
              desc: "Report security issues via the contact page. We aim to respond as quickly as possible.",
            },
            {
              icon: RefreshCw,
              label: "Updates Included",
              desc: "Both license tiers include security patches and feature updates at no extra cost.",
            },
            {
              icon: FileCheck,
              label: "Self-Hostable",
              desc: "Run on your own infrastructure with full control over data residency and compliance.",
            },
          ].map((card) => {
            const Icon = card.icon;
            return (
              <div
                key={card.label}
                className="glass rounded-2xl p-5 flex items-start gap-4 group/bottom transition-all duration-300 hover:bg-white/[0.04] hover:border-white/10"
              >
                <div className="w-9 h-9 rounded-lg bg-white/5 flex items-center justify-center flex-shrink-0 transition-all duration-500 group-hover/bottom:shadow-[0_0_16px_-4px_rgba(13,148,136,0.2)] group-hover/bottom:bg-white/10">
                  <Icon className="w-4 h-4 text-white/50 group-hover/bottom:text-brand-300 transition-colors duration-300" />
                </div>
                <div>
                  <h4 className="text-sm font-semibold text-white/70 mb-1">
                    {card.label}
                  </h4>
                  <p className="text-xs text-white/60 leading-relaxed">
                    {card.desc}
                  </p>
                </div>
              </div>
            );
          })}
        </motion.div>
      </div>
    </section>
  );
}
