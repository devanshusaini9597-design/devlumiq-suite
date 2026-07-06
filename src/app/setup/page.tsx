'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Crown, Loader2, AlertCircle, Shield } from 'lucide-react';

export default function PlatformSetupPage() {
  const router = useRouter();
  const [available, setAvailable] = useState<boolean | null>(null);
  const [form, setForm] = useState({ name: '', email: '', password: '', bootstrapSecret: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    fetch('/api/platform/bootstrap')
      .then((r) => r.json())
      .then((d) => setAvailable(d.available))
      .catch(() => setAvailable(false));
  }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await fetch('/api/platform/bootstrap', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Setup failed');
        return;
      }
      router.push(data.redirect || '/super-admin');
    } catch {
      setError('Network error');
    } finally {
      setLoading(false);
    }
  };

  if (available === null) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-950">
        <Loader2 className="w-8 h-8 text-brand-400 animate-spin" />
      </div>
    );
  }

  if (!available) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-950 px-4">
        <div className="text-center max-w-md">
          <Shield className="w-12 h-12 text-white/30 mx-auto mb-4" />
          <h1 className="text-xl font-bold text-white mb-2">Setup complete</h1>
          <p className="text-white/50 text-sm mb-6">Platform operator already exists. Sign in to access the command center.</p>
          <a href="/login?redirect=/super-admin" className="inline-block px-6 py-3 rounded-xl bg-brand-600 text-white text-sm font-semibold hover:bg-brand-500">
            Sign in
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-950 px-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="inline-flex w-14 h-14 rounded-2xl bg-gradient-to-br from-amber-500 to-orange-600 items-center justify-center mb-4">
            <Crown className="w-7 h-7 text-white" />
          </div>
          <h1 className="text-2xl font-black text-white">Platform Operator Setup</h1>
          <p className="text-sm text-white/50 mt-2">Create the unified Super Admin account (one-time)</p>
        </div>

        <form onSubmit={submit} className="bg-white/[0.04] border border-white/10 rounded-2xl p-6 space-y-4">
          <div>
            <label className="block text-xs text-white/60 mb-1">Full name</label>
            <input required value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              className="w-full px-3 py-2.5 rounded-xl bg-white/5 border border-white/10 text-white text-sm" />
          </div>
          <div>
            <label className="block text-xs text-white/60 mb-1">Email</label>
            <input type="email" required value={form.email} onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
              className="w-full px-3 py-2.5 rounded-xl bg-white/5 border border-white/10 text-white text-sm" />
          </div>
          <div>
            <label className="block text-xs text-white/60 mb-1">Password (min 12 chars)</label>
            <input type="password" required minLength={12} value={form.password} onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))}
              className="w-full px-3 py-2.5 rounded-xl bg-white/5 border border-white/10 text-white text-sm" />
          </div>
          <div>
            <label className="block text-xs text-white/60 mb-1">Bootstrap secret (from .suite-secrets.json)</label>
            <input type="password" required value={form.bootstrapSecret} onChange={(e) => setForm((f) => ({ ...f, bootstrapSecret: e.target.value }))}
              className="w-full px-3 py-2.5 rounded-xl bg-white/5 border border-white/10 text-white text-sm font-mono" />
          </div>

          {error && (
            <div className="flex items-start gap-2 p-3 rounded-xl bg-red-500/10 border border-red-500/20">
              <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
              <p className="text-xs text-red-300">{error}</p>
            </div>
          )}

          <button type="submit" disabled={loading}
            className="w-full py-3 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-semibold text-sm disabled:opacity-50 flex items-center justify-center gap-2">
            {loading && <Loader2 className="w-4 h-4 animate-spin" />}
            Create Platform Operator
          </button>
        </form>
      </div>
    </div>
  );
}
