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
import { useLandingLocale } from "@/components/providers/LandingLocaleProvider";
import { tList } from "@/lib/landing-i18n-helpers";

const fadeUp = {
  hidden: { opacity: 0, y: 40 },
  visible: (i: number = 0) => ({
    opacity: 1,
    y: 0,
    transition: { duration: 0.6, delay: i * 0.1, ease: [0.25, 0.46, 0.45, 0.94] },
  }),
};

const RELEASE_ICONS = [ShieldCheck, Layers, Cpu, Globe];
const RELEASE_COLORS = [
  { color: "text-accent-emerald", bg: "bg-accent-emerald/15" },
  { color: "text-brand-300", bg: "bg-brand-500/15" },
  { color: "text-accent-cyan", bg: "bg-accent-cyan/15" },
  { color: "text-accent-amber", bg: "bg-accent-amber/15" },
];
const RELEASE_HIGHLIGHT_COUNTS = [6, 4, 5, 6];

export default function ChangelogPreview() {
  const { t } = useLandingLocale();

  const releases = RELEASE_ICONS.map((icon, i) => ({
    version: t(`changelogPreview.releases.${i}.version`),
    date: t(`changelogPreview.releases.${i}.date`),
    icon,
    ...RELEASE_COLORS[i],
    highlights: tList(t, `changelogPreview.releases.${i}.highlights`, RELEASE_HIGHLIGHT_COUNTS[i]),
  }));

  return (
    <section id="changelog-preview" className="py-16 sm:py-24 lg:py-28 relative overflow-x-clip">
      <div className="section-divider" />
      <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-12 sm:pt-20">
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
              {t("changelogPreview.badge")}
            </span>
          </div>
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-extrabold text-white mb-5">
            {t("changelogPreview.title")}{" "}
            <span className="gradient-text-cool">{t("changelogPreview.titleHighlight")}</span>
          </h2>
          <p className="max-w-xl mx-auto text-base sm:text-lg text-white/40 px-2">
            {t("changelogPreview.sub")}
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
                    {t("changelogPreview.includedNow")}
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
            {t("changelogPreview.viewFull")}
            <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
          </a>
        </motion.div>
      </div>
    </section>
  );
}
