"use client";

import { motion } from "framer-motion";
import {
  Building2,
  Laptop,
  Stethoscope,
  Factory,
  ShoppingBag,
  Users,
  Briefcase,
  GraduationCap,
  Banknote,
  ClipboardList,
  TrendingUp,
  ShieldCheck,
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

const industries = [
  {
    icon: Laptop,
    title: "Technology & IT",
    desc: "High-volume hiring for engineering, product, and support teams with skills-based screening and technical assessment integrations.",
    ats: ["AI resume parsing", "Skill assessments", "Code interview scheduling"],
    hrms: ["Remote attendance", "Asset tracking", "Performance reviews"],
    color: "text-accent-cyan",
    bg: "bg-accent-cyan/15",
  },
  {
    icon: Stethoscope,
    title: "Healthcare",
    desc: "Manage licensed clinical staff, shift rotations, credential tracking, and compliance-heavy recruitment workflows.",
    ats: ["Credential verification", "Background checks", "Bulk hiring"],
    hrms: ["Shift management", "Leave balancing", "Training compliance"],
    color: "text-accent-emerald",
    bg: "bg-accent-emerald/15",
  },
  {
    icon: Factory,
    title: "Manufacturing",
    desc: "Seasonal workforce scaling, safety training tracking, and blue-collar payroll with attendance-based wage calculations.",
    ats: ["Walk-in hiring", "Bulk onboarding", "WhatsApp messaging"],
    hrms: ["Timesheets", "Shift swaps", "Safety training certs"],
    color: "text-accent-amber",
    bg: "bg-accent-amber/15",
  },
  {
    icon: ShoppingBag,
    title: "Retail & Hospitality",
    desc: "High turnover management, part-time scheduling, and rapid onboarding for stores, hotels, and franchises.",
    ats: ["High-velocity hiring", "Referral programs", "Job board posting"],
    hrms: ["Part-time payroll", "Leave requests", "Multi-location org"],
    color: "text-accent-pink",
    bg: "bg-accent-pink/15",
  },
  {
    icon: Building2,
    title: "Staffing Agencies",
    desc: "Multi-client talent pools, contract worker management, and client-specific billing with candidate re-deployment.",
    ats: ["Multi-tenant candidates", "Client pipelines", "Contract tracking"],
    hrms: ["Client billing", "Contractor payroll", "Skill database"],
    color: "text-brand-300",
    bg: "bg-brand-500/15",
  },
  {
    icon: GraduationCap,
    title: "Education",
    desc: "Faculty recruitment, student worker management, and accreditation-required training and certification tracking.",
    ats: ["Faculty search", "Committee reviews", "E-sign offer letters"],
    hrms: ["Training programs", "Certification expiry", "Academic calendars"],
    color: "text-accent-teal",
    bg: "bg-accent-teal/15",
  },
];

export default function IndustriesSection() {
  return (
    <section id="industries" className="py-28 relative overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <motion.div
          variants={fadeUp}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
          className="text-center mb-16"
        >
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full glass-strong mb-5">
            <Building2 className="w-3.5 h-3.5 text-brand-300" />
            <span className="text-[11px] font-semibold tracking-widest text-white/60 uppercase">
              Use Cases
            </span>
          </div>
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-extrabold text-white mb-5">
            Built for{" "}
            <span className="gradient-text">Every Industry</span>
          </h2>
          <p className="max-w-2xl mx-auto text-base sm:text-lg text-white/60 px-2">
            Whether you are a fast-growing startup, a hospital, or a staffing firm —
            DevLumiq Suite adapts to your hiring and people operations.
          </p>
        </motion.div>

        <motion.div
          variants={stagger}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-80px" }}
          className="grid md:grid-cols-2 lg:grid-cols-3 gap-5"
        >
          {industries.map((ind, i) => {
            const Icon = ind.icon;
            return (
              <motion.div
                key={ind.title}
                variants={fadeUp}
                custom={i}
                className="glass-card bento-glow rounded-2xl p-6 group"
              >
                <div className="flex items-center gap-3 mb-4">
                  <div
                    className={`w-10 h-10 rounded-xl ${ind.bg} flex items-center justify-center transition-all duration-500 group-hover:shadow-[0_0_16px_-4px_rgba(13,148,136,0.3)] group-hover:scale-110`}
                  >
                    <Icon className={`w-5 h-5 ${ind.color} transition-transform duration-500 group-hover:scale-110`} />
                  </div>
                  <h3 className="text-base font-bold text-white group-hover:text-brand-200 transition-colors duration-300">{ind.title}</h3>
                </div>
                <p className="text-xs text-white/60 leading-relaxed mb-4">
                  {ind.desc}
                </p>

                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-[10px] uppercase tracking-wider text-white/55 font-semibold">
                    <Briefcase className="w-3 h-3 text-brand-400" />
                    ATS
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {ind.ats.map((t) => (
                      <span
                        key={t}
                        className="px-2 py-0.5 rounded-md glass text-[10px] text-white/50 hover:text-white/80 hover:border-white/10 transition-all duration-300 cursor-default"
                      >
                        {t}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="mt-3 space-y-2">
                  <div className="flex items-center gap-2 text-[10px] uppercase tracking-wider text-white/55 font-semibold">
                    <Users className="w-3 h-3 text-accent-cyan" />
                    HRMS
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {ind.hrms.map((t) => (
                      <span
                        key={t}
                        className="px-2 py-0.5 rounded-md glass text-[10px] text-white/50 hover:text-white/80 hover:border-white/10 transition-all duration-300 cursor-default"
                      >
                        {t}
                      </span>
                    ))}
                  </div>
                </div>
              </motion.div>
            );
          })}
        </motion.div>
      </div>
    </section>
  );
}
