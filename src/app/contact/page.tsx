"use client";

import { useLandingLocale } from '@/components/providers/LandingLocaleProvider';
import { useState } from "react";
import { motion } from "framer-motion";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import {
  Mail,
  ArrowRight,
  Send,
  Sparkles,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";

const fadeUp = {
  hidden: { opacity: 0, y: 40 },
  visible: (i: number = 0) => ({
    opacity: 1,
    y: 0,
    transition: { duration: 0.6, delay: i * 0.1, ease: [0.25, 0.46, 0.45, 0.94] },
  }),
};

export default function ContactPage() {
  const { t } = useLandingLocale();
  const [form, setForm] = useState({
    name: "",
    email: "",
    subject: "",
    message: "",
  });
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name || !form.email || !form.message) {
      setError("Please fill in all required fields.");
      return;
    }
    setError("");
    setSubmitted(true);
    // In production, wire this to an API route or email service
  };

  return (
    <main className="relative">
      <Navbar />

      {/* Hero */}
      <section className="relative min-h-[50vh] flex items-center justify-center overflow-hidden pt-24 pb-12">
        <div className="absolute inset-0 bg-hero-glow" />
        <div className="absolute top-1/4 right-1/4 w-[400px] h-[400px] rounded-full bg-accent-cyan/8 blur-[100px]" />

        <div className="relative z-10 max-w-3xl mx-auto px-4 sm:px-6 text-center">
          <motion.div
            variants={fadeUp}
            initial="hidden"
            animate="visible"
            custom={0}
            className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full glass-strong mb-8"
          >
            <Sparkles className="w-4 h-4 text-accent-cyan" />
            <span className="text-xs font-semibold tracking-wide text-white/80 uppercase">
              Get in Touch
            </span>
          </motion.div>

          <motion.h1
            variants={fadeUp}
            initial="hidden"
            animate="visible"
            custom={1}
            className="text-4xl sm:text-5xl md:text-6xl font-extrabold tracking-tight leading-[1.1] mb-6"
          >
            <span className="text-white">We&apos;re Here to</span>
            <br />
            <span className="gradient-text">Help You Ship.</span>
          </motion.h1>

          <motion.p
            variants={fadeUp}
            initial="hidden"
            animate="visible"
            custom={2}
            className="max-w-xl mx-auto text-base sm:text-lg text-white/50 leading-relaxed"
          >
            Questions about licensing, customization, deployment, or enterprise
            needs? Reach out and a real human will respond.
          </motion.p>
        </div>
      </section>

      {/* Contact Content */}
      <section className="py-16 relative">
        <div className="section-divider" />
        <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-12">
          <div className="grid lg:grid-cols-5 gap-10">
            {/* Info sidebar */}
            <motion.div
              variants={fadeUp}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true }}
              className="lg:col-span-2 space-y-6"
            >
              <div>
                <h2 className="text-2xl font-bold text-white mb-4">
                  Contact Information
                </h2>
                <p className="text-sm text-white/40 leading-relaxed">
                  We aim to respond as quickly as possible. For
                  technical questions, include your stack and deployment target.
                </p>
              </div>

              <div className="space-y-4">
                {[
                  {
                    icon: Mail,
                    title: "Email",
                    desc: "devanshusaini72@gmail.com",
                    note: "General inquiries & licensing",
                  },
                ].map((item) => {
                  const Icon = item.icon;
                  return (
                    <div
                      key={item.title}
                      className="glass-card rounded-xl p-5 flex items-start gap-4"
                    >
                      <div className="w-9 h-9 rounded-lg bg-brand-500/15 flex items-center justify-center flex-shrink-0">
                        <Icon className="w-4 h-4 text-brand-300" />
                      </div>
                      <div>
                        <h3 className="text-sm font-semibold text-white/80 mb-0.5">
                          {item.title}
                        </h3>
                        <p className="text-sm text-brand-300">{item.desc}</p>
                        <p className="text-xs text-white/55 mt-1">{item.note}</p>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="glass rounded-xl p-5">
                <h3 className="text-sm font-semibold text-white/70 mb-3">
                  Common Questions
                </h3>
                <ul className="space-y-2.5">
                  {[
                    "Difference between Regular and Extended license?",
                    "How do I upgrade from v1 to v2?",
                    "Can I remove the DevLumiq Suite branding?",
                    "Do you offer installation support?",
                  ].map((q) => (
                    <li
                      key={q}
                      className="flex items-start gap-2 text-xs text-white/45"
                    >
                      <ArrowRight className="w-3 h-3 text-accent-cyan flex-shrink-0 mt-0.5" />
                      {q}
                    </li>
                  ))}
                </ul>
              </div>
            </motion.div>

            {/* Form */}
            <motion.div
              variants={fadeUp}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true }}
              custom={1}
              className="lg:col-span-3"
            >
              <div className="glass-card rounded-2xl p-6 md:p-8">
                {submitted ? (
                  <div className="text-center py-12">
                    <div className="w-14 h-14 rounded-2xl bg-accent-emerald/15 flex items-center justify-center mx-auto mb-5">
                      <CheckCircle2 className="w-7 h-7 text-accent-emerald" />
                    </div>
                    <h3 className="text-xl font-bold text-white mb-2">
                      Message Sent
                    </h3>
                    <p className="text-sm text-white/40 max-w-sm mx-auto">
                      Thanks for reaching out. We will get back to you as soon as possible.
                    </p>
                  </div>
                ) : (
                  <form onSubmit={handleSubmit} className="space-y-5">
                    <div className="grid sm:grid-cols-2 gap-5">
                      <div>
                        <label className="block text-xs font-semibold text-white/60 mb-2">
                          Name <span className="text-accent-rose">*</span>
                        </label>
                        <input
                          type="text"
                          value={form.name}
                          onChange={(e) =>
                            setForm({ ...form, name: e.target.value })
                          }
                          className="w-full h-11 rounded-xl bg-white/5 border border-white/10 px-4 text-sm text-white placeholder:text-white/50 focus:outline-none focus:border-brand-500/50 focus:ring-1 focus:ring-brand-500/30 transition-all"
                          placeholder="Your name"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-white/60 mb-2">
                          Email <span className="text-accent-rose">*</span>
                        </label>
                        <input
                          type="email"
                          value={form.email}
                          onChange={(e) =>
                            setForm({ ...form, email: e.target.value })
                          }
                          className="w-full h-11 rounded-xl bg-white/5 border border-white/10 px-4 text-sm text-white placeholder:text-white/50 focus:outline-none focus:border-brand-500/50 focus:ring-1 focus:ring-brand-500/30 transition-all"
                          placeholder="you@company.com"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-white/60 mb-2">
                        Subject
                      </label>
                      <select
                        value={form.subject}
                        onChange={(e) =>
                          setForm({ ...form, subject: e.target.value })
                        }
                        className="w-full h-11 rounded-xl bg-white/5 border border-white/10 px-4 text-sm text-white focus:outline-none focus:border-brand-500/50 focus:ring-1 focus:ring-brand-500/30 transition-all appearance-none"
                      >
                        <option value="" className="bg-surface-50">
                          Select a topic
                        </option>
                        <option value="licensing" className="bg-surface-50">
                          Licensing Question
                        </option>
                        <option value="technical" className="bg-surface-50">
                          Technical Support
                        </option>
                        <option value="customization" className="bg-surface-50">
                          Customization / Agency Work
                        </option>
                        <option value="enterprise" className="bg-surface-50">
                          Enterprise / Bulk License
                        </option>
                        <option value="other" className="bg-surface-50">
                          Something Else
                        </option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-white/60 mb-2">
                        Message <span className="text-accent-rose">*</span>
                      </label>
                      <textarea
                        value={form.message}
                        onChange={(e) =>
                          setForm({ ...form, message: e.target.value })
                        }
                        rows={5}
                        className="w-full rounded-xl bg-white/5 border border-white/10 px-4 py-3 text-sm text-white placeholder:text-white/50 focus:outline-none focus:border-brand-500/50 focus:ring-1 focus:ring-brand-500/30 transition-all resize-none"
                        placeholder="Tell us about your project, timeline, and requirements..."
                      />
                    </div>

                    {error && (
                      <div className="flex items-center gap-2 text-xs text-accent-rose">
                        <AlertCircle className="w-4 h-4" />
                        {error}
                      </div>
                    )}

                    <button
                      type="submit"
                      className="btn-primary w-full justify-center"
                    >
                      <Send className="w-4 h-4" />
                      Send Message
                    </button>

                    <p className="text-[11px] text-white/50 text-center">
                      This is a demo form. In production, wire it to your
                      backend or a form service like Formspree / Resend.
                    </p>
                  </form>
                )}
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      <Footer />
    </main>
  );
}
