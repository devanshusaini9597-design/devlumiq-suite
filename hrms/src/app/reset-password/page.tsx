'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { Lock, Eye, EyeOff, Loader2, CheckCircle2, Sparkles } from 'lucide-react';
import Logo from '@/components/Logo';
import { useToast } from '@/components/ui/Toast';
import { PASSWORD_RULES, validatePassword } from '@/lib/password-validator';

export default function ResetPasswordPage() {
  const toast = useToast();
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
      setError('Invalid or missing reset token.');
      return;
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match.');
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
        setError(data.error || 'Failed to reset password.');
        return;
      }

      setSuccess(true);
      toast.success('Password updated!', 'You can now sign in with your new password.');
    } catch {
      setError('Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex overflow-x-hidden w-full">
      {/* Left — Branding */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.5 }}
        className="hidden lg:flex lg:w-5/12 flex-col justify-between p-12 xl:p-16 bg-gradient-to-br from-stone-900 via-stone-900 to-stone-950 relative overflow-hidden"
      >
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_50%_at_50%_0%,rgba(13,148,136,0.15),transparent)]" />
        <div className="absolute top-20 right-10 w-64 h-64 bg-brand-500/20 rounded-full blur-3xl" />
        <div className="relative flex items-center gap-2">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-brand-500 to-teal-600 flex items-center justify-center shadow-lg shadow-brand-500/30">
            <Logo className="w-5 h-5 text-white" />
          </div>
          <span className="font-extrabold text-xl text-white">Workflow.mk <span className="text-brand-300">HRMS</span></span>
        </div>
        <div className="relative">
          <h1 className="text-4xl xl:text-5xl font-extrabold text-white leading-tight tracking-tight">
            Create a new<br /><span className="text-gradient">secure password</span>
          </h1>
          <p className="text-stone-400 mt-4 text-lg leading-relaxed">
            Choose a strong password to keep your HRMS workspace secure.
          </p>
        </div>
        <div className="relative text-stone-600 text-sm">© {new Date().getFullYear()} Workflow.mk HRMS · All rights reserved</div>
      </motion.div>

      {/* Right — Form */}
      <motion.div
        initial={{ opacity: 0, x: 20 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.5, delay: 0.1 }}
        className="flex-1 flex items-start sm:items-center justify-center px-4 py-8 sm:p-8 lg:p-12 bg-stone-50"
      >
        <div className="w-full max-w-md">
          <div className="lg:hidden flex items-center justify-between gap-3 mb-6">
            <div className="inline-flex items-center gap-2">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-brand-500 to-teal-600 flex items-center justify-center">
                <Logo className="w-4 h-4 text-white" />
              </div>
              <span className="font-extrabold text-lg text-stone-900">Workflow.mk <span className="text-brand-600">HRMS</span></span>
            </div>
          </div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="rounded-2xl p-6 sm:p-8 bg-white shadow-[var(--shadow-elevated)] border border-stone-200/80"
          >
            {!success ? (
              <>
                <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-brand-50 to-teal-50 border border-brand-100 flex items-center justify-center mb-6">
                  <Lock className="w-7 h-7 text-brand-600" />
                </div>

                <h2 className="text-2xl sm:text-3xl font-extrabold text-stone-900 mb-1">Reset password</h2>
                <p className="text-stone-500 mb-6 font-medium text-sm">Enter a new password for your account.</p>

                <form onSubmit={handleSubmit} className="space-y-4">
                  <div>
                    <label className="block text-sm font-semibold text-stone-700 mb-1.5">New password</label>
                    <div className="relative">
                      <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400" />
                      <input
                        type={showPassword ? 'text' : 'password'}
                        value={password}
                        onChange={(e) => { setPassword(e.target.value); setError(''); }}
                        placeholder="Min. 8 characters"
                        className="w-full pl-11 pr-12 py-3.5 rounded-xl border bg-stone-50/50 focus:bg-white focus:ring-2 focus:ring-brand-500/15 outline-none font-medium text-stone-900 transition-all placeholder:text-stone-400 border-stone-200 focus:border-brand-500"
                      />
                      <button type="button" onClick={() => setShowPassword((p) => !p)} className="absolute right-3 top-1/2 -translate-y-1/2 p-2 rounded-lg text-stone-400 hover:text-stone-600 hover:bg-stone-100 transition-colors">
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                    {password.length > 0 && (
                      <div className="flex gap-3 mt-2">
                        {PASSWORD_RULES.map((r) => (
                          <span key={r.label} className={`flex items-center gap-1 text-[11px] font-medium ${r.test(password) ? 'text-emerald-600' : 'text-stone-400'}`}>
                            <CheckCircle2 className={`w-3 h-3 ${r.test(password) ? 'text-emerald-500' : 'text-stone-300'}`} />
                            {r.label}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-stone-700 mb-1.5">Confirm password</label>
                    <div className="relative">
                      <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400" />
                      <input
                        type={showPassword ? 'text' : 'password'}
                        value={confirmPassword}
                        onChange={(e) => { setConfirmPassword(e.target.value); setError(''); }}
                        placeholder="Repeat your password"
                        className="w-full pl-11 pr-4 py-3.5 rounded-xl border bg-stone-50/50 focus:bg-white focus:ring-2 focus:ring-brand-500/15 outline-none font-medium text-stone-900 transition-all placeholder:text-stone-400 border-stone-200 focus:border-brand-500"
                      />
                    </div>
                  </div>

                  {error && <p className="text-sm font-medium text-red-600" role="alert">{error}</p>}

                  <motion.button
                    type="submit"
                    disabled={loading || !token}
                    whileTap={{ scale: loading ? 1 : 0.98 }}
                    className="btn-cta-primary w-full py-4 rounded-xl font-bold text-base shadow-lg shadow-brand-500/25 flex items-center justify-center gap-2 disabled:opacity-70 mt-2"
                  >
                    {loading ? <><Loader2 className="w-5 h-5 animate-spin" />Updating password…</> : <>Update password</>}
                  </motion.button>
                </form>
              </>
            ) : (
              <div className="text-center py-4">
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ type: 'spring', damping: 15 }}
                  className="w-20 h-20 rounded-full bg-gradient-to-br from-emerald-50 to-teal-50 border border-emerald-200 flex items-center justify-center mx-auto mb-6"
                >
                  <CheckCircle2 className="w-10 h-10 text-emerald-500" />
                </motion.div>
                <h2 className="text-2xl font-extrabold text-stone-900 mb-2">Password updated!</h2>
                <p className="text-stone-500 mb-6">Your password has been reset successfully. You can now sign in.</p>
                <Link href="/login" className="inline-flex items-center justify-center gap-2 w-full py-3.5 rounded-xl font-bold text-sm bg-gradient-to-r from-brand-500 to-teal-500 text-white shadow-lg hover:shadow-brand-500/35 transition-all">
                  Sign in
                </Link>
              </div>
            )}
          </motion.div>

          <p className="text-center text-xs text-stone-400 mt-5">
            <Sparkles className="w-3 h-3 inline -mt-0.5" /> Secure password reset · Token expires in 1 hour
          </p>
        </div>
      </motion.div>
    </div>
  );
}
