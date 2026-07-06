"use client";

import { useLandingLocale } from '@/components/providers/LandingLocaleProvider';
import { motion } from "framer-motion";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import {
  Sparkles,
  Activity,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Server,
  Globe,
  ArrowUpRight,
  Zap,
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

const services = [
  {
    name: "ATS Application",
    url: process.env.NEXT_PUBLIC_ATS_URL ?? "https://devlumiq-ats-suite.vercel.app",
    status: "operational",
    uptime: "99.9%",
    region: "cPanel Node.js",
    lastChecked: "Live",
    responseTime: "Variable",
  },
  {
    name: "HRMS Application",
    url: process.env.NEXT_PUBLIC_HRMS_URL ?? "https://devlumiq-hrms-suite.vercel.app",
    status: "operational",
    uptime: "99.9%",
    region: "cPanel Node.js",
    lastChecked: "Live",
    responseTime: "Variable",
  },
  {
    name: "Marketing Site",
    url: "https://devlumiq-suite.vercel.app",
    status: "operational",
    uptime: "99.9%",
    region: "cPanel Node.js",
    lastChecked: "Live",
    responseTime: "Variable",
  },
  {
    name: "PostgreSQL (Neon)",
    url: "#",
    status: "operational",
    uptime: "Best effort",
    region: "US East (AWS)",
    lastChecked: "Live",
    responseTime: "Variable",
  },
  {
    name: "Chrome Extension Store",
    url: "#",
    status: "operational",
    uptime: "N/A",
    region: "Chrome Web Store",
    lastChecked: "N/A",
    responseTime: "—",
  },
];

const incidents: { date: string; title: string; status: string; duration: string; description: string }[] = [
  {
    date: "—",
    title: "No incidents reported",
    status: "resolved",
    duration: "—",
    description:
      "These are demo environments with no SLA. Performance depends on Vercel and Neon free-tier limits. Data may be reset without notice.",
  },
];

function StatusBadge({ status }: { status: string }) {
  if (status === "operational") {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-accent-emerald/15 text-accent-emerald text-[11px] font-bold uppercase tracking-wider">
        <CheckCircle2 className="w-3 h-3" />
        Operational
      </span>
    );
  }
  if (status === "degraded") {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-accent-amber/15 text-accent-amber text-[11px] font-bold uppercase tracking-wider">
        <AlertTriangle className="w-3 h-3" />
        Degraded
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-accent-rose/15 text-accent-rose text-[11px] font-bold uppercase tracking-wider">
      <AlertTriangle className="w-3 h-3" />
      Down
    </span>
  );
}

