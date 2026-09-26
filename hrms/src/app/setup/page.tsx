'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ShieldCheck, Eye, EyeOff, CheckCircle, AlertCircle, Loader2, ArrowRight, Lock } from 'lucide-react';
import { useLocale } from '@/components/providers/LocaleProvider';
import LocaleSwitcher from '@/components/LocaleSwitcher';

export default function SuperAdminSetupPage() {
  const { t } = useLocale();
  const [bootstrapAvailable, setBootstrapAvailable] = useState<boolean | null>(null);
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
    bootstrapSecret: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [showSecret, setShowSecret] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    fetch('/api/super-admin/bootstrap')
      .then((r) => r.json())
      .then((d) => setBootstrapAvailable(d.available))
      .catch(() => setBootstrapAvailable(false));
  }, []);

  const handleSubmit = async () => {
    setError('');
    if (form.password !== form.confirmPassword) {
      setError(t('auth.setup.err.match'));
      return;
    }
    if (form.password.length < 12) {
      setError(t('auth.setup.err.length'));
      return;
    }
    setLoading(true);
    try {
      const res = await fetch('/api/super-admin/bootstrap', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: form.name,
          email: form.email,
          password: form.password,
          bootstrapSecret: form.bootstrapSecret,
        }),
      });
      const data = await res.json();
      if (!res.ok) setError(data.error || t('auth.setup.err.failed'));
      else setSuccess(true);
    } catch {
      setError(t('auth.setup.err.network'));
    } finally {
      setLoading(false);
    }
  };

  if (bootstrapAvailable === null) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-stone-50">
        <Loader2 className="w-6 h-6 animate-spin text-indigo-500" />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-indigo-50 via-white to-purple-50 p-4">
      <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-md">
        <div className="flex justify-end mb-4">
          <LocaleSwitcher />
        </div>
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-indigo-600 shadow-lg mb-4">
            <ShieldCheck className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-2xl font-bold text-stone-900">{t('auth.setup.title')}</h1>
          <p className="text-stone-500 mt-1 text-sm">{t('auth.setup.subtitle')}</p>
        </div>

        <div className="bg-white rounded-2xl shadow-xl border border-stone-200 overflow-hidden">
          <AnimatePresence mode="wait">
            {!bootstrapAvailable && (
              <motion.div key="unavailable" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="p-8 text-center">
                <Lock className="w-12 h-12 text-stone-400 mx-auto mb-4" />
                <h2 className="font-semibold text-stone-800 mb-2">{t('auth.setup.unavailable')}</h2>
                <p className="text-sm text-stone-500">{t('auth.setup.unavailableBody')}</p>
                <a
                  href="/login"
                  className="mt-6 inline-flex items-center gap-2 text-sm font-medium text-indigo-600 hover:text-indigo-700"
                >
                  {t('auth.setup.goLogin')} <ArrowRight className="w-4 h-4" />
                </a>
              </motion.div>
            )}
            {bootstrapAvailable && success && (
              <motion.div key="success" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="p-8 text-center">
                <CheckCircle className="w-12 h-12 text-emerald-500 mx-auto mb-4" />
                <h2 className="font-semibold text-stone-800 mb-2">{t('auth.setup.created')}</h2>
                <p className="text-sm text-stone-500 mb-6">{t('auth.setup.createdBody')}</p>
                <a
                  href="/login"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700"
                >
                  {t('auth.setup.goLogin')} <ArrowRight className="w-4 h-4" />
                </a>
              </motion.div>
            )}
            {bootstrapAvailable && !success && (
              <motion.div key="form" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="p-8 space-y-5">
                <div className="flex items-start gap-3 p-3 rounded-xl bg-amber-50 border border-amber-200">
                  <AlertCircle className="w-4 h-4 text-amber-500 mt-0.5 flex-shrink-0" />
                  <p className="text-xs text-amber-700">{t('auth.setup.warning')}</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-stone-700 mb-1">{t('auth.setup.name')}</label>
                  <input
                    className="w-full px-3 py-2.5 rounded-xl border border-stone-200"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-stone-700 mb-1">{t('auth.setup.email')}</label>
                  <input
                    type="email"
                    className="w-full px-3 py-2.5 rounded-xl border border-stone-200"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-stone-700 mb-1">{t('auth.setup.password')}</label>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      className="w-full px-3 py-2.5 rounded-xl border border-stone-200 pr-10"
                      value={form.password}
                      onChange={(e) => setForm({ ...form, password: e.target.value })}
                    />
                    <button
                      type="button"
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400"
                      onClick={() => setShowPassword((p) => !p)}
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-stone-700 mb-1">{t('auth.setup.confirm')}</label>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    className="w-full px-3 py-2.5 rounded-xl border border-stone-200"
                    value={form.confirmPassword}
                    onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-stone-700 mb-1">{t('auth.setup.secret')}</label>
                  <div className="relative">
                    <input
                      type={showSecret ? 'text' : 'password'}
                      className="w-full px-3 py-2.5 rounded-xl border border-stone-200 pr-10"
                      value={form.bootstrapSecret}
                      onChange={(e) => setForm({ ...form, bootstrapSecret: e.target.value })}
                    />
                    <button
                      type="button"
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400"
                      onClick={() => setShowSecret((p) => !p)}
                    >
                      {showSecret ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
                {error && <p className="text-sm text-red-600">{error}</p>}
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => void handleSubmit()}
                  className="w-full py-3 rounded-xl bg-indigo-600 text-white font-semibold flex items-center justify-center gap-2 disabled:opacity-70"
                >
                  {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : t('auth.setup.submit')}
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </motion.div>
    </div>
  );
}
