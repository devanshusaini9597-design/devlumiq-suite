"use client";

import { useLandingLocale } from '@/components/providers/LandingLocaleProvider';
import { useMemo } from "react";
import { motion } from "framer-motion";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import {
  Sparkles,
  CheckCircle2,
  Zap,
  ArrowRight,
  GitBranch,
  Calendar,
  Users,
  Briefcase,
  Building2,
  Globe,
  Smartphone,
  BarChart3,
  Shield,
  type LucideIcon,
} from "lucide-react";
import { tIndexed } from '@/lib/landing-i18n-helpers';

const fadeUp = {
  hidden: { opacity: 0, y: 40 },
  visible: (i: number = 0) => ({
    opacity: 1,
    y: 0,
    transition: { duration: 0.6, delay: i * 0.1, ease: [0.25, 0.46, 0.45, 0.94] },
  }),
};

const QUARTER_ITEM_ICONS: LucideIcon[][] = [
  [Shield, Zap, Globe, Briefcase],
  [Users, BarChart3, Smartphone, Building2],
  [Globe, Calendar, Briefcase, Shield],
  [Smartphone, BarChart3, Users, Globe],
];

const QUARTER_ITEM_DONE: boolean[][] = [
  [true, true, true, true],
  [true, true, true, true],
  [true, true, true, true],
  [false, false, false, false],
];

export default function RoadmapPage() {
  const { t } = useLandingLocale();

  const quarters = useMemo(() => {
    return tIndexed<{ quarter: string; status: string }>(
      t,
      'roadmapPage.quarters',
      4,
      ['quarter', 'status'],
    ).map((q, qi) => ({
      ...q,
      items: tIndexed<{ title: string; desc: string }>(
        t,
        `roadmapPage.quarters.${qi}.items`,
        4,
        ['title', 'desc'],
      ).map((item, ii) => ({
        ...item,
        icon: QUARTER_ITEM_ICONS[qi][ii],
        done: QUARTER_ITEM_DONE[qi][ii],
      })),
    }));
  }, [t]);

  const statusLabel = (status: string) => {
    if (status === 'completed') return t('roadmapPage.status.shipped');
    if (status === 'in-progress') return t('roadmapPage.status.inProgress');
    return t('roadmapPage.status.planned');
  };

  return (
    <main className="relative">
      <Navbar />

      {/* Hero */}
      <section className="relative min-h-[50vh] flex items-center justify-center overflow-hidden pt-24 pb-12">
        <div className="absolute inset-0 bg-hero-glow" />
        <div className="absolute top-1/4 right-1/4 w-[500px] h-[500px] rounded-full bg-accent-cyan/8 blur-[100px]" />

        <div className="relative z-10 max-w-4xl mx-auto px-4 sm:px-6 text-center">
          <motion.div
            variants={fadeUp}
            initial="hidden"
            animate="visible"
            custom={0}
            className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full glass-strong mb-8"
          >
            <GitBranch className="w-4 h-4 text-accent-cyan" />
            <span className="text-xs font-semibold tracking-wide text-white/80 uppercase">
              {t('roadmapPage.badge')}
            </span>
          </motion.div>

          <motion.h1
            variants={fadeUp}
            initial="hidden"
            animate="visible"
            custom={1}
            className="text-4xl sm:text-5xl md:text-6xl font-extrabold tracking-tight leading-[1.1] mb-6"
          >
            <span className="text-white">{t('roadmapPage.title')}</span>
            <br />
            <span className="gradient-text">{t('roadmapPage.titleHighlight')}</span>
          </motion.h1>

          <motion.p
            variants={fadeUp}
            initial="hidden"
            animate="visible"
            custom={2}
            className="max-w-2xl mx-auto text-base sm:text-lg md:text-xl text-white/50 leading-relaxed"
          >
            {t('roadmapPage.sub')}
          </motion.p>
        </div>
      </section>

      {/* Timeline */}
      <section className="py-16 relative">
        <div className="section-divider" />
        <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-12">
          <div className="space-y-16">
            {quarters.map((q, qi) => (
              <motion.div
                key={q.quarter}
                variants={fadeUp}
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true }}
                custom={qi}
              >
                {/* Quarter header */}
                <div className="flex items-center gap-4 mb-8">
                  <div
                    className={`w-3 h-3 rounded-full flex-shrink-0 ${
                      q.status === "completed"
                        ? "bg-accent-emerald"
                        : q.status === "in-progress"
                        ? "bg-accent-amber animate-pulse"
                        : "bg-white/20"
                    }`}
                  />
                  <h2 className="text-2xl font-bold text-white">{q.quarter}</h2>
                  <span
                    className={`text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full ${
                      q.status === "completed"
                        ? "bg-accent-emerald/15 text-accent-emerald"
                        : q.status === "in-progress"
                        ? "bg-accent-amber/15 text-accent-amber"
                        : "bg-white/10 text-white/40"
                    }`}
                  >
                    {statusLabel(q.status)}
                  </span>
                </div>

                {/* Items grid */}
                <div className="grid sm:grid-cols-2 gap-4">
                  {q.items.map((item, ii) => {
                    const Icon = item.icon;
                    return (
                      <motion.div
                        key={item.title}
                        variants={fadeUp}
                        custom={ii}
                        className="glass-card rounded-2xl p-6 flex items-start gap-4"
                      >
                        <div
                          className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${
                            item.done
                              ? "bg-accent-emerald/15"
                              : "bg-white/5"
                          }`}
                        >
                          <Icon
                            className={`w-5 h-5 ${
                              item.done ? "text-accent-emerald" : "text-white/55"
                            }`}
                          />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <h3 className="text-sm font-bold text-white">
                              {item.title}
                            </h3>
                            {item.done && (
                              <CheckCircle2 className="w-3.5 h-3.5 text-accent-emerald flex-shrink-0" />
                            )}
                          </div>
                          <p className="text-xs text-white/40 leading-relaxed">
                            {item.desc}
                          </p>
                        </div>
                      </motion.div>
                    );
                  })}
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Contribute */}
      <section className="py-16 relative">
        <div className="section-divider" />
        <div className="max-w-4xl mx-auto px-4 sm:px-6 pt-12 text-center">
          <motion.div
            variants={fadeUp}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
          >
            <div className="glass-card rounded-2xl p-8 md:p-12">
              <Sparkles className="w-8 h-8 text-accent-cyan mx-auto mb-4" />
              <h2 className="text-2xl sm:text-3xl font-extrabold text-white mb-4">
                {t('roadmapPage.cta.title')}
              </h2>
              <p className="text-sm sm:text-base text-white/40 max-w-lg mx-auto mb-8">
                {t('roadmapPage.cta.sub')}
              </p>
              <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
                <a
                  href="/contact"
                  className="btn-primary"
                >
                  <Zap className="w-5 h-5" />
                  {t('roadmapPage.cta.button')}
                </a>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      <Footer />
    </main>
  );
}
