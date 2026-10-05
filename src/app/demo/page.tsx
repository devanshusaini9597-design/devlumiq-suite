'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import Link from 'next/link';
import {
  Play,
  Briefcase,
  Users,
  Shield,
  UserCircle,
  ArrowRight,
  Clock,
  CheckCircle,
  Sparkles,
  Building2,
  Zap,
  Globe,
  Lock,
  Loader2,
} from 'lucide-react';

import { useLandingLocale } from '@/components/providers/LandingLocaleProvider';
import { tList, tIndexed } from '@/lib/landing-i18n-helpers';
import { clientAtsUrl, clientHrmsUrl } from '@/lib/platform-urls';
import { PRODUCT_NAME } from '@/lib/product';
import { SHOW_DEMO_LOGIN } from '@/lib/landing-mode';

/** Map landing-page role ids → app demo role codes */
const ATS_DEMO_ROLES: Record<string, string> = {
  admin: 'ADMIN',
  recruiter: 'RECRUITER',
};
const HRMS_DEMO_ROLES: Record<string, string> = {
  admin: 'HR_ADMIN',
  recruiter: 'RECRUITER',
  hr_manager: 'HR_MANAGER',
  employee: 'EMPLOYEE',
};
const ATS_DEMO_EMAILS: Record<string, string> = {
  admin: 'admin@demo.devlumiq.com',
  recruiter: 'recruiter@demo.devlumiq.com',
};
const HRMS_DEMO_EMAILS: Record<string, string> = {
  admin: 'hradmin@demo.devlumiq.com',
  recruiter: 'recruiter@demo.devlumiq.com',
  hr_manager: 'hrmanager@demo.devlumiq.com',
  employee: 'employee@demo.devlumiq.com',
};

const DEMO_ROLE_META: Array<{
  id: string;
  icon: typeof Shield;
  color: string;
  borderColor: string;
  apps: Array<'ATS' | 'HRMS'>;
}> = [
  {
    id: 'admin',
    icon: Shield,
    color: 'from-brand-500 to-accent-cyan',
    borderColor: 'border-brand-500/30',
    apps: ['ATS', 'HRMS'],
  },
  {
    id: 'recruiter',
    icon: Briefcase,
    color: 'from-teal-500 to-cyan-600',
    borderColor: 'border-teal-500/30',
    apps: ['ATS'],
  },
  {
    id: 'hr_manager',
    icon: Users,
    color: 'from-cyan-500 to-brand-600',
    borderColor: 'border-cyan-500/30',
    apps: ['HRMS'],
  },
  {
    id: 'employee',
    icon: UserCircle,
    color: 'from-emerald-500 to-teal-600',
    borderColor: 'border-emerald-500/30',
    apps: ['HRMS'],
  },
];

const ENTERPRISE_ICONS = [Lock, Globe, Shield, Zap];
const PERK_ICONS = [CheckCircle, Clock, Sparkles];
const PERK_ICON_COLORS = ['text-emerald-400', 'text-cyan-400', 'text-brand-300'];

