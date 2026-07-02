"use client";

import React from "react";
import { motion } from "framer-motion";
import {
  FileCode2,
  Database,
  Globe,
  TestTube,
  Timer,
  GitBranch,
  Package,
  Cpu,
} from "lucide-react";
import { fadeUp, stagger } from "@/lib/landing-animations";

function MetricCard({ metric, index }: { metric: { icon: React.ElementType; label: string; desc: string; color: string; bg: string }; index: number }) {
  const Icon = metric.icon;
  return (
    <motion.div
      key={metric.label}
      variants={fadeUp}
      custom={index}
      className="glass-card bento-glow rounded-2xl p-6 group"
    >
      <div className="flex items-center justify-between mb-5">
        <div className={`w-11 h-11 rounded-xl ${metric.bg} flex items-center justify-center transition-all duration-500 group-hover:shadow-[0_0_20px_-4px_rgba(13,148,136,0.3)] group-hover:scale-110`}>
          <Icon className={`w-5 h-5 ${metric.color} transition-transform duration-500 group-hover:scale-110`} />
        </div>
        <Package className="w-4 h-4 text-white/30 group-hover:text-white/60 group-hover:rotate-12 transition-all duration-500" />
      </div>
      <h3 className="text-sm font-bold text-white mb-2 group-hover:text-brand-200 transition-colors duration-300">{metric.label}</h3>
      <p className="text-xs text-white/60 leading-relaxed group-hover:text-white/75 transition-colors duration-300">{metric.desc}</p>
    </motion.div>
  );
}

const metrics = [
  {
    icon: FileCode2,
    label: "TypeScript Codebase",
    desc: "Full TypeScript across ATS, HRMS, and the landing page. Strict mode enabled. No compiled bundles or obfuscation.",
    color: "text-accent-cyan",
    bg: "bg-accent-cyan/15",
  },
  {
    icon: Database,
    label: "Prisma Schema",
    desc: "Relational database models with migrations, indexes, foreign keys, and comprehensive seed data for demos.",
    color: "text-brand-300",
    bg: "bg-brand-500/15",
  },
  {
    icon: Globe,
    label: "REST API",
    desc: "Typed API routes with request/response contracts. Webhook support with HMAC signature verification.",
    color: "text-accent-emerald",
    bg: "bg-accent-emerald/15",
  },
  {
    icon: TestTube,
    label: "Tested",
    desc: "Vitest unit tests and Playwright E2E covering critical user flows. Run tests before deploying.",
    color: "text-accent-pink",
    bg: "bg-accent-pink/15",
  },
  {
    icon: Timer,
    label: "Fast Build",
    desc: "Next.js 15 with Turbopack for fast development builds. Static export supported for edge deployment.",
    color: "text-accent-amber",
    bg: "bg-accent-amber/15",
  },
  {
    icon: GitBranch,
    label: "Version Controlled",
    desc: "Clean Git history with atomic commits. Every major feature is documented in commit messages and the changelog.",
    color: "text-accent-teal",
    bg: "bg-accent-teal/15",
  },
];

export default function CodebaseMetrics() {
  return (
    <section id="metrics" className="py-28 relative overflow-hidden">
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
            <Cpu className="w-3.5 h-3.5 text-accent-cyan" />
            <span className="text-[11px] font-semibold tracking-widest text-white/60 uppercase">
              By The Numbers
            </span>
          </div>
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-extrabold text-white mb-5">
            A Codebase You Can{" "}
            <span className="gradient-text">Trust</span>
          </h2>
          <p className="max-w-2xl mx-auto text-base sm:text-lg text-white/60 px-2">
            Real statistics from the actual build — not marketing guesses.
            Every metric is backed by the production codebase.
          </p>
        </motion.div>

        <motion.div
          variants={stagger}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-80px" }}
          className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5"
        >
          {metrics.map((m, i) => (
            <MetricCard key={m.label} metric={m} index={i} />
          ))}
        </motion.div>

        {/* Bottom note */}
        <motion.div
          variants={fadeUp}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
          className="mt-12 text-center"
        >
          <div className="inline-flex items-center gap-3 glass rounded-full px-4 sm:px-6 py-3 max-w-[90vw] flex-wrap justify-center">
            <Cpu className="w-4 h-4 text-accent-emerald flex-shrink-0" />
            <span className="text-xs sm:text-sm text-white/50">
              Production-grade architecture with enterprise-level code quality.
            </span>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
