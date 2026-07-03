"use client";

import { motion } from "framer-motion";
import {
  BookOpen,
  LifeBuoy,
  FileText,
  Video,
  Headphones,
  ArrowUpRight,
  Sparkles,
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

const resources = [
  {
    icon: BookOpen,
    title: "Documentation",
    desc: "Step-by-step setup guides, API reference, deployment instructions, and environment variable explanations.",
    link: "/docs",
    linkText: "Read the docs",
    color: "text-brand-300",
    bg: "bg-brand-500/15",
  },
  {
    icon: FileText,
    title: "Changelog",
    desc: "Transparent record of every security patch, feature addition, and architectural improvement with version history.",
    link: "/changelog",
    linkText: "View changelog",
    color: "text-accent-cyan",
    bg: "bg-accent-cyan/15",
  },
  {
    icon: Video,
    title: "Video Tutorials",
    desc: "Walkthrough videos covering setup, customization, deployment, and common extension patterns. Coming soon.",
    link: "#",
    linkText: "Coming soon",
    color: "text-accent-pink",
    bg: "bg-accent-pink/15",
  },
  {
    icon: Headphones,
    title: "Priority Support",
    desc: "Paid onboarding and priority email support for Extended license holders. Response within 24 hours.",
    link: "/contact",
    linkText: "Contact us",
    color: "text-accent-amber",
    bg: "bg-accent-amber/15",
  },
  {
    icon: LifeBuoy,
    title: "Community",
    desc: "Real-time help from other developers using DevLumiq Suite. Share customizations, tips, and extensions with the community.",
    link: "/contact",
    linkText: "Join discussion",
    color: "text-accent-teal",
    bg: "bg-accent-teal/15",
  },
];

export default function EcosystemSection() {
  return (
    <section id="ecosystem" className="py-28 relative overflow-hidden">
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
            <Sparkles className="w-3.5 h-3.5 text-accent-teal" />
            <span className="text-[11px] font-semibold tracking-widest text-white/60 uppercase">
              Ecosystem
            </span>
          </div>
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-extrabold text-white mb-5">
            Everything You Need{" "}
            <span className="gradient-text-cool">to Succeed</span>
          </h2>
          <p className="max-w-2xl mx-auto text-base sm:text-lg text-white/60 px-2">
            Documentation, community, and support designed for developers who
            want to move fast without breaking things.
          </p>
        </motion.div>

        <motion.div
          variants={stagger}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-80px" }}
          className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5"
        >
          {resources.map((r, i) => {
            const Icon = r.icon;
            const isExternal = r.link?.startsWith("http");
            return (
              <motion.div
                key={r.title}
                variants={fadeUp}
                custom={i}
                className="glass-card bento-glow rounded-2xl p-6 group flex flex-col"
              >
                <div
                  className={`w-11 h-11 rounded-xl ${r.bg} flex items-center justify-center mb-4 transition-all duration-500 group-hover:shadow-[0_0_20px_-4px_rgba(13,148,136,0.3)] group-hover:scale-110`}
                >
                  <Icon className={`w-5 h-5 ${r.color} transition-transform duration-500 group-hover:scale-110`} />
                </div>
                <h3 className="text-sm font-bold text-white mb-2 group-hover:text-brand-200 transition-colors duration-300">
                  {r.title}
                </h3>
                <p className="text-xs text-white/60 leading-relaxed mb-5 flex-1">
                  {r.desc}
                </p>
                {r.link && r.link !== "#" ? (
                  <a
                    href={r.link}
                    target={isExternal ? "_blank" : undefined}
                    rel={isExternal ? "noopener noreferrer" : undefined}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-brand-300 hover:text-brand-200 transition-colors group/link"
                  >
                    {r.linkText}
                    <ArrowUpRight className="w-3 h-3 transition-transform group-hover/link:translate-x-0.5 group-hover/link:-translate-y-0.5" />
                  </a>
                ) : (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-white/50">
                    {r.linkText}
                    <ArrowUpRight className="w-3 h-3" />
                  </span>
                )}
              </motion.div>
            );
          })}
        </motion.div>
      </div>
    </section>
  );
}
