'use client';

import { useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { ArrowRight, Mail, Shield, KeyRound, CheckCircle2, Loader2 } from 'lucide-react';
import Logo from '@/components/Logo';
import { useToast } from '@/components/ui/Toast';
import { useLocale } from '@/components/providers/LocaleProvider';
import LocaleSwitcher from '@/components/LocaleSwitcher';
import { email as validateEmail } from '@/lib/validation';
import { PRODUCT_NAME } from '@/lib/product';

export default function ForgotPasswordPage() {
  const toast = useToast();
  const { t } = useLocale();
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [fieldError, setFieldError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFieldError('');

    const emailErr = validateEmail(email);
    if (emailErr) {
      setFieldError(emailErr);
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim() }),
      });
      const data = await res.json();

      if (!res.ok) {
        setFieldError(data.error || t('auth.forgot.err.send'));
        toast.error(t('auth.forgot.err.send'), data.error || t('auth.forgot.err.network'));
        return;
      }

      setSubmitted(true);
      toast.success(t('auth.forgot.sentTitle'), t('auth.forgot.sentBody', { email }));
    } catch {
      setFieldError(t('auth.forgot.err.network'));
      toast.error(t('auth.forgot.err.network'), t('auth.forgot.err.network'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex overflow-x-hidden w-full">
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="hidden lg:flex lg:w-1/2 flex-col justify-between p-12 xl:p-16 bg-gradient-to-br from-stone-900 via-stone-900 to-stone-950 relative overflow-hidden"
      >
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_50%_at_50%_0%,rgba(13,148,136,0.15),transparent)]" />
        <div className="relative flex items-center gap-2">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-brand-500 to-teal-600 flex items-center justify-center">
            <Logo className="w-5 h-5 text-white" />
          </div>
          <span className="font-extrabold text-xl text-white">
            {PRODUCT_NAME}
          </span>
        </div>
        <div className="relative max-w-md">
          <div className="w-16 h-16 rounded-2xl bg-brand-500/20 border border-brand-500/30 flex items-center justify-center mb-6">
            <KeyRound className="w-8 h-8 text-brand-400" />
          </div>
          <h1 className="text-4xl font-extrabold text-white leading-tight">{t('auth.forgot.title')}</h1>
          <p className="text-stone-400 mt-4 text-lg leading-relaxed">{t('auth.forgot.subtitle')}</p>
          <div className="mt-8 inline-flex items-center gap-2 px-4 py-2 bg-white/5 rounded-xl border border-white/10">
            <Shield className="w-4 h-4 text-brand-400" />
            <span className="text-sm text-stone-300">Secure</span>
          </div>
        </div>
        <div className="relative text-stone-600 text-sm">© {new Date().getFullYear()} {PRODUCT_NAME}</div>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, x: 20 }}
        animate={{ opacity: 1, x: 0 }}
        className="flex-1 flex items-center justify-center p-4 sm:p-8 lg:p-12 bg-stone-50"
      >
        <div className="w-full max-w-md">
          <div className="flex items-center justify-between mb-8">
            <div className="lg:hidden inline-flex items-center gap-2">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-brand-500 to-teal-600 flex items-center justify-center">
                <Logo className="w-5 h-5 text-white" />
              </div>
              <span className="font-extrabold text-xl text-stone-900">{PRODUCT_NAME}</span>
            </div>
            <LocaleSwitcher />
          </div>

          <div className="rounded-2xl p-8 sm:p-10 bg-white shadow-[var(--shadow-elevated)] border border-stone-200/80">
            {!submitted ? (
              <>
                <div className="w-14 h-14 rounded-2xl bg-brand-50 border border-brand-100 flex items-center justify-center mb-6">
                  <Mail className="w-7 h-7 text-brand-600" />
                </div>
                <h2 className="text-2xl sm:text-3xl font-extrabold text-stone-900 mb-2">
                  {t('auth.forgot.title')}
                </h2>
                <p className="text-stone-500 mb-8 font-medium text-sm">{t('auth.forgot.subtitle')}</p>

                <form onSubmit={handleSubmit} className="space-y-4">
                  <div>
                    <label className="block text-sm font-semibold text-stone-700 mb-1.5">
                      {t('auth.forgot.email')}
                    </label>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => {
                        setEmail(e.target.value);
                        setFieldError('');
                      }}
                      className={`w-full px-4 py-3.5 rounded-xl border bg-stone-50/50 focus:bg-white focus:ring-2 focus:ring-brand-500/15 outline-none font-medium ${
                        fieldError ? 'border-red-400' : 'border-stone-200 focus:border-brand-500'
                      }`}
                    />
                    {fieldError && <p className="text-sm text-red-600 mt-1">{fieldError}</p>}
                  </div>
                  <button
                    type="submit"
                    disabled={loading}
                    className="btn-cta-primary w-full py-4 rounded-xl font-bold flex items-center justify-center gap-2 disabled:opacity-70"
                  >
                    {loading ? (
                      <Loader2 className="w-5 h-5 animate-spin" />
                    ) : (
                      <>
                        {t('auth.forgot.submit')} <ArrowRight className="w-4 h-4" />
                      </>
                    )}
                  </button>
                </form>
              </>
            ) : (
              <div className="text-center py-4">
                <div className="w-14 h-14 rounded-2xl bg-emerald-50 border border-emerald-100 flex items-center justify-center mx-auto mb-6">
                  <CheckCircle2 className="w-7 h-7 text-emerald-600" />
                </div>
                <h2 className="text-2xl font-extrabold text-stone-900 mb-2">{t('auth.forgot.sentTitle')}</h2>
                <p className="text-stone-500 text-sm mb-6">
                  {t('auth.forgot.sentBody', { email })}
                </p>
              </div>
            )}

            <p className="text-center mt-6 text-sm text-stone-500">
              <Link href="/login" className="font-bold text-brand-600 hover:text-brand-700">
                {t('auth.forgot.backLogin')}
              </Link>
            </p>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
