"use client";

import { useLandingLocale } from '@/components/providers/LandingLocaleProvider';
import { useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import {
  Briefcase,
  Building2,
  FolderKanban,
  Brain,
  CalendarDays,
  Mail,
  Globe,
  MousePointerClick,
  BarChart3,
  Users,
  Clock,
  DollarSign,
  Star,
  ClipboardCheck,
  GraduationCap,
  Receipt,
  Shield,
  Zap,
  Check,
  Sparkles,
  Search,
  FileText,
  MessageSquare,
  Award,
  TrendingUp,
  Laptop,
  Smartphone,
  Lock,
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

const ATS_ICONS: LucideIcon[] = [
  FolderKanban, Brain, Brain, CalendarDays, Mail, Globe,
  MousePointerClick, BarChart3, Search, FileText, MessageSquare, Award,
];

const HRMS_ICONS: LucideIcon[] = [
  Users, Clock, CalendarDays, DollarSign, Star, ClipboardCheck,
  GraduationCap, Receipt, Laptop, Shield, Smartphone, TrendingUp,
];

const SHARED_ICONS: LucideIcon[] = [Lock, Shield, Zap, Globe];

const ATS_STATUS_KEYS = ['live','live','live','live','live','live','live','live','live','live','live','live'] as const;
const HRMS_STATUS_KEYS = ['live','live','live','live','live','live','live','live','live','live','live','live'] as const;

function buildTabFeatures(
  t: (key: string) => string,
  prefix: 'ats' | 'hrms',
  count: number,
  icons: LucideIcon[],
) {
  return Array.from({ length: count }, (_, i) => ({
    icon: icons[i],
    title: t(`featuresPage.${prefix}.features.${i}.title`),
    desc: t(`featuresPage.${prefix}.features.${i}.desc`),
    tags: [
      t(`featuresPage.${prefix}.features.${i}.tags.0`),
      t(`featuresPage.${prefix}.features.${i}.tags.1`),
    ],
  }));
}

export default function FeaturesPage() {
  const { t } = useLandingLocale();
  const [activeTab, setActiveTab] = useState<"ats" | "hrms">("ats");

  const atsFeatures = useMemo(() => buildTabFeatures(t, 'ats', 12, ATS_ICONS), [t]);
  const hrmsFeatures = useMemo(() => buildTabFeatures(t, 'hrms', 12, HRMS_ICONS), [t]);
  const sharedFeatures = useMemo(
    () => tIndexed<{ title: string; desc: string }>(t, 'featuresPage.shared.items', 4, ['title', 'desc'])
      .map((item, i) => ({ ...item, icon: SHARED_ICONS[i] })),
    [t],
  );

  const features = activeTab === "ats" ? atsFeatures : hrmsFeatures;

  const checklistGroups = useMemo(() => [
    {
      title: t('featuresPage.checklist.atsTitle'),
      items: tList(t, 'featuresPage.checklist.atsItems', 12),
      statusKeys: ATS_STATUS_KEYS,
      statusPrefix: 'featuresPage.checklist.atsStatus',
    },
    {
      title: t('featuresPage.checklist.hrmsTitle'),
      items: tList(t, 'featuresPage.checklist.hrmsItems', 12),
      statusKeys: HRMS_STATUS_KEYS,
      statusPrefix: 'featuresPage.checklist.hrmsStatus',
    },
  ], [t]);

  return (
    <main className="relative">
      <Navbar />

      {/* Hero */}
      <section className="relative min-h-[55vh] flex items-center justify-center overflow-hidden pt-24 pb-16">
        <div className="absolute inset-0 bg-hero-glow" />
        <div className="absolute top-1/4 left-1/4 w-[500px] h-[500px] rounded-full bg-brand-600/10 blur-[120px]" />

        <div className="relative z-10 max-w-4xl mx-auto px-4 sm:px-6 text-center">
          <motion.div
            variants={fadeUp}
            initial="hidden"
            animate="visible"
            custom={0}
            className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full glass-strong mb-8"
          >
            <Sparkles className="w-4 h-4 text-accent-cyan" />
            <span className="text-xs font-semibold tracking-wide text-white/80 uppercase">
              {t('featuresPage.badge')}
            </span>
          </motion.div>

          <motion.h1
            variants={fadeUp}
            initial="hidden"
            animate="visible"
            custom={1}
            className="text-4xl sm:text-5xl md:text-6xl font-extrabold tracking-tight leading-[1.1] mb-6"
          >
            <span className="text-white">{t('featuresPage.title')}</span>
            <br />
            <span className="gradient-text">{t('featuresPage.titleHighlight')}</span>
          </motion.h1>

          <motion.p
            variants={fadeUp}
            initial="hidden"
            animate="visible"
            custom={2}
            className="max-w-2xl mx-auto text-base sm:text-lg md:text-xl text-white/50 leading-relaxed"
          >
            {t('featuresPage.sub')}
          </motion.p>
        </div>
      </section>

      {/* Tabs + Feature Grid */}
      <section className="py-16 relative overflow-hidden">
        <div className="section-divider" />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-12">
          <motion.div
            variants={fadeUp}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            className="flex justify-center mb-14 px-2"
          >
            <div className="inline-flex flex-wrap justify-center p-1 rounded-xl glass-strong gap-1">
              <button
                onClick={() => setActiveTab("ats")}
                className={`px-4 sm:px-6 py-2.5 sm:py-3 rounded-lg text-xs sm:text-sm font-semibold transition-all duration-300 whitespace-nowrap ${
                  activeTab === "ats"
                    ? "bg-brand-500 text-white shadow-glow"
                    : "text-white/50 hover:text-white/80"
                }`}
              >
                <span className="flex items-center gap-2">
                  <Briefcase className="w-4 h-4 hidden sm:block flex-shrink-0" />
                  <span className="hidden sm:inline">{t('featuresPage.tab.ats')}</span>
                  <span className="sm:hidden">{t('featuresPage.tab.atsShort')}</span>
                </span>
              </button>
              <button
                onClick={() => setActiveTab("hrms")}
                className={`px-4 sm:px-6 py-2.5 sm:py-3 rounded-lg text-xs sm:text-sm font-semibold transition-all duration-300 whitespace-nowrap ${
                  activeTab === "hrms"
                    ? "bg-brand-500 text-white shadow-glow"
                    : "text-white/50 hover:text-white/80"
                }`}
              >
                <span className="flex items-center gap-2">
                  <Building2 className="w-4 h-4 hidden sm:block flex-shrink-0" />
                  <span className="hidden sm:inline">{t('featuresPage.tab.hrms')}</span>
                  <span className="sm:hidden">{t('featuresPage.tab.hrmsShort')}</span>
                </span>
              </button>
            </div>
          </motion.div>

          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              variants={stagger}
              initial="hidden"
              animate="visible"
              exit={{ opacity: 0, y: 10 }}
              className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5"
            >
              {features.map((f, i) => {
                const Icon = f.icon;
                return (
                  <motion.div
                    key={f.title}
                    variants={fadeUp}
                    custom={i}
                    className="glass-card bento-glow rounded-2xl p-6 group"
                  >
                    <div className="flex items-start justify-between mb-4">
                      <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-brand-500/20 to-accent-cyan/10 flex items-center justify-center">
                        <Icon className="w-5 h-5 text-brand-300" />
                      </div>
                      <div className="flex gap-1.5">
                        {f.tags.map((tag) => (
                          <span
                            key={tag}
                            className="px-1.5 py-0.5 rounded text-[10px] glass text-white/60"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                    </div>
                    <h3 className="text-sm font-bold text-white mb-2">
                      {f.title}
                    </h3>
                    <p className="text-xs text-white/60 leading-relaxed">
                      {f.desc}
                    </p>
                  </motion.div>
                );
              })}
            </motion.div>
          </AnimatePresence>
        </div>
      </section>

      {/* Shared Infrastructure */}
      <section className="py-20 relative">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <motion.div
            variants={fadeUp}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            className="text-center mb-14"
          >
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full glass-strong mb-5">
              <Zap className="w-3.5 h-3.5 text-accent-amber" />
              <span className="text-[11px] font-semibold tracking-widest text-white/60 uppercase">
                {t('featuresPage.shared.badge')}
              </span>
            </div>
            <h2 className="text-3xl sm:text-4xl md:text-5xl font-extrabold text-white mb-5">
              {t('featuresPage.shared.title')}{' '}
              <span className="gradient-text-warm">{t('featuresPage.shared.titleHighlight')}</span>
            </h2>
            <p className="max-w-xl mx-auto text-base sm:text-lg text-white/60 px-2">
              {t('featuresPage.shared.sub')}
            </p>
          </motion.div>

          <motion.div
            variants={stagger}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: "-50px" }}
            className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5"
          >
            {sharedFeatures.map((f, i) => {
              const Icon = f.icon;
              return (
                <motion.div
                  key={f.title}
                  variants={fadeUp}
                  custom={i}
                  className="glass-card bento-glow rounded-2xl p-6"
                >
                  <div className="w-11 h-11 rounded-xl bg-brand-500/15 flex items-center justify-center mb-4">
                    <Icon className="w-5 h-5 text-brand-300" />
                  </div>
                  <h3 className="text-sm font-bold text-white mb-2">
                    {f.title}
                  </h3>
                  <p className="text-xs text-white/60 leading-relaxed">
                    {f.desc}
                  </p>
                </motion.div>
              );
            })}
          </motion.div>
        </div>
      </section>

      {/* Feature checklist */}
      <section className="py-20 relative">
        <div className="section-divider" />
        <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-16">
          <motion.div
            variants={fadeUp}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            className="text-center mb-14"
          >
            <h2 className="text-3xl sm:text-4xl font-extrabold text-white mb-5">
              {t('featuresPage.checklist.title')}{' '}
              <span className="gradient-text">{t('featuresPage.checklist.titleHighlight')}</span>
            </h2>
            <p className="max-w-xl mx-auto text-base text-white/60">
              {t('featuresPage.checklist.sub')}
            </p>
          </motion.div>

          <div className="grid md:grid-cols-2 gap-6">
            {checklistGroups.map((group) => (
              <motion.div
                key={group.title}
                variants={fadeUp}
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true }}
                className="glass-card rounded-2xl p-6 md:p-8"
              >
                <h3 className="text-lg font-bold text-white mb-6">
                  {group.title}
                </h3>
                <ul className="space-y-3.5">
                  {group.items.map((label, i) => {
                    const statusKey = group.statusKeys[i];
                    const statusLabel = t(`${group.statusPrefix}.${i}`);
                    return (
                      <li
                        key={label}
                        className="flex items-center justify-between text-sm"
                      >
                        <span className="flex items-center gap-2.5 text-white/60">
                          <Check className="w-4 h-4 text-accent-emerald flex-shrink-0" />
                          {label}
                        </span>
                        <span
                          className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${
                            statusKey === "live"
                              ? "bg-accent-emerald/15 text-accent-emerald"
                              : statusKey === "ready"
                              ? "bg-accent-cyan/15 text-accent-cyan"
                              : "bg-white/10 text-white/60"
                          }`}
                        >
                          {statusLabel}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      <Footer />
    </main>
  );
}
