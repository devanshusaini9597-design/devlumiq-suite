"use client";

import { motion } from "framer-motion";
import { useState } from "react";
import {
  Rocket,
  Cloud,
  Container,
  Server,
  ChevronDown,
  Check,
  Copy,
  Terminal,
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

const platforms = [
  {
    id: "vercel",
    name: "Vercel",
    icon: Cloud,
    tagline: "Fastest to production. Zero-config deployment.",
    time: "2 minutes",
    difficulty: "Beginner",
    color: "text-white",
    bg: "bg-white/10",
    steps: [
      "Download the source package and unzip it",
      "Import project in Vercel dashboard",
      "Set DATABASE_URL and JWT_SECRET env vars",
      "Run prisma generate && prisma db push",
      "Deploy — Vercel handles the rest",
    ],
    code: `vercel --prod\n# or connect your repo for auto-deploys`,
    pros: ["Auto-deploy on push", "Edge network", "Preview deployments"],
  },
  {
    id: "docker",
    name: "Docker",
    icon: Container,
    tagline: "Full control. Self-hosted or cloud VM.",
    time: "10 minutes",
    difficulty: "Intermediate",
    color: "text-accent-cyan",
    bg: "bg-accent-cyan/15",
    steps: [
      "Clone repo and copy .env.example to .env",
      "docker compose up -d db redis",
      "npx prisma migrate dev && npx prisma db seed",
      "docker build -t workflow .",
      "docker run -p 3000:3000 --env-file .env workflow",
    ],
    code: `docker compose up -d\ndocker build -t workflow .`,
    pros: ["Full isolation", "Any cloud provider", "Reproducible builds"],
  },
  {
    id: "aws",
    name: "AWS / VPS",
    icon: Server,
    tagline: "Enterprise-grade. Complete infrastructure control.",
    time: "30 minutes",
    difficulty: "Advanced",
    color: "text-accent-amber",
    bg: "bg-accent-amber/15",
    steps: [
      "Provision EC2 / Lightsail with Ubuntu 22.04",
      "Install Node 20, PostgreSQL 15, PM2",
      "Clone repo, install deps, set env vars",
      "Run migrations and seed data",
      "PM2 start ecosystem.config.js + Nginx reverse proxy",
    ],
    code: `pm2 start ecosystem.config.js\npm2 save && pm2 startup`,
    pros: ["Full ownership", "Custom domain & SSL", "Scales vertically"],
  },
];

export default function DeploymentPlaybook() {
  const [active, setActive] = useState("vercel");
  const [copied, setCopied] = useState(false);
  const platform = platforms.find((p) => p.id === active)!;
  const Icon = platform.icon;

  const handleCopy = () => {
    navigator.clipboard.writeText(platform.code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <section id="deploy" className="py-28 relative overflow-hidden">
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
            <Rocket className="w-3.5 h-3.5 text-accent-amber" />
            <span className="text-[11px] font-semibold tracking-widest text-white/60 uppercase">
              Deployment
            </span>
          </div>
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-extrabold text-white mb-5">
            Ship to Production{" "}
            <span className="gradient-text-warm">Your Way</span>
          </h2>
          <p className="max-w-2xl mx-auto text-base sm:text-lg text-white/60 px-2">
            Three battle-tested deployment paths. Each documented step-by-step
            with copy-paste commands.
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
                Step-by-Step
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
                <p className="text-[10px] uppercase tracking-wider text-white/55 font-semibold">Pros</p>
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
                Quick Commands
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
                  Full deployment guides for all three platforms are included in the
                  repository under <code className="text-brand-300">/documentation</code>.
                </p>
                <a
                  href="/docs"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-brand-300 hover:text-brand-200 mt-3 transition-colors group/link"
                >
                  Read full guides <ArrowUpRight className="w-3 h-3 transition-transform group-hover/link:translate-x-0.5 group-hover/link:-translate-y-0.5" />
                </a>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
