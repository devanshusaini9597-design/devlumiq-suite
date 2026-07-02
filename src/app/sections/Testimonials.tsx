"use client";

import { motion } from "framer-motion";
import {
  Code2,
  GitBranch,
  Shield,
  Zap,
  Layers,
  Terminal,
  FileCode2,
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

const stagger = {
  visible: { transition: { staggerChildren: 0.1 } },
};

/* Real, verifiable codebase qualities. No fake quotes. No fake people. */
const qualities = [
  {
    icon: Code2,
    title: "TypeScript Everywhere",
    desc: "Zero JavaScript files in the source. Every component, API route, and utility is fully typed with strict mode enabled.",
    detail: "Full TypeScript across ATS, HRMS, and landing page",
    color: "text-accent-cyan",
    bg: "bg-accent-cyan/15",
  },
  {
    icon: Layers,
    title: "Next.js 15 App Router",
    desc: "Server Components for data fetching, Client Components for interactivity. Proper loading.tsx and error.tsx boundaries on every route.",
    detail: "Turbopack dev, static export for deployment",
    color: "text-brand-300",
    bg: "bg-brand-500/15",
  },
  {
    icon: GitBranch,
    title: "Prisma ORM with Migrations",
    desc: "80+ relational models with proper indexes, foreign keys, and cascading deletes. Seed scripts included for realistic demo data.",
    detail: "Migrations tracked in version control",
    color: "text-accent-emerald",
    bg: "bg-accent-emerald/15",
  },
  {
    icon: Shield,
    title: "RBAC + Multi-Tenant",
    desc: "Company-level data isolation via middleware. Role-based access with 5 roles (Super Admin, Admin, Manager, Employee, Candidate).",
    detail: "Middleware runs before every request",
    color: "text-accent-pink",
    bg: "bg-accent-pink/15",
  },
  {
    icon: Zap,
    title: "AI Without Vendor Lock-in",
    desc: "Resume parsing works with OpenAI or a local rule-based fallback. If you cancel your API key, the app still functions normally.",
    detail: "Fallback uses regex + NLP heuristics",
    color: "text-accent-amber",
    bg: "bg-accent-amber/15",
  },
  {
    icon: Terminal,
    title: "One-Command Local Setup",
    desc: "npm install && npx prisma migrate dev && npm run dev. The setup script creates the database, runs migrations, and seeds demo data automatically.",
    detail: "Less than 15 minutes from clone to running",
    color: "text-accent-teal",
    bg: "bg-accent-teal/15",
  },
];

export default function TestimonialsSection() {
  return (
    <section id="testimonials" className="py-28 relative overflow-hidden">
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
            <FileCode2 className="w-3.5 h-3.5 text-accent-cyan" />
            <span className="text-[11px] font-semibold tracking-widest text-white/60 uppercase">
              Developer Experience
            </span>
          </div>
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-extrabold text-white mb-5">
            Built for{" "}
            <span className="gradient-text-warm">Developers</span>
          </h2>
          <p className="max-w-2xl mx-auto text-base sm:text-lg text-white/60 px-2">
            Every architectural decision is documented in the code. No hidden
            binaries, no magic — just clean, typed, production-grade TypeScript.
          </p>
        </motion.div>

        <motion.div
          variants={stagger}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-80px" }}
          className="grid md:grid-cols-2 lg:grid-cols-3 gap-5"
        >
          {qualities.map((q, i) => {
            const Icon = q.icon;
            return (
              <motion.div
                key={q.title}
                variants={fadeUp}
                custom={i}
                className="glass-card bento-glow rounded-2xl p-6 flex flex-col group"
              >
                <div className="flex items-center justify-between mb-4">
                  <div className={`w-10 h-10 rounded-xl ${q.bg} flex items-center justify-center transition-all duration-500 group-hover:shadow-[0_0_20px_-4px_rgba(13,148,136,0.3)] group-hover:scale-110`}>
                    <Icon className={`w-5 h-5 ${q.color} transition-transform duration-500 group-hover:scale-110`} />
                  </div>
                  <CheckCircle2 className="w-4 h-4 text-accent-emerald/50 group-hover:text-accent-emerald transition-colors duration-300" />
                </div>
                <h3 className="text-sm font-bold text-white mb-2 group-hover:text-brand-200 transition-colors duration-300">
                  {q.title}
                </h3>
                <p className="text-xs text-white/45 leading-relaxed mb-4 flex-1 group-hover:text-white/65 transition-colors duration-300">
                  {q.desc}
                </p>
                <div className="pt-3 border-t border-white/5">
                  <p className="text-[11px] text-white/55 font-mono group-hover:text-brand-300/70 transition-colors duration-300">
                    {q.detail}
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
