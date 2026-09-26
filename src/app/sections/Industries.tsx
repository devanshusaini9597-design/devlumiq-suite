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
} from "lucide-react";
import { useLandingLocale } from "@/components/providers/LandingLocaleProvider";
import { useLandingCms } from "@/components/providers/LandingCmsProvider";
import { tList } from "@/lib/landing-i18n-helpers";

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

const industryMeta = [
  { icon: Laptop, color: "text-accent-cyan", bg: "bg-accent-cyan/15" },
  { icon: Stethoscope, color: "text-accent-emerald", bg: "bg-accent-emerald/15" },
  { icon: Factory, color: "text-accent-amber", bg: "bg-accent-amber/15" },
  { icon: ShoppingBag, color: "text-accent-pink", bg: "bg-accent-pink/15" },
  { icon: Building2, color: "text-brand-300", bg: "bg-brand-500/15" },
  { icon: GraduationCap, color: "text-accent-teal", bg: "bg-accent-teal/15" },
];

export default function IndustriesSection() {
  const { t } = useLandingLocale();
  const { industries: cmsIndustries } = useLandingCms();

  const industries = cmsIndustries.length
    ? cmsIndustries.map((row, i) => ({
        ...industryMeta[i % industryMeta.length],
        title: row.title,
        desc: row.description,
        ats: [] as string[],
        hrms: [] as string[],
      }))
    : industryMeta.map((meta, i) => ({
        ...meta,
        title: t(`industries.items.${i}.title`),
        desc: t(`industries.items.${i}.desc`),
        ats: tList(t, `industries.items.${i}.ats`, 3),
        hrms: tList(t, `industries.items.${i}.hrms`, 3),
      }));

  return (
    <section id="industries" className="py-16 sm:py-24 lg:py-28 relative overflow-x-clip">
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
              {t("industries.badge")}
            </span>
          </div>
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-extrabold text-white mb-5">
            {t("industries.title")}{" "}
            <span className="gradient-text">{t("industries.titleHighlight")}</span>
          </h2>
          <p className="max-w-2xl mx-auto text-base sm:text-lg text-white/60 px-2">
            {t("industries.sub")}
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

                {ind.ats.length > 0 && (
                <>
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-[10px] uppercase tracking-wider text-white/55 font-semibold">
                    <Briefcase className="w-3 h-3 text-brand-400" />
                    {t("industries.atsLabel")}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {ind.ats.map((tag) => (
                      <span
                        key={tag}
                        className="px-2 py-0.5 rounded-md glass text-[10px] text-white/50 hover:text-white/80 hover:border-white/10 transition-all duration-300 cursor-default"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="mt-3 space-y-2">
                  <div className="flex items-center gap-2 text-[10px] uppercase tracking-wider text-white/55 font-semibold">
                    <Users className="w-3 h-3 text-accent-cyan" />
                    {t("industries.hrmsLabel")}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {ind.hrms.map((tag) => (
                      <span
                        key={tag}
                        className="px-2 py-0.5 rounded-md glass text-[10px] text-white/50 hover:text-white/80 hover:border-white/10 transition-all duration-300 cursor-default"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>
                </>
                )}
              </motion.div>
            );
          })}
        </motion.div>
      </div>
    </section>
  );
}
