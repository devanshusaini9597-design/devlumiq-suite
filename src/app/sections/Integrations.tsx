"use client";

import { motion } from "framer-motion";
import {
  Plug,
  Chrome,
  MessageCircle,
  Calendar,
  Mail,
  Webhook,
  FileSignature,
  Zap,
  ArrowUpRight,
  Check,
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

const integrations = [
  {
    icon: Chrome,
    name: "Chrome Extension",
    desc: "Import LinkedIn profiles directly into your candidate database with one-click extraction.",
    status: "Live",
    statusColor: "text-accent-emerald",
    tags: ["ATS", "LinkedIn", "Profile Import"],
  },
  {
    icon: MessageCircle,
    name: "WhatsApp Business",
    desc: "Send interview reminders, offer updates, and bulk messages via WhatsApp Business API.",
    status: "Live",
    statusColor: "text-accent-emerald",
    tags: ["ATS", "Messaging", "Notifications"],
  },
  {
    icon: Zap,
    name: "Zapier",
    desc: "Trigger webhooks on candidate stage changes, new hires, and leave approvals to 5000+ apps.",
    status: "Live",
    statusColor: "text-accent-emerald",
    tags: ["ATS", "HRMS", "Automation"],
  },
  {
    icon: Calendar,
    name: "Google & Outlook Calendar",
    desc: "FullCalendar integration with scheduling architecture ready for Google & Outlook sync.",
    status: "Ready",
    statusColor: "text-accent-cyan",
    tags: ["ATS", "Scheduling", "Calendar"],
  },
  {
    icon: Mail,
    name: "SMTP / Email Providers",
    desc: "Works with any SMTP provider — SendGrid, Amazon SES, Mailgun, or your own mail server.",
    status: "Live",
    statusColor: "text-accent-emerald",
    tags: ["ATS", "HRMS", "Email"],
  },
  {
    icon: Webhook,
    name: "Custom Webhooks",
    desc: "HMAC-signed webhooks for secure event delivery to your internal systems and third-party tools.",
    status: "Live",
    statusColor: "text-accent-emerald",
    tags: ["ATS", "HRMS", "API"],
  },
  {
    icon: FileSignature,
    name: "DocuSign",
    desc: "Offer letter and contract e-signature workflow stub with SDK integration path documented.",
    status: "SDK Ready",
    statusColor: "text-accent-amber",
    tags: ["ATS", "E-Sign", "Contracts"],
  },
  {
    icon: Plug,
    name: "REST API",
    desc: "Documented endpoints for candidates, jobs, employees, payroll, leaves, and more.",
    status: "Live",
    statusColor: "text-accent-emerald",
    tags: ["ATS", "HRMS", "Developers"],
  },
];

export default function IntegrationsSection() {
  return (
    <section id="integrations" className="py-28 relative overflow-hidden">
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
            <Plug className="w-3.5 h-3.5 text-accent-teal" />
            <span className="text-[11px] font-semibold tracking-widest text-white/60 uppercase">
              Integrations
            </span>
          </div>
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-extrabold text-white mb-5">
            Connects With{" "}
            <span className="gradient-text-cool">Your Stack</span>
          </h2>
          <p className="max-w-2xl mx-auto text-base sm:text-lg text-white/60 px-2">
            Built API-first with webhooks, extension points, and documented endpoints.
            Integrate the tools your team already uses.
          </p>
        </motion.div>

        <motion.div
          variants={stagger}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-80px" }}
          className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4"
        >
          {integrations.map((item, i) => {
            const Icon = item.icon;
            return (
              <motion.div
                key={item.name}
                variants={fadeUp}
                custom={i}
                className="glass-card bento-glow rounded-2xl p-5 group"
              >
                <div className="flex items-start justify-between mb-4">
                  <div className="w-10 h-10 rounded-xl bg-brand-500/15 flex items-center justify-center transition-all duration-500 group-hover:shadow-[0_0_16px_-4px_rgba(13,148,136,0.3)] group-hover:bg-brand-500/20">
                    <Icon className="w-5 h-5 text-brand-300 transition-transform duration-500 group-hover:scale-110" />
                  </div>
                  <span
                    className={`text-[10px] font-bold uppercase tracking-wider ${item.statusColor} flex items-center gap-1`}
                  >
                    <Check className="w-3 h-3 group-hover:animate-pulse" />
                    {item.status}
                  </span>
                </div>
                <h3 className="text-sm font-bold text-white mb-1.5 group-hover:text-brand-200 transition-colors duration-300">
                  {item.name}
                </h3>
                <p className="text-xs text-white/60 leading-relaxed mb-4 group-hover:text-white/75 transition-colors duration-300">
                  {item.desc}
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {item.tags.map((tag) => (
                    <span
                      key={tag}
                      className="px-1.5 py-0.5 rounded text-[10px] glass text-white/60 hover:text-white/80 hover:border-white/10 transition-all duration-300 cursor-default"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </motion.div>
            );
          })}
        </motion.div>

        <motion.div
          variants={fadeUp}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
          className="mt-12 text-center"
        >
          <div className="inline-flex items-center gap-3 glass rounded-full px-6 py-3">
            <Webhook className="w-5 h-5 text-accent-cyan" />
            <span className="text-sm text-white/60">
              Need a custom integration?{" "}
              <a
                href="/contact"
                className="text-brand-300 hover:text-brand-200 font-semibold inline-flex items-center gap-1 transition-colors"
              >
                Contact us <ArrowUpRight className="w-3.5 h-3.5" />
              </a>
            </span>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
