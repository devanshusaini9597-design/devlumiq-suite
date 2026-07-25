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
import { useLandingLocale } from "@/components/providers/LandingLocaleProvider";
import { tIndexed } from "@/lib/landing-i18n-helpers";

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

const rowTags = [
  { workflowTag: "available", buildTag: "available", saasTag: "unavailable" },
  { workflowTag: "available", buildTag: "effort", saasTag: "available" },
  { workflowTag: "available", buildTag: "effort", saasTag: "available" },
  { workflowTag: "available", buildTag: "effort", saasTag: "unavailable" },
  { workflowTag: "available", buildTag: "effort", saasTag: "partial" },
  { workflowTag: "available", buildTag: "effort", saasTag: "partial" },
  { workflowTag: "available", buildTag: "available", saasTag: "unavailable" },
  { workflowTag: "available", buildTag: "available", saasTag: "unavailable" },
  { workflowTag: "available", buildTag: "effort", saasTag: "partial" },
  { workflowTag: "available", buildTag: "effort", saasTag: "unavailable" },
];

const takeawayIcons = [Code2, Shield, Cpu];

function StatusBadge({
  status,
  t,
}: {
  status: string;
  t: (key: string) => string;
}) {
  if (status === "available") {
    return (
      <span className="inline-flex items-center gap-1 text-accent-emerald">
        <Check className="w-3.5 h-3.5" />
        <span className="text-xs font-medium">{t("comparison.status.included")}</span>
      </span>
    );
  }
  if (status === "effort") {
    return (
      <span className="inline-flex items-center gap-1 text-white/60">
        <GitBranch className="w-3.5 h-3.5" />
        <span className="text-xs font-medium">{t("comparison.status.buildIt")}</span>
      </span>
    );
  }
  if (status === "partial") {
    return (
      <span className="inline-flex items-center gap-1 text-accent-amber">
        <Minus className="w-3.5 h-3.5" />
        <span className="text-xs font-medium">{t("comparison.status.limited")}</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 text-white/50">
      <Minus className="w-3.5 h-3.5" />
      <span className="text-xs font-medium">{t("comparison.status.notAvailable")}</span>
    </span>
  );
}

export default function ComparisonSection() {
  const { t } = useLandingLocale();

  const rows = tIndexed<{
    feature: string;
    workflow: string;
    build: string;
    saas: string;
  }>(t, "comparison.rows", 10, ["feature", "workflow", "build", "saas"]).map(
    (row, i) => ({ ...row, ...rowTags[i] }),
  );

  const takeaways = tIndexed<{ title: string; desc: string }>(
    t,
    "comparison.takeaways",
    3,
    ["title", "desc"],
  ).map((card, i) => ({ ...card, icon: takeawayIcons[i] }));

  return (
    <section id="comparison" className="py-16 sm:py-24 lg:py-28 relative overflow-x-clip">
      <div className="section-divider" />
      <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-12 sm:pt-20">
        <motion.div
          variants={fadeUp}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
          className="text-center mb-10 sm:mb-16"
        >
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full glass-strong mb-5">
            <Scale className="w-3.5 h-3.5 text-accent-amber" />
            <span className="text-[11px] font-semibold tracking-widest text-white/60 uppercase">
              {t("comparison.badge")}
            </span>
          </div>
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-extrabold text-white mb-5">
            {t("comparison.title")}{" "}
            <span className="gradient-text-warm">{t("comparison.titleHighlight")}</span>
          </h2>
          <p className="max-w-2xl mx-auto text-base sm:text-lg text-white/60 px-2">
            {t("comparison.sub")}
          </p>
        </motion.div>

        {/* Mobile: stacked cards */}
        <motion.div
          variants={stagger}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-50px" }}
          className="md:hidden space-y-3"
        >
          {rows.map((row, i) => (
            <motion.div
              key={row.feature}
              variants={fadeUp}
              custom={i}
              className="glass-card rounded-xl p-4"
            >
              <h3 className="text-sm font-semibold text-white/80 mb-3">{row.feature}</h3>
              <div className="space-y-2.5">
                <div className="flex items-start justify-between gap-3 rounded-lg bg-brand-500/[0.06] px-3 py-2">
                  <span className="text-[11px] font-semibold text-brand-300 uppercase">
                    {t("comparison.table.suite")}
                  </span>
                  <div className="text-right">
                    <StatusBadge status={row.workflowTag} t={t} />
                    <p className="text-[10px] text-brand-300/70 mt-1">{row.workflow}</p>
                  </div>
                </div>
                <div className="flex items-start justify-between gap-3 px-3 py-2">
                  <span className="text-[11px] font-semibold text-white/50 uppercase">
                    {t("comparison.table.mobileBuild")}
                  </span>
                  <div className="text-right">
                    <StatusBadge status={row.buildTag} t={t} />
                    <p className="text-[10px] text-white/55 mt-1">{row.build}</p>
                  </div>
                </div>
                <div className="flex items-start justify-between gap-3 px-3 py-2">
                  <span className="text-[11px] font-semibold text-white/50 uppercase">
                    {t("comparison.table.mobileSaas")}
                  </span>
                  <div className="text-right">
                    <StatusBadge status={row.saasTag} t={t} />
                    <p className="text-[10px] text-white/55 mt-1">{row.saas}</p>
                  </div>
                </div>
              </div>
            </motion.div>
          ))}
        </motion.div>

        {/* Desktop: table */}
        <motion.div
          variants={stagger}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-50px" }}
          className="hidden md:block glass-card rounded-2xl overflow-hidden"
        >
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px]">
            <thead>
              <tr className="border-b border-white/10">
                <th className="text-left px-4 sm:px-5 py-3 sm:py-4 text-xs font-bold text-white/60 uppercase tracking-wider">
                  {t("comparison.table.capability")}
                </th>
                <th className="text-center px-3 sm:px-5 py-3 sm:py-4 text-xs font-bold text-brand-300 uppercase tracking-wider bg-brand-500/5">
                  <span className="flex items-center justify-center gap-1.5">
                    <Layers className="w-3.5 h-3.5" />
                    {t("comparison.table.suite")}
                  </span>
                </th>
                <th className="text-center px-3 sm:px-5 py-3 sm:py-4 text-xs font-bold text-white/50 uppercase tracking-wider">
                  <span className="flex items-center justify-center gap-1 sm:gap-1.5">
                    <Code2 className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                    {t("comparison.table.build")}
                  </span>
                </th>
                <th className="text-center px-3 sm:px-5 py-3 sm:py-4 text-xs font-bold text-white/50 uppercase tracking-wider">
                  <span className="flex items-center justify-center gap-1 sm:gap-1.5">
                    <Globe className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                    {t("comparison.table.saas")}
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
                  <td className="px-3 sm:px-5 py-3 sm:py-4 text-xs sm:text-sm text-white/70 font-medium">
                    {row.feature}
                  </td>
                  <td className="px-3 sm:px-5 py-3 sm:py-4 text-center bg-brand-500/[0.03]">
                    <StatusBadge status={row.workflowTag} t={t} />
                    <p className="text-[9px] sm:text-[11px] text-brand-300/70 mt-1">{row.workflow}</p>
                  </td>
                  <td className="px-3 sm:px-5 py-3 sm:py-4 text-center">
                    <StatusBadge status={row.buildTag} t={t} />
                    <p className="text-[9px] sm:text-[11px] text-white/55 mt-1">{row.build}</p>
                  </td>
                  <td className="px-3 sm:px-5 py-3 sm:py-4 text-center">
                    <StatusBadge status={row.saasTag} t={t} />
                    <p className="text-[9px] sm:text-[11px] text-white/55 mt-1">{row.saas}</p>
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
          {takeaways.map((card, i) => {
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
