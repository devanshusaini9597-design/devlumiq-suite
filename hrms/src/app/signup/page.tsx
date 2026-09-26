'use client';

import { useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import {
  ArrowRight, ArrowLeft, Mail, Lock, User, Shield, Eye, EyeOff, Loader2,
  Building2, CheckCircle2, Users, BarChart3, CalendarDays, FileCheck,
} from 'lucide-react';
import Logo from '@/components/Logo';
import { useToast } from '@/components/ui/Toast';
import { useLocale } from '@/components/providers/LocaleProvider';
import LocaleSwitcher from '@/components/LocaleSwitcher';
import { HrmsRole } from '@/lib/hrms-db';
import { writeHrmsSession } from '@/lib/authSession';
import { getRoleDefaultRoute } from '@/lib/hrms-permissions';
import { PASSWORD_RULES, validatePassword } from '@/lib/password-validator';
import { PRODUCT_NAME } from '@/lib/product';

export default function SignupPage() {
  const toast = useToast();
  const { t } = useLocale();
  const [companyName, setCompanyName] = useState('');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<{
    companyName?: string;
    name?: string;
    email?: string;
    password?: string;
  }>({});

  const features = [
    { icon: Users, label: t('auth.signup.feature.employees') },
    { icon: CalendarDays, label: t('auth.signup.feature.leave') },
    { icon: BarChart3, label: t('auth.signup.feature.payroll') },
    { icon: FileCheck, label: t('auth.signup.feature.onboarding') },
  ];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const errs: typeof fieldErrors = {};
    if (!companyName.trim()) errs.companyName = t('auth.signup.err.company');
    if (!name.trim()) errs.name = t('auth.signup.err.name');
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      errs.email = t('auth.signup.err.email');
    }
    const pwErr = validatePassword(password);
    if (pwErr) errs.password = pwErr;
    if (Object.keys(errs).length) {
      setFieldErrors(errs);
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/auth/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          companyName: companyName.trim(),
          name: name.trim(),
          email: email.trim(),
          password,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? t('auth.signup.err.failed'));
        toast.error(t('auth.signup.err.failed'), data.error ?? t('auth.signup.err.network'));
        return;
      }
      writeHrmsSession({
        email: data.email,
        name: data.name,
        role: data.role as HrmsRole,
        userId: data.id,
        companyId: data.companyId,
        companyName: data.companyName,
      });
      toast.success(t('auth.signup.toast.ok'), t('auth.signup.toast.welcome', { name: data.name }));
      window.location.href = getRoleDefaultRoute(data.role as HrmsRole);
    } catch {
      setError(t('auth.signup.err.network'));
      toast.error(t('auth.signup.err.failed'), t('auth.signup.err.network'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex overflow-x-hidden w-full">
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.5 }}
        className="hidden lg:flex lg:w-5/12 flex-col justify-between p-12 xl:p-16 bg-gradient-to-br from-stone-900 via-stone-900 to-stone-950 relative overflow-hidden"
      >
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_50%_at_50%_0%,rgba(13,148,136,0.15),transparent)]" />
        <div className="relative flex items-center gap-2">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-brand-500 to-teal-600 flex items-center justify-center shadow-lg shadow-brand-500/30">
            <Logo className="w-5 h-5 text-white" />
          </div>
          <span className="font-extrabold text-xl text-white">
            {PRODUCT_NAME}
          </span>
        </div>
        <div className="relative">
          <h1 className="text-4xl xl:text-5xl font-extrabold text-white leading-tight tracking-tight">
            {t('auth.signup.heroTitle')}
          </h1>
          <p className="text-stone-400 mt-4 text-lg leading-relaxed">{t('auth.signup.heroSub')}</p>
          <div className="mt-8 space-y-3">
            {features.map(({ icon: Icon, label }) => (
              <div key={label} className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-brand-500/20 flex items-center justify-center shrink-0">
                  <Icon className="w-4 h-4 text-brand-300" />
                </div>
                <span className="text-stone-300 text-sm font-medium">{label}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="relative text-stone-600 text-sm">© {new Date().getFullYear()} {PRODUCT_NAME}</div>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, x: 20 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.5, delay: 0.1 }}
        className="flex-1 flex items-start sm:items-center justify-center px-4 py-8 sm:p-8 lg:p-12 bg-stone-50"
      >
        <div className="w-full max-w-lg">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
            <div className="lg:hidden inline-flex items-center gap-2">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-brand-500 to-teal-600 flex items-center justify-center">
                <Logo className="w-4 h-4 text-white" />
              </div>
              <span className="font-extrabold text-lg text-stone-900">
                {PRODUCT_NAME}
              </span>
            </div>
            <div className="flex items-center gap-2 ml-auto">
              <LocaleSwitcher />
              <Link
                href="/"
                className="inline-flex items-center gap-1.5 text-sm font-medium text-stone-500 hover:text-stone-800 transition-colors"
              >
                <ArrowLeft className="w-4 h-4" /> {t('login.backToHome')}
              </Link>
            </div>
          </div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="rounded-2xl p-6 sm:p-8 bg-white shadow-[var(--shadow-elevated)] border border-stone-200/80"
          >
            <h2 className="text-2xl sm:text-3xl font-extrabold text-stone-900 mb-1">
              {t('auth.signup.title')}
            </h2>
            <p className="text-stone-500 mb-6 font-medium text-sm">{t('auth.signup.subtitle')}</p>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-semibold text-stone-700 mb-1.5">
                  {t('auth.signup.company')}
                </label>
                <div className="relative">
                  <Building2 className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400" />
                  <input
                    type="text"
                    value={companyName}
                    onChange={(e) => {
                      setCompanyName(e.target.value);
                      setFieldErrors((p) => ({ ...p, companyName: undefined }));
                    }}
                    className={`w-full pl-11 pr-4 py-3.5 rounded-xl border bg-stone-50/50 focus:bg-white focus:ring-2 focus:ring-brand-500/15 outline-none font-medium text-stone-900 transition-all ${
                      fieldErrors.companyName ? 'border-red-400' : 'border-stone-200 focus:border-brand-500'
                    }`}
                  />
                </div>
                {fieldErrors.companyName && (
                  <p className="text-sm text-red-600 mt-1">{fieldErrors.companyName}</p>
                )}
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-stone-700 mb-1.5">
                    {t('auth.signup.yourName')}
                  </label>
                  <div className="relative">
                    <User className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400" />
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => {
                        setName(e.target.value);
                        setFieldErrors((p) => ({ ...p, name: undefined }));
                      }}
                      className={`w-full pl-11 pr-4 py-3.5 rounded-xl border bg-stone-50/50 focus:bg-white focus:ring-2 focus:ring-brand-500/15 outline-none font-medium text-stone-900 transition-all ${
                        fieldErrors.name ? 'border-red-400' : 'border-stone-200 focus:border-brand-500'
                      }`}
                    />
                  </div>
                  {fieldErrors.name && <p className="text-sm text-red-600 mt-1">{fieldErrors.name}</p>}
                </div>
                <div>
                  <label className="block text-sm font-semibold text-stone-700 mb-1.5">
                    {t('auth.signup.email')}
                  </label>
                  <div className="relative">
                    <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400" />
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => {
                        setEmail(e.target.value);
                        setFieldErrors((p) => ({ ...p, email: undefined }));
                      }}
                      className={`w-full pl-11 pr-4 py-3.5 rounded-xl border bg-stone-50/50 focus:bg-white focus:ring-2 focus:ring-brand-500/15 outline-none font-medium text-stone-900 transition-all ${
                        fieldErrors.email ? 'border-red-400' : 'border-stone-200 focus:border-brand-500'
                      }`}
                    />
                  </div>
                  {fieldErrors.email && <p className="text-sm text-red-600 mt-1">{fieldErrors.email}</p>}
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-stone-700 mb-1.5">
                  {t('auth.signup.password')}
                </label>
                <div className="relative">
                  <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      setFieldErrors((p) => ({ ...p, password: undefined }));
                    }}
                    className={`w-full pl-11 pr-12 py-3.5 rounded-xl border bg-stone-50/50 focus:bg-white focus:ring-2 focus:ring-brand-500/15 outline-none font-medium text-stone-900 transition-all ${
                      fieldErrors.password ? 'border-red-400' : 'border-stone-200 focus:border-brand-500'
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((p) => !p)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-2 rounded-lg text-stone-400 hover:text-stone-600 hover:bg-stone-100 transition-colors"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                {fieldErrors.password && (
                  <p className="text-sm text-red-600 mt-1">{fieldErrors.password}</p>
                )}
                {password.length > 0 && (
                  <div className="flex flex-wrap gap-3 mt-2">
                    {PASSWORD_RULES.map((r) => (
                      <span
                        key={r.label}
                        className={`flex items-center gap-1 text-[11px] font-medium ${
                          r.test(password) ? 'text-emerald-600' : 'text-stone-400'
                        }`}
                      >
                        <CheckCircle2
                          className={`w-3 h-3 ${r.test(password) ? 'text-emerald-500' : 'text-stone-300'}`}
                        />
                        {r.label}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {error && (
                <p className="text-sm font-medium text-red-600" role="alert">
                  {error}
                </p>
              )}

              <motion.button
                type="submit"
                disabled={loading}
                whileTap={{ scale: loading ? 1 : 0.98 }}
                className="btn-cta-primary w-full py-4 rounded-xl font-bold text-base shadow-lg shadow-brand-500/25 flex items-center justify-center gap-2 disabled:opacity-70 mt-2"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    {t('auth.signup.submit')}…
                  </>
                ) : (
                  <>
                    {t('auth.signup.submit')} <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </motion.button>
            </form>

            <p className="text-center mt-5 text-sm text-stone-500">
              {t('auth.signup.haveAccount')}{' '}
              <Link href="/login" className="font-bold text-brand-600 hover:text-brand-700">
                {t('auth.signup.signIn')}
              </Link>
            </p>
          </motion.div>

          <p className="text-center text-xs text-stone-400 mt-5">
            <Shield className="w-3 h-3 inline -mt-0.5" /> Secure
          </p>
        </div>
      </motion.div>
    </div>
  );
}
