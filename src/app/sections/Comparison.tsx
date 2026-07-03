"use client";

import { motion } from "framer-motion";
import {
  Check,
  Minus,
  Code2,
  Layers,
  Scale,
  GitBranch,
  Globe,
  Shield,
  Cpu,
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
  visible: { transition: { staggerChildren: 0.06 } },
};

/* Real, verifiable feature comparisons. No pricing. No fake claims. */
const rows = [
  {
    feature: "Source code included",
    workflow: "Complete TypeScript",
    build: "Your own code",
    saas: "Not available",
    workflowTag: "available",
    buildTag: "available",
    saasTag: "unavailable",
  },
  {
    feature: "ATS functionality",
    workflow: "Kanban, AI parsing, scheduling, email",
    build: "Build from scratch",
    saas: "Greenhouse, Lever, etc.",
    workflowTag: "available",
    buildTag: "effort",
    saasTag: "available",
  },
  {
    feature: "HRMS functionality",
    workflow: "Attendance, payroll, leaves, reviews",
    build: "Build from scratch",
    saas: "BambooHR, HiBob, etc.",
    workflowTag: "available",
    buildTag: "effort",
    saasTag: "available",
  },
  {
    feature: "Multi-tenant data isolation",
    workflow: "Company-level isolation built-in",
    build: "You architect it",
    saas: "N/A (vendor-hosted)",
    workflowTag: "available",
    buildTag: "effort",
    saasTag: "unavailable",
  },
  {
    feature: "RBAC (Role-based access control)",
    workflow: "Multiple roles with permission guards",
    build: "You build it",
    saas: "Usually enterprise tier",
    workflowTag: "available",
    buildTag: "effort",
    saasTag: "partial",
  },
  {
    feature: "i18n (multiple languages)",
    workflow: "Multi-language i18n support",
    build: "You build it",
    saas: "Limited language support",
    workflowTag: "available",
    buildTag: "effort",
    saasTag: "partial",
  },
  {
    feature: "Self-hosted deployment",
    workflow: "Vercel, Docker, VPS",
    build: "Your infrastructure",
    saas: "Cloud-only (vendor locked)",
    workflowTag: "available",
    buildTag: "available",
    saasTag: "unavailable",
  },
  {
    feature: "Database schema ownership",
    workflow: "Prisma schema, yours to modify",
    build: "You design it",
    saas: "Vendor-controlled schema",
    workflowTag: "available",
    buildTag: "available",
    saasTag: "unavailable",
  },
  {
    feature: "API & webhook access",
    workflow: "REST endpoints with HMAC webhooks",
    build: "You build them",
    saas: "Rate-limited, extra cost",
    workflowTag: "available",
    buildTag: "effort",
    saasTag: "partial",
  },
  {
    feature: "Chrome extension",
    workflow: "LinkedIn import included",
    build: "Separate project",
    saas: "Usually not available",
    workflowTag: "available",
    buildTag: "effort",
    saasTag: "unavailable",
  },
];

