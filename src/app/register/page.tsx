'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Layers, Eye, EyeOff, CheckCircle, AlertCircle, Loader2, ArrowRight, Zap, Users, BarChart3 } from 'lucide-react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import { useLandingLocale } from '@/components/providers/LandingLocaleProvider';
import { tList } from '@/lib/landing-i18n-helpers';

const PERK_ICONS = [Zap, Users, BarChart3];

export default function RegisterPage() {
  const { t } = useLandingLocale();
  const [form, setForm] = useState({
    firstName: '', lastName: '', companyName: '', email: '', password: '', confirmPassword: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<{
    message: string;
    redirect?: string;
  } | null>(null);

  const perks = tList(t, 'registerPage.perks', 3).map((text, i) => ({
    icon: PERK_ICONS[i],
    text,
  }));

  const handleSubmit = async () => {
    setError('');
    if (form.password !== form.confirmPassword) { setError(t('registerPage.error.passwordMatch')); return; }
    if (form.password.length < 8) { setError(t('registerPage.error.passwordLength')); return; }

    setLoading(true);
    try {
      const res = await fetch('/api/register-bundle', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          firstName: form.firstName,
          lastName: form.lastName,
          companyName: form.companyName,
          email: form.email,
          password: form.password,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || t('registerPage.error.failed'));
      } else {
        setResult({ message: data.message, redirect: data.redirect });
        if (data.redirect) {
          setTimeout(() => { window.location.href = data.redirect; }, 1500);
        }
      }
    } catch {
      setError(t('registerPage.error.network'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="relative min-h-screen">
      <Navbar />
      <div className="min-h-screen flex items-center justify-center px-4 pt-24 pb-16">
        <div className="w-full max-w-5xl grid lg:grid-cols-2 gap-12 items-center">
          {/* Left: value prop */}
          <div className="hidden lg:block">
            <div className="flex items-center gap-2.5 mb-8">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-brand-500 to-accent-cyan flex items-center justify-center shadow-glow">
                <Layers className="w-5 h-5 text-white" />
              </div>
              <span className="text-xl font-bold text-white tracking-tight">DevLumiq<span className="gradient-text"> Suite</span></span>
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

          {/* Right: form */}
          <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} className="w-full">
            <div className="bg-white/[0.04] border border-white/10 rounded-2xl overflow-hidden backdrop-blur-sm">
              <div className="px-6 pt-6 pb-4 border-b border-white/5">
                <h2 className="text-lg font-bold text-white">{t('registerPage.formTitle')}</h2>
                <p className="text-sm text-white/50 mt-0.5">{t('registerPage.formSub')}</p>
              </div>

              <AnimatePresence mode="wait">
                {result ? (
                  <motion.div key="success" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="p-6 space-y-5">
                    <div className="flex items-start gap-3">
                      <CheckCircle className="w-6 h-6 text-emerald-400 flex-shrink-0 mt-0.5" />
                      <div>
                        <p className="font-semibold text-white">{t('registerPage.successTitle')}</p>
                        <p className="text-sm text-white/50 mt-0.5">{result.message}</p>
                        <p className="text-xs text-brand-400 mt-2">{t('registerPage.redirecting')}</p>
                      </div>
                    </div>
                    <a href="/portal"
                      className="flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-brand-600 text-white text-sm font-semibold hover:bg-brand-500 transition-colors">
                      {t('registerPage.goPortal')} <ArrowRight className="w-4 h-4" />
                    </a>
                  </motion.div>
                ) : (
                  <motion.div key="form" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="p-6 space-y-4">
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-medium text-white/60 mb-1.5">{t('registerPage.firstName')}</label>
                        <input type="text" value={form.firstName} onChange={e => setForm(f => ({ ...f, firstName: e.target.value }))}
                          className="w-full px-3.5 py-2.5 rounded-xl bg-white/5 border border-white/10 text-white placeholder-white/25 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500/50 focus:border-brand-500/50" />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-white/60 mb-1.5">{t('registerPage.lastName')}</label>
                        <input type="text" value={form.lastName} onChange={e => setForm(f => ({ ...f, lastName: e.target.value }))}
                          className="w-full px-3.5 py-2.5 rounded-xl bg-white/5 border border-white/10 text-white placeholder-white/25 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500/50 focus:border-brand-500/50" />
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-white/60 mb-1.5">{t('registerPage.companyName')}</label>
                      <input type="text" value={form.companyName} onChange={e => setForm(f => ({ ...f, companyName: e.target.value }))}
                        className="w-full px-3.5 py-2.5 rounded-xl bg-white/5 border border-white/10 text-white placeholder-white/25 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500/50 focus:border-brand-500/50" />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-white/60 mb-1.5">{t('registerPage.workEmail')}</label>
                      <input type="email" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
                        className="w-full px-3.5 py-2.5 rounded-xl bg-white/5 border border-white/10 text-white placeholder-white/25 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500/50 focus:border-brand-500/50" />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-white/60 mb-1.5">
                        {t('registerPage.password')} <span className="text-white/30">{t('registerPage.passwordHint')}</span>
                      </label>
                      <div className="relative">
                        <input type={showPassword ? 'text' : 'password'} value={form.password} onChange={e => setForm(f => ({ ...f, password: e.target.value }))}
                          className="w-full px-3.5 py-2.5 pr-10 rounded-xl bg-white/5 border border-white/10 text-white placeholder-white/25 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500/50 focus:border-brand-500/50" />
                        <button type="button" onClick={() => setShowPassword(v => !v)} className="absolute right-3 top-1/2 -translate-y-1/2 text-white/30 hover:text-white/60">
                          {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-white/60 mb-1.5">{t('registerPage.confirmPassword')}</label>
                      <input type={showPassword ? 'text' : 'password'} value={form.confirmPassword} onChange={e => setForm(f => ({ ...f, confirmPassword: e.target.value }))}
                        className="w-full px-3.5 py-2.5 rounded-xl bg-white/5 border border-white/10 text-white placeholder-white/25 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500/50 focus:border-brand-500/50" />
                    </div>
                    {error && (
                      <div className="flex items-start gap-2 p-3 rounded-xl bg-red-500/10 border border-red-500/20">
                        <AlertCircle className="w-4 h-4 text-red-400 mt-0.5 flex-shrink-0" />
                        <p className="text-xs text-red-300">{error}</p>
                      </div>
                    )}
                    <button onClick={handleSubmit}
                      disabled={loading || !form.firstName || !form.lastName || !form.companyName || !form.email || !form.password}
                      className="w-full flex items-center justify-center gap-2 px-5 py-3 rounded-xl text-sm font-semibold text-white bg-brand-600 hover:bg-brand-500 disabled:opacity-40 disabled:cursor-not-allowed transition-colors">
                      {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Zap className="w-4 h-4" />}
                      {loading ? t('registerPage.submitting') : t('registerPage.submit')}
                      {!loading && <ArrowRight className="w-4 h-4" />}
                    </button>
                    <p className="text-xs text-white/25 text-center">
                      {t('registerPage.haveAccount')}{' '}
                      <a href="/login" className="text-brand-400 hover:text-brand-300">{t('registerPage.signIn')}</a>
                    </p>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </motion.div>
        </div>
      </div>
      <Footer />
    </main>
  );
}