export default function DemoPage() {
  const { t } = useLandingLocale();
  const router = useRouter();
  const [selectedRole, setSelectedRole] = useState<string | null>(null);
  const [loadingApp, setLoadingApp] = useState<'ats' | 'hrms' | null>(null);

  useEffect(() => {
    if (!SHOW_DEMO_LOGIN) router.replace('/register');
  }, [router]);

  if (!SHOW_DEMO_LOGIN) return null;

  const demoRoles = DEMO_ROLE_META.map((role, i) => ({
    ...role,
    name: t(`demoPage.roles.${i}.name`),
    description: t(`demoPage.roles.${i}.description`),
    features: tList(t, `demoPage.roles.${i}.features`, 4),
  }));

  const enterpriseFeatures = tIndexed<{ label: string; desc: string }>(
    t,
    'demoPage.enterprise.features',
    4,
    ['label', 'desc'],
  ).map((feature, i) => ({ ...feature, icon: ENTERPRISE_ICONS[i] }));

  const perks = tList(t, 'demoPage.perks', 3);
  const loading = loadingApp !== null;

  const handleDemo = (roleId: string, app: 'ats' | 'hrms') => {
    setLoadingApp(app);
    setSelectedRole(roleId);
    if (app === 'ats') {
      const role = ATS_DEMO_ROLES[roleId] || 'RECRUITER';
      const email = encodeURIComponent(ATS_DEMO_EMAILS[roleId] || 'recruiter@demo.devlumiq.com');
      window.location.href = `${clientAtsUrl()}/login?demo=${role}&email=${email}`;
      return;
    }
    const role = HRMS_DEMO_ROLES[roleId] || 'HR_ADMIN';
    const email = encodeURIComponent(HRMS_DEMO_EMAILS[roleId] || 'hradmin@demo.devlumiq.com');
    window.location.href = `${clientHrmsUrl()}/login?demo=${role}&email=${email}`;
  };

  return (
    <main className="relative min-h-screen overflow-x-clip bg-[#020a09] text-white">
      {/* Background — soft brand glow only, no overlapping geometry on text */}
      <div className="pointer-events-none fixed inset-0 -z-10" aria-hidden="true">
        <div className="absolute inset-0 bg-[#020a09]" />
        <div className="absolute -top-24 left-1/2 h-[28rem] w-[28rem] -translate-x-1/2 rounded-full bg-brand-500/15 blur-[120px] sm:h-[36rem] sm:w-[36rem]" />
        <div className="absolute bottom-0 right-0 h-72 w-72 rounded-full bg-accent-cyan/10 blur-[100px] sm:h-96 sm:w-96" />
      </div>

      {/* Header */}
      <header className="relative z-20 border-b border-white/[0.04]">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-4 sm:px-6 sm:py-5">
          <Link href="/" className="group flex min-w-0 items-center gap-2 sm:gap-2.5">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-brand-500 to-accent-cyan sm:h-9 sm:w-9">
              <Zap className="h-4 w-4 text-white" />
            </div>
            <span className="truncate text-base font-bold tracking-tight sm:text-lg">
              {PRODUCT_NAME}
            </span>
          </Link>
          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            <Link
              href="/login?redirect=/portal"
              className="px-2 py-2 text-sm text-white/60 transition-colors hover:text-white sm:px-3"
            >
              {t('demoPage.signIn')}
            </Link>
            <Link
              href="/register"
              className="rounded-lg bg-brand-500 px-3 py-2 text-sm font-semibold text-white transition-colors hover:bg-brand-600 sm:px-4"
            >
              {t('demoPage.getStarted')}
            </Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="relative z-10 px-4 pb-10 pt-10 sm:px-6 sm:pb-14 sm:pt-14 lg:pt-16">
        <div className="mx-auto max-w-3xl text-center">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-5 inline-flex max-w-full items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-3.5 py-1.5 sm:mb-6 sm:px-4 sm:py-2"
          >
            <Play className="h-3.5 w-3.5 shrink-0 text-brand-400 sm:h-4 sm:w-4" />
            <span className="text-xs font-medium text-white/70 sm:text-sm">
              {t('demoPage.badge')}
            </span>
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.05 }}
            className="mb-4 text-[1.75rem] font-black leading-[1.15] tracking-tight min-[400px]:text-4xl sm:mb-5 sm:text-5xl lg:text-[3.25rem]"
          >
            {t('demoPage.title')}{' '}
            <span className="bg-gradient-to-r from-brand-400 to-cyan-400 bg-clip-text text-transparent">
              {t('demoPage.titleHighlight')}
            </span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="mx-auto mb-7 max-w-xl px-1 text-sm leading-relaxed text-white/55 sm:mb-8 sm:text-base md:text-lg"
          >
            {t('demoPage.sub')}
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15 }}
            className="mx-auto flex max-w-lg flex-col items-stretch gap-2.5 sm:max-w-none sm:flex-row sm:flex-wrap sm:items-center sm:justify-center sm:gap-x-6 sm:gap-y-2"
          >
            {perks.map((perk, i) => {
              const Icon = PERK_ICONS[i];
              return (
                <span
                  key={perk}
                  className="inline-flex items-center justify-center gap-2 rounded-lg border border-white/[0.06] bg-white/[0.03] px-3 py-2 text-xs text-white/55 sm:justify-start sm:border-0 sm:bg-transparent sm:px-0 sm:py-0 sm:text-sm"
                >
                  <Icon className={`h-4 w-4 shrink-0 ${PERK_ICON_COLORS[i]}`} />
                  {perk}
                </span>
              );
            })}
          </motion.div>
        </div>
      </section>

      {/* Role Selection */}
      <section className="relative z-10 px-4 pb-14 pt-4 sm:px-6 sm:pb-16 sm:pt-6">
        <div className="mx-auto max-w-6xl">
          <h2 className="mb-6 text-center text-base font-semibold text-white/75 sm:mb-8 sm:text-lg md:text-xl">
            {t('demoPage.chooseRole')}
          </h2>

          <div className="grid grid-cols-1 gap-4 sm:gap-5 lg:grid-cols-2 lg:gap-6">
            {demoRoles.map((role, index) => {
              const Icon = role.icon;
              const isSelected = selectedRole === role.id;

              return (
                <motion.div
                  key={role.id}
                  initial={{ opacity: 0, y: 18 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.08 * index }}
                  className={`relative overflow-hidden rounded-2xl border ${role.borderColor} bg-white/[0.03] p-4 transition-colors hover:bg-white/[0.05] sm:p-5 md:p-6`}
                >
                  <div className="flex flex-col gap-4 min-[480px]:flex-row min-[480px]:items-start min-[480px]:gap-4">
                    <div
                      className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br ${role.color} shadow-lg sm:h-14 sm:w-14`}
                    >
                      <Icon className="h-6 w-6 text-white sm:h-7 sm:w-7" />
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="mb-2 flex flex-wrap items-center gap-2">
                        <h3 className="text-base font-bold text-white sm:text-lg">{role.name}</h3>
                        <div className="flex flex-wrap gap-1">
                          {role.apps.map((app) => (
                            <span
                              key={app}
                              className={`rounded px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${
                                app === 'ATS'
                                  ? 'bg-teal-500/20 text-teal-300'
                                  : 'bg-cyan-500/20 text-cyan-300'
                              }`}
                            >
                              {app}
                            </span>
                          ))}
                        </div>
                      </div>

                      <p className="mb-4 text-sm leading-relaxed text-white/50">
                        {role.description}
                      </p>

                      <ul className="mb-5 grid grid-cols-1 gap-2 min-[420px]:grid-cols-2">
                        {role.features.map((feature) => (
                          <li
                            key={feature}
                            className="flex items-start gap-2 text-xs leading-snug text-white/45"
                          >
                            <CheckCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
                            <span className="min-w-0">{feature}</span>
                          </li>
                        ))}
                      </ul>

                      <div className="flex flex-col gap-2.5 min-[420px]:flex-row">
                        {role.apps.includes('ATS') && (
                          <button
                            type="button"
                            onClick={() => handleDemo(role.id, 'ats')}
                            disabled={loading}
                            className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-teal-500 to-cyan-600 px-4 py-2.5 text-sm font-semibold text-white transition-all hover:from-teal-600 hover:to-cyan-700 disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            {isSelected && loadingApp === 'ats' ? (
                              <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                              <>
                                <Briefcase className="h-4 w-4 shrink-0" />
                                <span>{t('demoPage.tryAts')}</span>
                                <ArrowRight className="h-3.5 w-3.5 shrink-0" />
                              </>
                            )}
                          </button>
                        )}
                        {role.apps.includes('HRMS') && (
                          <button
                            type="button"
                            onClick={() => handleDemo(role.id, 'hrms')}
                            disabled={loading}
                            className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-brand-500 to-cyan-600 px-4 py-2.5 text-sm font-semibold text-white transition-all hover:from-brand-600 hover:to-cyan-700 disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            {isSelected && loadingApp === 'hrms' ? (
                              <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                              <>
                                <Building2 className="h-4 w-4 shrink-0" />
                                <span>{t('demoPage.tryHrms')}</span>
                                <ArrowRight className="h-3.5 w-3.5 shrink-0" />
                              </>
                            )}
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Enterprise Features */}
      <section className="relative z-10 px-4 py-12 sm:px-6 sm:py-16">
        <div className="mx-auto max-w-6xl">
          <div className="mb-8 text-center sm:mb-10">
            <h2 className="mb-2 text-xl font-bold text-white sm:text-2xl">
              {t('demoPage.enterprise.title')}
            </h2>
            <p className="mx-auto max-w-md text-sm text-white/50 sm:text-base">
              {t('demoPage.enterprise.sub')}
            </p>
          </div>

          <div className="grid grid-cols-1 gap-3 min-[480px]:grid-cols-2 lg:grid-cols-4 lg:gap-4">
            {enterpriseFeatures.map((feature, i) => {
              const FeatureIcon = feature.icon;
              return (
                <motion.div
                  key={feature.label}
                  initial={{ opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.06 }}
                  className="rounded-xl border border-white/10 bg-white/[0.03] p-4 text-left min-[480px]:p-5 min-[480px]:text-center"
                >
                  <FeatureIcon className="mb-3 h-7 w-7 text-brand-400 min-[480px]:mx-auto sm:h-8 sm:w-8" />
                  <h3 className="mb-1 text-sm font-semibold text-white sm:text-base">
                    {feature.label}
                  </h3>
                  <p className="text-xs leading-relaxed text-white/40">{feature.desc}</p>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="relative z-10 px-4 py-12 sm:px-6 sm:py-16">
        <div className="mx-auto max-w-2xl rounded-2xl border border-white/10 bg-white/[0.03] px-5 py-8 text-center sm:px-8 sm:py-10">
          <h2 className="mb-3 text-xl font-bold text-white sm:text-2xl">
            {t('demoPage.cta.title')}
          </h2>
          <p className="mx-auto mb-7 max-w-md text-sm leading-relaxed text-white/50 sm:mb-8 sm:text-base">
            {t('demoPage.cta.sub')}
          </p>
          <div className="flex flex-col items-stretch justify-center gap-3 sm:flex-row sm:items-center">
            <Link
              href="/register"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-brand-500 to-cyan-500 px-6 py-3 text-sm font-semibold text-white transition-all hover:from-brand-600 hover:to-cyan-600 sm:px-8"
            >
              {t('demoPage.cta.register')}
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/pricing"
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/15 px-6 py-3 text-sm font-medium text-white/80 transition-all hover:bg-white/5 sm:px-8"
            >
              {t('demoPage.cta.pricing')}
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="relative z-10 border-t border-white/10 px-4 py-6 sm:px-6 sm:py-8">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 text-center text-xs text-white/40 sm:flex-row sm:text-left sm:text-sm">
          <p className="order-2 sm:order-1">
            {t('demoPage.footer.copyright', { year: String(new Date().getFullYear()) })}
          </p>
          <div className="order-1 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 sm:order-2">
            <Link href="/privacy" className="hover:text-white/70">
              {t('demoPage.footer.privacy')}
            </Link>
            <Link href="/terms" className="hover:text-white/70">
              {t('demoPage.footer.terms')}
            </Link>
            <Link href="/contact" className="hover:text-white/70">
              {t('demoPage.footer.contact')}
            </Link>
          </div>
        </div>
      </footer>
    </main>
  );
}