function StatusBadge({ status }: { status: string }) {
  if (status === "available") {
    return (
      <span className="inline-flex items-center gap-1 text-accent-emerald">
        <Check className="w-3.5 h-3.5" />
        <span className="text-xs font-medium">Included</span>
      </span>
    );
  }
  if (status === "effort") {
    return (
      <span className="inline-flex items-center gap-1 text-white/60">
        <GitBranch className="w-3.5 h-3.5" />
        <span className="text-xs font-medium">Build it</span>
      </span>
    );
  }
  if (status === "partial") {
    return (
      <span className="inline-flex items-center gap-1 text-accent-amber">
        <Minus className="w-3.5 h-3.5" />
        <span className="text-xs font-medium">Limited</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 text-white/50">
      <Minus className="w-3.5 h-3.5" />
      <span className="text-xs font-medium">Not available</span>
    </span>
  );
}

export default function ComparisonSection() {
  return (
    <section id="comparison" className="py-28 relative overflow-hidden">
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
            <Scale className="w-3.5 h-3.5 text-accent-amber" />
            <span className="text-[11px] font-semibold tracking-widest text-white/60 uppercase">
              Feature Comparison
            </span>
          </div>
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-extrabold text-white mb-5">
            What You Actually{" "}
            <span className="gradient-text-warm">Get</span>
          </h2>
          <p className="max-w-2xl mx-auto text-base sm:text-lg text-white/60 px-2">
            A honest look at what is included in the source code versus what you
            would need to build or buy separately.
          </p>
        </motion.div>

        <motion.div
          variants={stagger}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-50px" }}
          className="glass-card rounded-2xl overflow-hidden"
        >
          <div className="overflow-x-auto">
            <table className="w-full">
            <thead>
              <tr className="border-b border-white/10">
                <th className="text-left px-4 sm:px-5 py-3 sm:py-4 text-xs font-bold text-white/60 uppercase tracking-wider whitespace-nowrap">
                  Capability
                </th>
                <th className="text-center px-3 sm:px-5 py-3 sm:py-4 text-xs font-bold text-brand-300 uppercase tracking-wider bg-brand-500/5 whitespace-nowrap">
                  <span className="flex items-center justify-center gap-1.5">
                    <Layers className="w-3.5 h-3.5" />
                    DevLumiq Suite Suite
                  </span>
                </th>
                <th className="text-center px-3 sm:px-5 py-3 sm:py-4 text-xs font-bold text-white/50 uppercase tracking-wider whitespace-nowrap">
                  <span className="flex items-center justify-center gap-1 sm:gap-1.5">
                    <Code2 className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                    <span className="hidden sm:inline">Build In-House</span>
                    <span className="sm:hidden">Build</span>
                  </span>
                </th>
                <th className="text-center px-3 sm:px-5 py-3 sm:py-4 text-xs font-bold text-white/50 uppercase tracking-wider whitespace-nowrap">
                  <span className="flex items-center justify-center gap-1 sm:gap-1.5">
                    <Globe className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                    <span className="hidden sm:inline">HR SaaS Subscription</span>
                    <span className="sm:hidden">SaaS</span>
                  </span>
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row, i) => (
                <motion.tr
                  key={row.feature}
                  variants={fadeUp}
                  custom={i}
                  className="border-b border-white/5 last:border-b-0"
                >
                  <td className="px-3 sm:px-5 py-3 sm:py-4 text-xs sm:text-sm text-white/70 font-medium whitespace-nowrap">
                    {row.feature}
                  </td>
                  <td className="px-3 sm:px-5 py-3 sm:py-4 text-center bg-brand-500/[0.03]">
                    <StatusBadge status={row.workflowTag} />
                    <p className="text-[9px] sm:text-[11px] text-brand-300/70 mt-1 hidden sm:block">{row.workflow}</p>
                  </td>
                  <td className="px-3 sm:px-5 py-3 sm:py-4 text-center">
                    <StatusBadge status={row.buildTag} />
                    <p className="text-[9px] sm:text-[11px] text-white/55 mt-1 hidden sm:block">{row.build}</p>
                  </td>
                  <td className="px-3 sm:px-5 py-3 sm:py-4 text-center">
                    <StatusBadge status={row.saasTag} />
                    <p className="text-[9px] sm:text-[11px] text-white/55 mt-1 hidden sm:block">{row.saas}</p>
                  </td>
                </motion.tr>
              ))}
            </tbody>
          </table>
          </div>
        </motion.div>

        {/* Honest takeaway cards - no pricing, no fake claims */}
        <motion.div
          variants={stagger}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
          className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-4"
        >
          {[
            {
              icon: Code2,
              title: "Full Source Access",
              desc: "Every file is TypeScript. No compiled binaries, no obfuscation. You can read, modify, and extend every module.",
            },
            {
              icon: Shield,
              title: "Own Your Data",
              desc: "Self-host on your own PostgreSQL instance. Your employee and candidate data never leaves your infrastructure.",
            },
            {
              icon: Cpu,
              title: "Two Apps, One Codebase",
              desc: "ATS and HRMS share authentication, UI patterns, and deployment scripts. Learn one architecture, run both apps.",
            },
          ].map((card, i) => {
            const Icon = card.icon;
            return (
              <motion.div
                key={card.title}
                variants={fadeUp}
                custom={i}
                className="glass rounded-2xl p-5 flex items-start gap-4"
              >
                <div className="w-9 h-9 rounded-lg bg-brand-500/15 flex items-center justify-center flex-shrink-0">
                  <Icon className="w-4 h-4 text-brand-300" />
                </div>
                <div>
                  <h4 className="text-sm font-semibold text-white/80 mb-1">
                    {card.title}
                  </h4>
                  <p className="text-xs text-white/60 leading-relaxed">
                    {card.desc}
                  </p>
                </div>
              </motion.div>
            );
          })}
        </motion.div>
      </div>
    </section>
  );
}
