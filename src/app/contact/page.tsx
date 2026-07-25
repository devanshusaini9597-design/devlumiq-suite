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
import { tList } from '@/lib/landing-i18n-helpers';

const fadeUp = {
  hidden: { opacity: 0, y: 40 },
  visible: (i: number = 0) => ({
    opacity: 1,
    y: 0,
    transition: { duration: 0.6, delay: i * 0.1, ease: [0.25, 0.46, 0.45, 0.94] },
  }),
};

const SUBJECT_VALUES = ['licensing', 'technical', 'customization', 'enterprise', 'other'];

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

  const sidebarQuestions = tList(t, 'contactPage.sidebarQuestions', 4);
  const subjects = tList(t, 'contactPage.subjects', 5);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name || !form.email || !form.message) {
      setError(t('contactPage.form.error'));
      return;
    }
    setError("");
    setSubmitted(true);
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
              {t('contactPage.badge')}
            </span>
          </motion.div>

          <motion.h1
            variants={fadeUp}
            initial="hidden"
            animate="visible"
            custom={1}
            className="text-4xl sm:text-5xl md:text-6xl font-extrabold tracking-tight leading-[1.1] mb-6"
          >
            <span className="text-white">{t('contactPage.title')}</span>
            <br />
            <span className="gradient-text">{t('contactPage.titleHighlight')}</span>
          </motion.h1>

          <motion.p
            variants={fadeUp}
            initial="hidden"
            animate="visible"
            custom={2}
            className="max-w-xl mx-auto text-base sm:text-lg text-white/50 leading-relaxed"
          >
            {t('contactPage.sub')}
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
                  {t('contactPage.infoTitle')}
                </h2>
                <p className="text-sm text-white/40 leading-relaxed">
                  {t('contactPage.infoSub')}
                </p>
              </div>

              <div className="space-y-4">
                <div className="glass-card rounded-xl p-5 flex items-start gap-4">
                  <div className="w-9 h-9 rounded-lg bg-brand-500/15 flex items-center justify-center flex-shrink-0">
                    <Mail className="w-4 h-4 text-brand-300" />
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-white/80 mb-0.5">
                      {t('contactPage.email.title')}
                    </h3>
                    <p className="text-sm text-brand-300">{t('contactPage.email.address')}</p>
                    <p className="text-xs text-white/55 mt-1">{t('contactPage.email.note')}</p>
                  </div>
                </div>
              </div>

              <div className="glass rounded-xl p-5">
                <h3 className="text-sm font-semibold text-white/70 mb-3">
                  {t('contactPage.commonQuestions')}
                </h3>
                <ul className="space-y-2.5">
                  {sidebarQuestions.map((q) => (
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
                      {t('contactPage.form.successTitle')}
                    </h3>
                    <p className="text-sm text-white/40 max-w-sm mx-auto">
                      {t('contactPage.form.successSub')}
                    </p>
                  </div>
                ) : (
                  <form onSubmit={handleSubmit} className="space-y-5">
                    <div className="grid sm:grid-cols-2 gap-5">
                      <div>
                        <label className="block text-xs font-semibold text-white/60 mb-2">
                          {t('contactPage.form.name')} <span className="text-accent-rose">*</span>
                        </label>
                        <input
                          type="text"
                          value={form.name}
                          onChange={(e) =>
                            setForm({ ...form, name: e.target.value })
                          }
                          className="w-full h-11 rounded-xl bg-white/5 border border-white/10 px-4 text-sm text-white placeholder:text-white/50 focus:outline-none focus:border-brand-500/50 focus:ring-1 focus:ring-brand-500/30 transition-all"
                          placeholder={t('contactPage.form.namePlaceholder')}
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-white/60 mb-2">
                          {t('contactPage.form.email')} <span className="text-accent-rose">*</span>
                        </label>
                        <input
                          type="email"
                          value={form.email}
                          onChange={(e) =>
                            setForm({ ...form, email: e.target.value })
                          }
                          className="w-full h-11 rounded-xl bg-white/5 border border-white/10 px-4 text-sm text-white placeholder:text-white/50 focus:outline-none focus:border-brand-500/50 focus:ring-1 focus:ring-brand-500/30 transition-all"
                          placeholder={t('contactPage.form.emailPlaceholder')}
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-white/60 mb-2">
                        {t('contactPage.form.subject')}
                      </label>
                      <select
                        value={form.subject}
                        onChange={(e) =>
                          setForm({ ...form, subject: e.target.value })
                        }
                        className="w-full h-11 rounded-xl bg-white/5 border border-white/10 px-4 text-sm text-white focus:outline-none focus:border-brand-500/50 focus:ring-1 focus:ring-brand-500/30 transition-all appearance-none"
                      >
                        <option value="" className="bg-surface-50">
                          {t('contactPage.form.subjectPlaceholder')}
                        </option>
                        {subjects.map((label, i) => (
                          <option key={SUBJECT_VALUES[i]} value={SUBJECT_VALUES[i]} className="bg-surface-50">
                            {label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-white/60 mb-2">
                        {t('contactPage.form.message')} <span className="text-accent-rose">*</span>
                      </label>
                      <textarea
                        value={form.message}
                        onChange={(e) =>
                          setForm({ ...form, message: e.target.value })
                        }
                        rows={5}
                        className="w-full rounded-xl bg-white/5 border border-white/10 px-4 py-3 text-sm text-white placeholder:text-white/50 focus:outline-none focus:border-brand-500/50 focus:ring-1 focus:ring-brand-500/30 transition-all resize-none"
                        placeholder={t('contactPage.form.messagePlaceholder')}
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
                      {t('contactPage.form.send')}
                    </button>

                    <p className="text-[11px] text-white/50 text-center">
                      {t('contactPage.form.demoNote')}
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