export default function StatusPage() {
  const { t } = useLandingLocale();
  return (
    <main className="relative">
      <Navbar />

      {/* Hero */}
      <section className="relative min-h-[45vh] flex items-center justify-center overflow-hidden pt-24 pb-12">
        <div className="absolute inset-0 bg-hero-glow" />
        <div className="absolute top-1/4 right-1/4 w-[400px] h-[400px] rounded-full bg-accent-emerald/8 blur-[100px]" />

        <div className="relative z-10 max-w-3xl mx-auto px-6 text-center">
          <motion.div
            variants={fadeUp}
            initial="hidden"
            animate="visible"
            custom={0}
            className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full glass-strong mb-8"
          >
            <Activity className="w-4 h-4 text-accent-emerald" />
            <span className="text-xs font-semibold tracking-wide text-white/80 uppercase">
              System Status
            </span>
          </motion.div>

          <motion.h1
            variants={fadeUp}
            initial="hidden"
            animate="visible"
            custom={1}
            className="text-4xl sm:text-5xl md:text-6xl font-extrabold tracking-tight leading-[1.1] mb-6"
          >
            <span className="text-white">All Systems</span>
            <br />
            <span className="gradient-text">Operational</span>
          </motion.h1>

          <motion.p
            variants={fadeUp}
            initial="hidden"
            animate="visible"
            custom={2}
            className="max-w-xl mx-auto text-base sm:text-lg text-white/50 leading-relaxed"
          >
            Status of demo environments and related services.
            These are best-effort demo deployments with no SLA.
          </motion.p>
        </div>
      </section>

      {/* Services */}
      <section className="py-12 relative">
        <div className="section-divider" />
        <div className="max-w-4xl mx-auto px-6 pt-8">
          <motion.div
            variants={fadeUp}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            className="mb-6"
          >
            <h2 className="text-xl sm:text-2xl font-bold text-white mb-1">Service Health</h2>
            <p className="text-sm text-white/60">Current status of all monitored services.</p>
          </motion.div>

          <motion.div
            variants={stagger}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            className="space-y-3"
          >
            {services.map((service, i) => (
              <motion.div
                key={service.name}
                variants={fadeUp}
                custom={i}
                className="glass-card rounded-xl p-4 sm:p-5"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-lg bg-white/5 flex items-center justify-center flex-shrink-0">
                      {service.name.includes("Database") ? (
                        <Server className="w-4 h-4 text-accent-cyan" />
                      ) : service.name.includes("Extension") ? (
                        <Zap className="w-4 h-4 text-accent-amber" />
                      ) : (
                        <Globe className="w-4 h-4 text-brand-300" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="text-sm font-bold text-white">{service.name}</h3>
                        <StatusBadge status={service.status} />
                      </div>
                      <p className="text-[11px] text-white/55 mt-0.5">{service.region}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 sm:gap-6 text-xs text-white/60 flex-wrap">
                    <div className="text-center sm:text-right">
                      <p className="text-[10px] uppercase tracking-wider text-white/50 font-semibold">Uptime</p>
                      <p className="text-white/60 font-semibold">{service.uptime}</p>
                    </div>
                    <div className="text-center sm:text-right">
                      <p className="text-[10px] uppercase tracking-wider text-white/50 font-semibold">Response</p>
                      <p className="text-white/60 font-semibold">{service.responseTime}</p>
                    </div>
                    <div className="text-center sm:text-right">
                      <p className="text-[10px] uppercase tracking-wider text-white/50 font-semibold">Checked</p>
                      <p className="text-white/60 font-semibold">{service.lastChecked}</p>
                    </div>
                    {service.url !== "#" && (
                      <a
                        href={service.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="hidden sm:inline-flex items-center gap-1 text-brand-300 hover:text-brand-200 transition-colors flex-shrink-0"
                      >
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </a>
                    )}
                  </div>
                </div>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* Incidents */}
      <section className="py-12 relative">
        <div className="max-w-4xl mx-auto px-6">
          <motion.div
            variants={fadeUp}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            className="mb-6"
          >
            <h2 className="text-xl sm:text-2xl font-bold text-white mb-1">Recent Incidents</h2>
            <p className="text-sm text-white/60">Transparency on past issues and resolutions.</p>
          </motion.div>

          <motion.div
            variants={stagger}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            className="space-y-4"
          >
            {incidents.map((incident, i) => (
              <motion.div
                key={incident.title}
                variants={fadeUp}
                custom={i}
                className="glass-card rounded-xl p-5"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <Clock className="w-3.5 h-3.5 text-white/55" />
                      <span className="text-[11px] text-white/60">{incident.date}</span>
                    </div>
                    <h3 className="text-sm font-bold text-white">{incident.title}</h3>
                  </div>
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-accent-emerald/15 text-accent-emerald text-[10px] font-bold uppercase tracking-wider self-start">
                    <CheckCircle2 className="w-3 h-3" />
                    Resolved · {incident.duration}
                  </span>
                </div>
                <p className="text-xs text-white/60 leading-relaxed">{incident.description}</p>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* Subscribe */}
      <section className="py-12 relative">
        <div className="max-w-3xl mx-auto px-6 text-center">
          <motion.div
            variants={fadeUp}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            className="glass-card rounded-2xl p-8"
          >
            <Sparkles className="w-6 h-6 text-accent-cyan mx-auto mb-3" />
            <h2 className="text-lg sm:text-xl font-bold text-white mb-2">
              Get Status Alerts
            </h2>
            <p className="text-xs sm:text-sm text-white/60 max-w-md mx-auto mb-6">
              We send all incident notifications via email.
              Contact us to be added to the alert list.
            </p>
            <a
              href="/contact"
              className="btn-secondary !py-2.5 !px-5 !text-sm"
            >
              Contact Us
              <ArrowUpRight className="w-4 h-4" />
            </a>
          </motion.div>
        </div>
      </section>

      <Footer />
    </main>
  );
}
