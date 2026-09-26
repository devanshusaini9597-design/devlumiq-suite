'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Layers, Eye, EyeOff, CheckCircle, AlertCircle, Loader2, ArrowRight,
  Zap, Users, BarChart3, X, ExternalLink, Sparkles, ShieldCheck,
} from 'lucide-react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import { useLandingLocale } from '@/components/providers/LandingLocaleProvider';
import { tList } from '@/lib/landing-i18n-helpers';
import { SAAS_PLANS, formatMkd, isPaidSaasPlan, type SaasPlanId } from '@/lib/saas-plans';
import { PRODUCT_NAME } from '@/lib/product';

const PERK_ICONS = [Zap, Users, BarChart3];
const ATS_PUBLIC = process.env.NEXT_PUBLIC_ATS_URL || '';
const HRMS_PUBLIC = process.env.NEXT_PUBLIC_HRMS_URL || '';
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type TFn = (key: string, vars?: Record<string, string>) => string;

function readIntendedPlan(): SaasPlanId {
  if (typeof window === 'undefined') return 'FREE';
  try {
    const raw = (new URLSearchParams(window.location.search).get('plan') || 'FREE').toUpperCase();
    if (isPaidSaasPlan(raw) || raw === 'FREE') return raw as SaasPlanId;
  } catch { /* ignore */ }
  return 'FREE';
}

function validateWorkspaceForm(
  form: {
    firstName: string;
    lastName: string;
    companyName: string;
    email: string;
    password: string;
    confirmPassword: string;
  },
  t: TFn,
): string | null {
  if (!form.firstName.trim() || form.firstName.trim().length < 2) {
    return t('registerPage.error.firstName');
  }
  if (!form.lastName.trim() || form.lastName.trim().length < 2) {
    return t('registerPage.error.lastName');
  }
  if (!form.companyName.trim() || form.companyName.trim().length < 2) {
    return t('registerPage.error.orgName');
  }
  const email = form.email.trim().toLowerCase();
  if (!email || !EMAIL_RE.test(email)) {
    return t('registerPage.error.workEmail');
  }
  if (form.password.length < 8) {
    return t('registerPage.error.passwordLength');
  }
  if (form.password !== form.confirmPassword) {
    return t('registerPage.error.passwordMatch');
  }
  return null;
}

