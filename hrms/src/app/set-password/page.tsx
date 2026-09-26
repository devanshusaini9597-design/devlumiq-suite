'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { Lock, Eye, EyeOff, Loader2, CheckCircle2 } from 'lucide-react';
import Logo from '@/components/Logo';
import { useToast } from '@/components/ui/Toast';
import { useLocale } from '@/components/providers/LocaleProvider';
import LocaleSwitcher from '@/components/LocaleSwitcher';
import { PASSWORD_RULES, validatePassword } from '@/lib/password-validator';
import { PRODUCT_NAME } from '@/lib/product';

export default function SetPasswordPage() {
  const toast = useToast();
  const { t } = useLocale();
  const [token, setToken] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    setToken(params.get('token') || '');
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!token) {
      setError(t('auth.setPassword.err.token'));
      return;
    }
    if (password !== confirmPassword) {
      setError(t('auth.reset.err.match'));
      return;
    }
    const pwErr = validatePassword(password);
    if (pwErr) {
      setError(pwErr);
      return;
    }
    setLoading(true);
    try {
      const res = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || t('auth.setPassword.err.failed'));
        return;
      }
      setSuccess(true);
      toast.success(t('auth.setPassword.successTitle'), t('auth.reset.successBody'));
    } catch {
      setError(t('auth.reset.err.network'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex overflow-x-hidden w-full">
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="hidden lg:flex lg:w-5/12 flex-col justify-between p-12 xl:p-16 bg-gradient-to-br from-stone-900 via-stone-900 to-stone-950 relative overflow-hidden"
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
        <div className="relative">
          <h1 className="text-4xl font-extrabold text-white leading-tight">{t('auth.setPassword.heroTitle')}</h1>
          <p className="text-stone-400 mt-4 text-lg">{t('auth.setPassword.subtitle')}</p>
        </div>
        <div className="relative text-stone-600 text-sm">© {new Date().getFullYear()} {PRODUCT_NAME}</div>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, x: 20 }}
        animate={{ opacity: 1, x: 0 }}
        className="flex-1 flex items-center justify-center px-4 py-8 bg-stone-50"
      >
        <div className="w-full max-w-md">
          <div className="flex justify-end mb-4">
            <LocaleSwitcher />
          </div>
          <div className="rounded-2xl p-6 sm:p-8 bg-white border border-stone-200/80 shadow-[var(--shadow-elevated)]">
            {!success ? (
              <>
                <h2 className="text-2xl font-extrabold text-stone-900 mb-1">{t('auth.setPassword.title')}</h2>
                <p className="text-stone-500 text-sm mb-6">{t('auth.setPassword.subtitle')}</p>
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div>
                    <label className="block text-sm font-semibold text-stone-700 mb-1.5">
                      {t('auth.reset.password')}
                    </label>
                    <div className="relative">
                      <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400" />
                      <input
                        type={showPassword ? 'text' : 'password'}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="w-full pl-11 pr-12 py-3.5 rounded-xl border border-stone-200 bg-stone-50/50 focus:border-brand-500 outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((p) => !p)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 p-2 text-stone-400"
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                    {password.length > 0 && (
                      <div className="flex flex-wrap gap-2 mt-2">
                        {PASSWORD_RULES.map((r) => (
                          <span
                            key={r.label}
                            className={`text-[11px] ${r.test(password) ? 'text-emerald-600' : 'text-stone-400'}`}
                          >
                            {r.label}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-stone-700 mb-1.5">
                      {t('auth.reset.confirm')}
                    </label>
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      className="w-full px-4 py-3.5 rounded-xl border border-stone-200 bg-stone-50/50 focus:border-brand-500 outline-none"
                    />
                  </div>
                  {error && <p className="text-sm text-red-600">{error}</p>}
                  <button
                    type="submit"
                    disabled={loading}
                    className="btn-cta-primary w-full py-4 rounded-xl font-bold flex items-center justify-center gap-2 disabled:opacity-70"
                  >
                    {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : t('auth.setPassword.submit')}
                  </button>
                </form>
              </>
            ) : (
              <div className="text-center py-4">
                <CheckCircle2 className="w-12 h-12 text-emerald-500 mx-auto mb-4" />
                <h2 className="text-2xl font-extrabold text-stone-900 mb-2">{t('auth.setPassword.successTitle')}</h2>
                <p className="text-stone-500 text-sm mb-6">{t('auth.reset.successBody')}</p>
                <Link href="/login" className="font-bold text-brand-600 hover:text-brand-700">
                  {t('auth.reset.goLogin')}
                </Link>
              </div>
            )}
          </div>
        </div>
      </motion.div>
    </div>
  );
}
