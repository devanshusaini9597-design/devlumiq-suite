"use client";

import { useLandingLocale } from '@/components/providers/LandingLocaleProvider';
import { motion } from "framer-motion";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import {
  Sparkles,
  MapPin,
  Briefcase,
  Clock,
  DollarSign,
  CheckCircle2,
  ArrowRight,
  Users,
  Zap,
  Globe,
  Heart,
  Laptop,
  type LucideIcon,
} from "lucide-react";
import { tList, tIndexed } from '@/lib/landing-i18n-helpers';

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

const PERK_ICONS: LucideIcon[] = [Zap, Globe, Heart, Laptop, Users, Clock];

export default function CareersPage() {
  const { t } = useLandingLocale();

  const perks = tIndexed<{ title: string; desc: string }>(
    t,
    'careersPage.perks',
    6,
    ['title', 'desc'],
  ).map((perk, i) => ({ ...perk, icon: PERK_ICONS[i] }));

  const requirements = tList(t, 'careersPage.job.requirementsItems', 4);
  const niceToHave = tList(t, 'careersPage.job.niceItems', 3);

  return (
    <main className="relative">
      <Navbar />

      {/* Hero */}
      <section className="relative min-h-[55vh] flex items-center justify-center overflow-hidden pt-24 pb-16">
        <div className="absolute inset-0 bg-hero-glow" />
        <div className="absolute top-1/4 left-1/4 w-[500px] h-[500px] rounded-full bg-brand-600/10 blur-[120px]" />

        <div className="relative z-10 max-w-4xl mx-auto px-6 text-center">
          <motion.div
            variants={fadeUp}
            initial="hidden"
            animate="visible"
            custom={0}
            className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full glass-strong mb-8"
          >
            <Sparkles className="w-4 h-4 text-accent-cyan" />
            <span className="text-xs font-semibold tracking-wide text-white/80 uppercase">
              {t('careersPage.badge')}
            </span>
          </motion.div>

          <motion.h1
            variants={fadeUp}
            initial="hidden"
            animate="visible"
            custom={1}
            className="text-4xl sm:text-5xl md:text-6xl font-extrabold tracking-tight leading-[1.1] mb-6"
          >
            <span className="text-white">{t('careersPage.title')}</span>
            <br />
            <span className="gradient-text">{t('careersPage.titleHighlight')}</span>
          </motion.h1>

          <motion.p
            variants={fadeUp}
            initial="hidden"
            animate="visible"
            custom={2}
            className="max-w-2xl mx-auto text-base sm:text-lg md:text-xl text-white/70 leading-relaxed"
          >
            {t('careersPage.sub')}
          </motion.p>
        </div>
      </section>

      {/* Perks */}
      <section className="py-16 relative">
        <div className="section-divider" />
        <div className="max-w-6xl mx-auto px-6 pt-12">
          <motion.div
            variants={fadeUp}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            className="text-center mb-12"
          >
            <h2 className="text-2xl sm:text-3xl font-extrabold text-white mb-3">
              {t('careersPage.perks.title')}{' '}
              <span className="gradient-text-warm">{t('careersPage.perks.titleHighlight')}</span>
            </h2>
            <p className="text-base text-white/60 max-w-xl mx-auto">
              {t('careersPage.perks.sub')}
            </p>
          </motion.div>

          <motion.div
            variants={stagger}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: "-50px" }}
            className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4"
          >
            {perks.map((perk, i) => {
              const Icon = perk.icon;
              return (
                <motion.div
                  key={perk.title}
                  variants={fadeUp}
                  custom={i}
                  className="glass-card bento-glow rounded-2xl p-5"
                >
                  <Icon className="w-5 h-5 text-brand-300 mb-3" />
                  <h3 className="text-sm font-bold text-white mb-1">{perk.title}</h3>
                  <p className="text-xs text-white/60 leading-relaxed">{perk.desc}</p>
                </motion.div>
              );
            })}
          </motion.div>
        </div>
      </section>

      {/* Openings */}
      <section className="py-16 relative">
        <div className="max-w-5xl mx-auto px-4 sm:px-6">
          <motion.div
            variants={fadeUp}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            className="text-center mb-12"
          >
            <h2 className="text-2xl sm:text-3xl font-extrabold text-white mb-3">
              {t('careersPage.openings.title')}{' '}
              <span className="gradient-text">{t('careersPage.openings.titleHighlight')}</span>
            </h2>
            <p className="text-base text-white/60 max-w-xl mx-auto">
              {t('careersPage.openings.sub')}
            </p>
          </motion.div>

          <motion.div
            variants={stagger}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            className="space-y-5"
          >
            <motion.div
              variants={fadeUp}
              custom={0}
              className="glass-card rounded-2xl overflow-hidden"
            >
              <div className="p-5 sm:p-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <Briefcase className="w-3.5 h-3.5 text-brand-400 flex-shrink-0" />
                      <span className="text-[11px] font-semibold text-white/70 uppercase tracking-wider">
                        {t('careersPage.job.team')}
                      </span>
                    </div>
                    <h3 className="text-lg font-bold text-white">{t('careersPage.job.title')}</h3>
                  </div>
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full glass text-[11px] text-white/70 font-medium self-start flex-shrink-0">
                    <Clock className="w-3 h-3 flex-shrink-0" />
                    {t('careersPage.job.type')}
                  </span>
                </div>

                <div className="flex flex-wrap gap-3 mb-4 text-xs text-white/60">
                  <span className="flex items-center gap-1">
                    <MapPin className="w-3 h-3 flex-shrink-0" /> {t('careersPage.job.location')}
                  </span>
                  <span className="flex items-center gap-1">
                    <DollarSign className="w-3 h-3 flex-shrink-0" /> {t('careersPage.job.salary')}
                  </span>
                </div>

                <p className="text-sm text-white/70 leading-relaxed mb-5">{t('careersPage.job.desc')}</p>

                <div className="grid sm:grid-cols-2 gap-5 mb-5">
                  <div>
                    <p className="text-[10px] uppercase tracking-wider text-white/55 font-semibold mb-2">
                      {t('careersPage.job.requirements')}
                    </p>
                    <ul className="space-y-1.5">
                      {requirements.map((r) => (
                        <li key={r} className="flex items-start gap-2 text-xs text-white/70">
                          <CheckCircle2 className="w-3 h-3 text-accent-emerald flex-shrink-0 mt-0.5" />
                          {r}
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <p className="text-[10px] uppercase tracking-wider text-white/55 font-semibold mb-2">
                      {t('careersPage.job.niceToHave')}
                    </p>
                    <ul className="space-y-1.5">
                      {niceToHave.map((r) => (
                        <li key={r} className="flex items-start gap-2 text-xs text-white/70">
                          <CheckCircle2 className="w-3 h-3 text-accent-cyan flex-shrink-0 mt-0.5" />
                          {r}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                <a
                  href="/contact"
                  className="btn-secondary !py-2.5 !px-5 !text-sm"
                >
                  {t('careersPage.job.cta')}
                  <ArrowRight className="w-4 h-4" />
                </a>
              </div>
            </motion.div>
          </motion.div>
        </div>
      </section>

      <Footer />
    </main>
  );
}