export default function RegisterPage() {
  const { t } = useLandingLocale();
  const [intendedPlan, setIntendedPlan] = useState<SaasPlanId>('FREE');
  const planMeta = SAAS_PLANS[intendedPlan];

  useEffect(() => {
    setIntendedPlan(readIntendedPlan());
  }, []);

  const [form, setForm] = useState({
    firstName: '', lastName: '', companyName: '', email: '', password: '', confirmPassword: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [error, setError] = useState('');
  const [errorTitle, setErrorTitle] = useState('');
  const [result, setResult] = useState<{
    message: string;
    redirect?: string;
    atsUrl?: string;
    hrmsUrl?: string;
  } | null>(null);

  useEffect(() => {
    if (countdown === null) return;
    if (countdown <= 0) {
      window.location.href = result?.redirect || '/portal';
      return;
    }
    const id = window.setTimeout(() => setCountdown((c) => (c === null ? null : c - 1)), 1000);
    return () => window.clearTimeout(id);
  }, [countdown, result?.redirect]);

  const perks = tList(t, 'registerPage.perks', 3).map((text, i) => ({
    icon: PERK_ICONS[i],
    text,
  }));

  const showError = (title: string, body: string) => {
    setErrorTitle(title);
    setError(body);
  };

  const handleSubmit = async () => {
    setError('');
    const localError = validateWorkspaceForm(form, t);
    if (localError) {
      showError(t('registerPage.error.reviewTitle'), localError);
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/register-bundle', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          firstName: form.firstName.trim(),
          lastName: form.lastName.trim(),
          companyName: form.companyName.trim(),
          email: form.email.trim().toLowerCase(),
          password: form.password,
          intendedPlan,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showError(
          data.title || t('registerPage.error.unableTitle'),
          data.error || t('registerPage.error.failed'),
        );
      } else {
        const upgrade = isPaidSaasPlan(intendedPlan)
          ? `/portal/billing?upgrade=${intendedPlan}`
          : (data.redirect || '/portal');
        setResult({
          message: data.message,
          redirect: upgrade,
          atsUrl: data.ats?.url || ATS_PUBLIC,
          hrmsUrl: data.hrms?.url || HRMS_PUBLIC,
        });
        setCountdown(isPaidSaasPlan(intendedPlan) ? 5 : 8);
      }
    } catch {
      showError(
        t('registerPage.error.connectionTitle'),
        t('registerPage.error.connectionBody'),
      );
    } finally {
      setLoading(false);
    }
  };

  const go = (url: string) => {
    setCountdown(null);
    window.location.href = url;
  };

  const canSubmit =
    !!form.firstName &&
    !!form.lastName &&
    !!form.companyName &&
    !!form.email &&
    !!form.password &&
    !!form.confirmPassword;

  return (
    <main className="relative min-h-screen">
      <Navbar />
      <div className="min-h-screen flex items-center justify-center px-4 pt-24 pb-16">
        <div className="w-full max-w-5xl grid lg:grid-cols-2 gap-12 items-center">
          <div className="hidden lg:block">
            <div className="flex items-center gap-2.5 mb-8">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-brand-500 to-accent-cyan flex items-center justify-center shadow-glow">
                <Layers className="w-5 h-5 text-white" />
              </div>
              <span className="text-xl font-bold text-white tracking-tight">{PRODUCT_NAME}</span>
            </div>
            <h1 className="text-3xl sm:text-4xl font-black text-white leading-tight mb-4">
              {t('registerPage.headline1')}<br />
              <span className="gradient-text">{t('registerPage.headline2')}</span>
            </h1>
            <p className="text-white/50 mb-10 leading-relaxed">
              {t('registerPage.sub')}
            </p>
            <div className="space-y-4">
              {perks.map((perk, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.12 }}
                  className="flex items-center gap-3"
                >
                  <div className="w-9 h-9 rounded-lg bg-brand-500/15 border border-brand-500/20 flex items-center justify-center flex-shrink-0">
                    <perk.icon className="w-4 h-4 text-brand-400" />
                  </div>
                  <span className="text-sm text-white/70">{perk.text}</span>
                </motion.div>
              ))}
            </div>
          </div>

          <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} className="w-full">
            <div className="bg-white/[0.04] border border-white/10 rounded-2xl overflow-hidden backdrop-blur-sm">
              <div className="px-6 pt-6 pb-4 border-b border-white/5 flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold text-white">{t('registerPage.formTitle')}</h2>
                  <p className="text-sm text-white/50 mt-0.5">{t('registerPage.formSub')}</p>
                </div>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-emerald-500/15 text-emerald-300 border border-emerald-500/25 shrink-0">
                  <ShieldCheck className="w-3 h-3" />
                  {intendedPlan === 'FREE'
                    ? t('registerPage.freePlan')
                    : t('registerPage.planStartsFree', { plan: planMeta.name })}
                </span>
              </div>

              {isPaidSaasPlan(intendedPlan) && (
                <div className="mx-6 mt-4 rounded-xl border border-brand-500/25 bg-brand-500/10 px-4 py-3 text-xs text-white/70 leading-relaxed">
                  {t('registerPage.planSelected', {
                    plan: planMeta.name,
                    price: formatMkd(planMeta.monthlyPrice),
                  })}
                </div>
              )}

              <div className="p-6 space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-white/60 mb-1.5">{t('registerPage.firstName')}</label>
                    <input type="text" autoComplete="given-name" value={form.firstName} onChange={e => setForm(f => ({ ...f, firstName: e.target.value }))}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-white/5 border border-white/10 text-white placeholder-white/25 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500/50 focus:border-brand-500/50" />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-white/60 mb-1.5">{t('registerPage.lastName')}</label>
                    <input type="text" autoComplete="family-name" value={form.lastName} onChange={e => setForm(f => ({ ...f, lastName: e.target.value }))}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-white/5 border border-white/10 text-white placeholder-white/25 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500/50 focus:border-brand-500/50" />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-white/60 mb-1.5">{t('registerPage.orgName')}</label>
                  <input type="text" autoComplete="organization" value={form.companyName} onChange={e => setForm(f => ({ ...f, companyName: e.target.value }))}
                    placeholder={t('registerPage.companyPlaceholder')}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-white/5 border border-white/10 text-white placeholder-white/25 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500/50 focus:border-brand-500/50" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-white/60 mb-1.5">{t('registerPage.workEmail')}</label>
                  <input type="email" autoComplete="email" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
                    placeholder={t('registerPage.workEmailPlaceholder')}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-white/5 border border-white/10 text-white placeholder-white/25 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500/50 focus:border-brand-500/50" />
                  <p className="text-[11px] text-white/30 mt-1.5">
                    {t('registerPage.emailHint')}
                  </p>
                </div>
                <div>
                  <label className="block text-xs font-medium text-white/60 mb-1.5">
                    {t('registerPage.password')} <span className="text-white/30">{t('registerPage.passwordHint')}</span>
                  </label>
                  <div className="relative">
                    <input type={showPassword ? 'text' : 'password'} autoComplete="new-password" value={form.password} onChange={e => setForm(f => ({ ...f, password: e.target.value }))}
                      className="w-full px-3.5 py-2.5 pr-10 rounded-xl bg-white/5 border border-white/10 text-white placeholder-white/25 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500/50 focus:border-brand-500/50" />
                    <button type="button" onClick={() => setShowPassword(v => !v)} className="absolute right-3 top-1/2 -translate-y-1/2 text-white/30 hover:text-white/60" aria-label={showPassword ? t('registerPage.hidePassword') : t('registerPage.showPassword')}>
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-white/60 mb-1.5">{t('registerPage.confirmPassword')}</label>
                  <input type={showPassword ? 'text' : 'password'} autoComplete="new-password" value={form.confirmPassword} onChange={e => setForm(f => ({ ...f, confirmPassword: e.target.value }))}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-white/5 border border-white/10 text-white placeholder-white/25 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500/50 focus:border-brand-500/50" />
                </div>

                <div className="rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3">
                  <div className="flex items-center justify-between gap-3 flex-wrap">
                    <div className="flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-brand-400" />
                      <div>
                        <p className="text-sm font-semibold text-white">{t('registerPage.includedPlan')}</p>
                        <p className="text-[11px] text-white/40 mt-0.5">{t('registerPage.includedPlanDesc')}</p>
                      </div>
                    </div>
                    <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-emerald-500/15 text-emerald-300 border border-emerald-500/25">
                      {t('registerPage.free')}
                    </span>
                  </div>
                  <p className="text-[11px] text-white/35 mt-2.5 leading-relaxed">
                    {t('registerPage.includedPlanNote')}
                  </p>
                </div>

                <button onClick={handleSubmit}
                  disabled={loading || !canSubmit}
                  className="w-full flex items-center justify-center gap-2 px-5 py-3 rounded-xl text-sm font-semibold text-white bg-brand-600 hover:bg-brand-500 disabled:opacity-40 disabled:cursor-not-allowed transition-colors">
                  {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Zap className="w-4 h-4" />}
                  {loading ? t('registerPage.submitting') : t('registerPage.submit')}
                  {!loading && <ArrowRight className="w-4 h-4" />}
                </button>
                <p className="text-xs text-white/25 text-center">
                  {t('registerPage.haveAccount')}{' '}
                  <a href="/login?redirect=/portal" className="text-brand-400 hover:text-brand-300">{t('registerPage.signIn')}</a>
                </p>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
      <Footer />

      <AnimatePresence>
        {error && (
          <motion.div
            key="error-modal"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[80] flex items-center justify-center p-4"
          >
            <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={() => setError('')} />
            <motion.div
              initial={{ opacity: 0, y: 16, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8 }}
              className="relative w-full max-w-md rounded-2xl border border-white/10 bg-slate-950 shadow-2xl overflow-hidden"
              role="dialog"
              aria-modal="true"
              aria-labelledby="register-error-title"
            >
              <div className="px-6 pt-6 pb-4 flex items-start gap-3">
                <div className="w-11 h-11 rounded-full bg-red-500/15 border border-red-500/30 flex items-center justify-center shrink-0">
                  <AlertCircle className="w-5 h-5 text-red-400" />
                </div>
                <div className="min-w-0 flex-1 pt-0.5">
                  <h3 id="register-error-title" className="text-lg font-bold text-white">{errorTitle}</h3>
                  <p className="text-sm text-white/55 mt-1.5 leading-relaxed">{error}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setError('')}
                  className="p-1.5 rounded-lg text-white/40 hover:text-white hover:bg-white/5"
                  aria-label={t('registerPage.close')}
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="px-6 pb-6 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setError('')}
                  className="px-4 py-2.5 rounded-xl text-sm font-semibold text-white bg-white/10 hover:bg-white/15 border border-white/10"
                >
                  {t('registerPage.close')}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {result && (
          <motion.div
            key="success-modal"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[80] flex items-center justify-center p-4"
          >
            <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" />
            <motion.div
              initial={{ opacity: 0, y: 16, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8 }}
              className="relative w-full max-w-md rounded-2xl border border-white/10 bg-slate-950 shadow-2xl overflow-hidden"
            >
              <div className="px-6 pt-6 pb-4 border-b border-white/10 flex items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <div className="w-11 h-11 rounded-full bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center shrink-0">
                    <CheckCircle className="w-5 h-5 text-emerald-400" />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-white">{t('registerPage.successTitle')}</h3>
                    <p className="text-sm text-white/50 mt-1">{result.message}</p>
                    {form.companyName && (
                      <div className="mt-3 flex items-center gap-2 flex-wrap">
                        <p className="text-sm text-white/80 font-medium">{form.companyName.trim()}</p>
                        <span className="inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-emerald-500/15 text-emerald-300 border border-emerald-500/25">
                          {t('registerPage.free')}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => { setCountdown(null); setResult(null); }}
                  className="p-1.5 rounded-lg text-white/40 hover:text-white hover:bg-white/5"
                  aria-label={t('registerPage.close')}
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-6 space-y-3">
                <p className="text-xs text-white/40 leading-relaxed">
                  {t('registerPage.successBody')}
                </p>
                <button
                  type="button"
                  onClick={() => go(result.redirect || '/portal')}
                  className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-brand-600 text-white text-sm font-semibold hover:bg-brand-500"
                >
                  {t('registerPage.successContinue')} <ArrowRight className="w-4 h-4" />
                </button>
                <div className="grid grid-cols-2 gap-2">
                  {result.atsUrl && (
                    <a
                      href={result.atsUrl}
                      className="flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl border border-white/10 text-xs font-medium text-white/70 hover:bg-white/5"
                    >
                      {t('registerPage.openAts')} <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                  {result.hrmsUrl && (
                    <a
                      href={result.hrmsUrl}
                      className="flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl border border-white/10 text-xs font-medium text-white/70 hover:bg-white/5"
                    >
                      {t('registerPage.openHrms')} <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
                {countdown !== null && (
                  <p className="text-center text-[11px] text-white/35 pt-1">
                    {t('registerPage.redirectCountdown', { n: String(countdown) })}
                  </p>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </main>
  );
}
