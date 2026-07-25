"use client";

import { motion } from "framer-motion";
import { useState } from "react";
import {
  Rocket,
  Cloud,
  Container,
  Server,
  Check,
  Copy,
  Terminal,
  ArrowUpRight,
  Sparkles,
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

const PLATFORM_IDS = ["vercel", "docker", "aws"] as const;
const PLATFORM_ICONS = [Cloud, Container, Server];
const PLATFORM_COLORS = [
  { color: "text-white", bg: "bg-white/10" },
  { color: "text-accent-cyan", bg: "bg-accent-cyan/15" },
  { color: "text-accent-amber", bg: "bg-accent-amber/15" },
];
const PLATFORM_CODES = [
  `vercel --prod\n# or connect your repo for auto-deploys`,
  `npm run setup\nnpm run build && npm start`,
  `pm2 start ecosystem.config.js\npm2 save && pm2 startup`,
];

export default function DeploymentPlaybook() {
  const { t } = useLandingLocale();
  const [active, setActive] = useState("vercel");
  const [copied, setCopied] = useState(false);

  const platforms = PLATFORM_IDS.map((id, i) => ({
    id,
    name: t(`deployment.platforms.${i}.name`),
    icon: PLATFORM_ICONS[i],
    tagline: t(`deployment.platforms.${i}.tagline`),
    time: t(`deployment.platforms.${i}.time`),
    difficulty: t(`deployment.platforms.${i}.difficulty`),
    ...PLATFORM_COLORS[i],
    steps: tList(t, `deployment.platforms.${i}.steps`, 5),
    code: PLATFORM_CODES[i],
    pros: tList(t, `deployment.platforms.${i}.pros`, 3),
  }));

  const platform = platforms.find((p) => p.id === active)!;
  const Icon = platform.icon;

  const handleCopy = () => {
    navigator.clipboard.writeText(platform.code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <section id="deploy" className="py-16 sm:py-24 lg:py-28 relative overflow-x-clip">
      <div className="section-divider" />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-12 sm:pt-20">
        <motion.div
          variants={fadeUp}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
          className="text-center mb-16"
        >
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full glass-strong mb-5">
            <Rocket className="w-3.5 h-3.5 text-accent-amber" />
            <span className="text-[11px] font-semibold tracking-widest text-white/60 uppercase">
              {t("deployment.badge")}
            </span>
          </div>
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-extrabold text-white mb-5">
            {t("deployment.title")}{" "}
            <span className="gradient-text-warm">{t("deployment.titleHighlight")}</span>
          </h2>
          <p className="max-w-2xl mx-auto text-base sm:text-lg text-white/60 px-2">
            {t("deployment.sub")}
          </p>
        </motion.div>

        {/* Platform selector */}
        <motion.div
          variants={fadeUp}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
          className="flex flex-wrap justify-center gap-3 mb-10"
        >
          {platforms.map((p) => {
            const PIcon = p.icon;
            return (
              <button
                key={p.id}
                onClick={() => setActive(p.id)}
                className={`flex items-center gap-2.5 px-5 py-3 rounded-xl text-sm font-semibold transition-all duration-300 ${
                  active === p.id
                    ? "bg-brand-500 text-white shadow-glow"
                    : "glass text-white/60 hover:text-white/90 hover:bg-white/5"
                }`}
              >
                <PIcon className="w-4 h-4" />
                <span className="hidden sm:inline">{p.name}</span>
              </button>
            );
          })}
        </motion.div>

        {/* Active platform card */}
        <motion.div
          key={active}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="glass-card rounded-2xl overflow-hidden"
        >
          {/* Header */}
          <div className="p-6 sm:p-8 border-b border-white/5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className={`w-12 h-12 rounded-xl ${platform.bg} flex items-center justify-center`}>
                  <Icon className={`w-6 h-6 ${platform.color}`} />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-white">{platform.name}</h3>
                  <p className="text-xs text-white/60">{platform.tagline}</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <span className="px-3 py-1 rounded-full glass text-[11px] text-white/50 font-medium">
                  {platform.time}
                </span>
                <span className="px-3 py-1 rounded-full glass text-[11px] text-white/50 font-medium">
                  {platform.difficulty}
                </span>
              </div>
            </div>
          </div>

          <div className="p-6 sm:p-8 grid lg:grid-cols-2 gap-8">
            {/* Steps */}
            <div>
              <h4 className="text-sm font-bold text-white/80 mb-4 flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-accent-cyan" />
                {t("deployment.stepsTitle")}
              </h4>
              <div className="space-y-3">
                {platform.steps.map((step, i) => (
                  <div key={i} className="flex items-start gap-3 group/step transition-colors duration-300 hover:bg-white/[0.02] rounded-lg p-2 -m-2">
                    <div className="w-6 h-6 rounded-full bg-brand-500/20 flex items-center justify-center flex-shrink-0 mt-0.5 transition-all duration-300 group-hover/step:bg-brand-500/30 group-hover/step:shadow-[0_0_12px_-4px_rgba(13,148,136,0.3)]">
                      <span className="text-[10px] font-bold text-brand-300 group-hover/step:text-brand-200 transition-colors">{i + 1}</span>
                    </div>
                    <p className="text-sm text-white/50 leading-relaxed group-hover/step:text-white/70 transition-colors">{step}</p>
                  </div>
                ))}
              </div>

              <div className="mt-6 space-y-2">
                <p className="text-[10px] uppercase tracking-wider text-white/55 font-semibold">{t("deployment.prosLabel")}</p>
                <div className="flex flex-wrap gap-2">
                  {platform.pros.map((pro) => (
                    <span key={pro} className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full glass text-[11px] text-white/50">
                      <Check className="w-3 h-3 text-accent-emerald" />
                      {pro}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* Code block */}
            <div>
              <h4 className="text-sm font-bold text-white/80 mb-4 flex items-center gap-2">
                <Terminal className="w-4 h-4 text-accent-amber" />
                {t("deployment.commandsTitle")}
              </h4>
              <div className="relative glass rounded-xl p-4 font-mono text-xs text-white/60 overflow-x-auto">
                <button
                  onClick={handleCopy}
                  className="absolute top-3 right-3 p-1.5 rounded-md glass hover:bg-white/10 hover:shadow-[0_0_12px_-4px_rgba(13,148,136,0.2)] transition-all duration-300"
                >
                  {copied ? (
                    <Check className="w-3.5 h-3.5 text-accent-emerald" />
                  ) : (
                    <Copy className="w-3.5 h-3.5 text-white/60" />
                  )}
                </button>
                <pre className="whitespace-pre-wrap leading-relaxed">{platform.code}</pre>
              </div>

              <div className="mt-4 glass rounded-xl p-4">
                <p className="text-xs text-white/60 leading-relaxed">
                  {t("deployment.docsNote")}
                </p>
                <a
                  href="/docs"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-brand-300 hover:text-brand-200 mt-3 transition-colors group/link"
                >
                  {t("deployment.docsLink")} <ArrowUpRight className="w-3 h-3 transition-transform group-hover/link:translate-x-0.5 group-hover/link:-translate-y-0.5" />
                </a>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
