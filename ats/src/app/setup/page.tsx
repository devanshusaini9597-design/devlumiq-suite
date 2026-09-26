'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ShieldCheck, Eye, EyeOff, CheckCircle, AlertCircle, Loader2, ArrowRight, Lock } from 'lucide-react';
import { useLocale } from '@/components/providers/LocaleProvider';
import { PRODUCT_NAME } from '@/lib/product';

export default function SuperAdminSetupPage() {
  const { t } = useLocale();
  const [bootstrapAvailable, setBootstrapAvailable] = useState<boolean | null>(null);
  const [form, setForm] = useState({ name: '', email: '', password: '', confirmPassword: '', bootstrapSecret: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [showSecret, setShowSecret] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    fetch('/api/super-admin/bootstrap')
      .then(r => r.json())
      .then(d => setBootstrapAvailable(d.available))
      .catch(() => setBootstrapAvailable(false));
  }, []);

  const handleSubmit = async () => {
    setError('');
    if (form.password !== form.confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    if (form.password.length < 12) {
      setError('Password must be at least 12 characters.');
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
      if (!res.ok) {
        setError(data.error || 'Setup failed.');
      } else {
        setSuccess(true);
      }
    } catch {
      setError('Network error — check your connection.');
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
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md"
      >
        {/* Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-indigo-600 shadow-lg mb-4">
            <ShieldCheck className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-2xl font-bold text-stone-900">Super Admin Setup</h1>
          <p className="text-stone-500 mt-1 text-sm">{PRODUCT_NAME} — First-run configuration</p>
        </div>

        <div className="bg-white rounded-2xl shadow-xl border border-stone-200 overflow-hidden">
          <AnimatePresence mode="wait">
            {/* Not available */}
            {!bootstrapAvailable && (
              <motion.div key="unavailable" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="p-8 text-center">
                <Lock className="w-12 h-12 text-stone-400 mx-auto mb-4" />
                <h2 className="font-semibold text-stone-800 mb-2">Bootstrap Unavailable</h2>
                <p className="text-sm text-stone-500">
                  A Super Admin already exists, or <code className="bg-stone-100 px-1 rounded text-xs">SUPER_ADMIN_BOOTSTRAP_SECRET</code> is not set in your environment.
                </p>
                <a href="/login" className="mt-6 inline-flex items-center gap-2 text-sm font-medium text-indigo-600 hover:text-indigo-700">
                  Go to login <ArrowRight className="w-4 h-4" />
                </a>
              </motion.div>
            )}

            {/* Success */}
            {bootstrapAvailable && success && (
              <motion.div key="success" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="p-8 text-center">
                <CheckCircle className="w-12 h-12 text-emerald-500 mx-auto mb-4" />
                <h2 className="font-semibold text-stone-800 mb-2">Super Admin Created!</h2>
                <p className="text-sm text-stone-500 mb-6">Your account is ready. You can now log in and access the Super Admin panel.</p>
                <a
                  href="/login"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700 transition-colors"
                >
                  Go to Login <ArrowRight className="w-4 h-4" />
                </a>
              </motion.div>
            )}

            {/* Form */}
            {bootstrapAvailable && !success && (
              <motion.div key="form" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="p-8 space-y-5">
                <div className="flex items-start gap-3 p-3 rounded-xl bg-amber-50 border border-amber-200">
                  <AlertCircle className="w-4 h-4 text-amber-500 mt-0.5 flex-shrink-0" />
                  <p className="text-xs text-amber-700">
                    This page is only accessible once. After a Super Admin exists, it will be permanently disabled.
                  </p>
                </div>

                {/* Name */}
                <div>
                  <label className="block text-xs font-medium text-stone-700 mb-1.5">Full Name</label>
                  <input
                    type="text"
                    value={form.name}
                    onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                    placeholder="Admin Name"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400 focus:border-transparent"
                  />
                </div>

                {/* Email */}
                <div>
                  <label className="block text-xs font-medium text-stone-700 mb-1.5">Email Address</label>
                  <input
                    type="email"
                    value={form.email}
                    onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
                    placeholder="admin@yourcompany.com"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400 focus:border-transparent"
                  />
                </div>

                {/* Password */}
                <div>
                  <label className="block text-xs font-medium text-stone-700 mb-1.5">Password <span className="text-stone-400 font-normal">(min 12 chars)</span></label>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={form.password}
                      onChange={e => setForm(f => ({ ...f, password: e.target.value }))}
                      placeholder="••••••••••••"
                      className="w-full px-3.5 py-2.5 pr-10 rounded-xl border border-stone-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400 focus:border-transparent"
                    />
                    <button type="button" onClick={() => setShowPassword(v => !v)} className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-600">
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {/* Confirm Password */}
                <div>
                  <label className="block text-xs font-medium text-stone-700 mb-1.5">Confirm Password</label>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={form.confirmPassword}
                    onChange={e => setForm(f => ({ ...f, confirmPassword: e.target.value }))}
                    placeholder="••••••••••••"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400 focus:border-transparent"
                  />
                </div>

                {/* Bootstrap Secret */}
                <div>
                  <label className="block text-xs font-medium text-stone-700 mb-1.5">Bootstrap Secret <span className="text-stone-400 font-normal">(from .env)</span></label>
                  <div className="relative">
                    <input
                      type={showSecret ? 'text' : 'password'}
                      value={form.bootstrapSecret}
                      onChange={e => setForm(f => ({ ...f, bootstrapSecret: e.target.value }))}
                      placeholder="SUPER_ADMIN_BOOTSTRAP_SECRET value"
                      className="w-full px-3.5 py-2.5 pr-10 rounded-xl border border-stone-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400 focus:border-transparent"
                    />
                    <button type="button" onClick={() => setShowSecret(v => !v)} className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-600">
                      {showSecret ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {/* Error */}
                {error && (
                  <div className="flex items-start gap-2 p-3 rounded-xl bg-red-50 border border-red-200">
                    <AlertCircle className="w-4 h-4 text-red-500 mt-0.5 flex-shrink-0" />
                    <p className="text-xs text-red-700">{error}</p>
                  </div>
                )}

                {/* Submit */}
                <button
                  onClick={handleSubmit}
                  disabled={loading || !form.name || !form.email || !form.password || !form.bootstrapSecret}
                  className="w-full flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <ShieldCheck className="w-4 h-4" />}
                  {loading ? 'Creating account...' : 'Create Super Admin Account'}
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <p className="text-center text-xs text-stone-400 mt-4">
          {PRODUCT_NAME} · Super Admin Bootstrap
        </p>
      </motion.div>
    </div>
  );
}
