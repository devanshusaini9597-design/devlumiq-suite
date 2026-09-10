'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Crown, Loader2, AlertCircle, Shield, Eye, EyeOff, CheckCircle2,
  ArrowRight, Database, UserPlus, Mail,
} from 'lucide-react';
import { maybeSendLicenseHeartbeat } from '@/lib/license-heartbeat';

export default function PlatformSetupPage() {
  const router = useRouter();
  const [available, setAvailable] = useState<boolean | null>(null);
  const [form, setForm] = useState({ name: '', email: '', password: '', bootstrapSecret: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showSecret, setShowSecret] = useState(false);
  const [created, setCreated] = useState<{ name: string; email: string } | null>(null);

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
      const email = form.email.trim().toLowerCase();
      setCreated({ name: form.name.trim(), email });
      void maybeSendLicenseHeartbeat({ operatorEmail: email, force: true });
    } catch {
      setError('Network error');
    } finally {
      setLoading(false);
    }
  };

  if (available === null) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#0b1220]">
        <Loader2 className="w-8 h-8 text-slate-400 animate-spin" />
      </div>
    );
  }

  if (!available && !created) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#0b1220] px-4">
        <div className="text-center max-w-md">
          <Shield className="w-12 h-12 text-slate-500 mx-auto mb-4" />
          <h1 className="text-xl font-bold text-white mb-2">Setup already completed</h1>
          <p className="text-slate-400 text-sm mb-2">
            This install already has a Platform Operator. Setup is a one-time step — that is the enterprise pattern.
          </p>
          <p className="text-slate-500 text-xs mb-6 leading-relaxed">
            Sign in with the operator email and password you created during setup. You will land in the Command Center.
          </p>
          <a
            href="/login?redirect=/super-admin&role=operator"
            className="inline-block px-6 py-3 rounded-lg bg-slate-100 text-slate-900 text-sm font-semibold hover:bg-white"
          >
            Sign in to Command Center
          </a>
          <p className="mt-4 text-[11px] text-slate-600">
            Direct link: <span className="text-slate-400 font-mono">/login?redirect=/super-admin</span>
          </p>
        </div>
      </div>
    );
  }

  if (created) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#0b1220] px-4">
        <div className="w-full max-w-lg rounded-2xl border border-slate-800 bg-slate-900/80 p-8 shadow-2xl">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-12 h-12 rounded-full bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center">
              <CheckCircle2 className="w-6 h-6 text-emerald-400" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-white">Platform operator created</h1>
              <p className="text-sm text-slate-400">Your Super Admin account is ready.</p>
            </div>
          </div>

          <div className="rounded-xl bg-slate-950/60 border border-slate-800 px-4 py-3 mb-6 space-y-1">
            <p className="text-sm text-white font-medium">{created.name}</p>
            <p className="text-sm text-slate-400 font-mono">{created.email}</p>
          </div>

          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-3">Recommended next steps</p>
          <ol className="space-y-3 mb-8">
            {[
              { icon: Database, text: 'Sync registry to import existing ATS / HRMS companies' },
              { icon: UserPlus, text: 'Share /register so companies can self-serve, or provision manually' },
              { icon: Mail, text: 'Configure SMTP and Stripe for billing & password reset' },
            ].map((item) => (
              <li key={item.text} className="flex items-start gap-3 text-sm text-slate-300">
                <item.icon className="w-4 h-4 text-slate-500 mt-0.5 shrink-0" />
                <span>{item.text}</span>
              </li>
            ))}
          </ol>

          <button
            type="button"
            onClick={() => router.push('/super-admin')}
            className="w-full flex items-center justify-center gap-2 py-3 rounded-lg bg-slate-100 hover:bg-white text-slate-900 font-semibold text-sm"
          >
            Continue to Command Center <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#0b1220] px-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="inline-flex w-14 h-14 rounded-2xl bg-slate-800 border border-slate-700 items-center justify-center mb-4">
            <Crown className="w-7 h-7 text-amber-400" />
          </div>
          <h1 className="text-2xl font-bold text-white">Platform Operator Setup</h1>
          <p className="text-sm text-slate-400 mt-2">Create the unified Super Admin account (one-time)</p>
        </div>

        <form onSubmit={submit} className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 space-y-4">
          <div>
            <label className="block text-xs text-slate-400 mb-1">Full name</label>
            <input required value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              className="w-full px-3 py-2.5 rounded-lg bg-slate-950 border border-slate-700 text-white text-sm focus:outline-none focus:ring-2 focus:ring-slate-500" />
          </div>
          <div>
            <label className="block text-xs text-slate-400 mb-1">Email</label>
            <input type="email" required value={form.email} onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
              className="w-full px-3 py-2.5 rounded-lg bg-slate-950 border border-slate-700 text-white text-sm focus:outline-none focus:ring-2 focus:ring-slate-500" />
          </div>
          <div>
            <label className="block text-xs text-slate-400 mb-1">Password (min 12 chars)</label>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                required
                minLength={12}
                value={form.password}
                onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))}
                className="w-full px-3 py-2.5 pr-10 rounded-lg bg-slate-950 border border-slate-700 text-white text-sm focus:outline-none focus:ring-2 focus:ring-slate-500"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>
          <div>
            <label className="block text-xs text-slate-400 mb-1">
              Install key <span className="text-slate-600 font-normal">(SUPER_ADMIN_BOOTSTRAP_SECRET)</span>
            </label>
            <div className="relative">
              <input
                type={showSecret ? 'text' : 'password'}
                required
                value={form.bootstrapSecret}
                onChange={(e) => setForm((f) => ({ ...f, bootstrapSecret: e.target.value }))}
                placeholder="Paste from Vercel env or .suite-secrets.json"
                className="w-full px-3 py-2.5 pr-10 rounded-lg bg-slate-950 border border-slate-700 text-white text-sm font-mono focus:outline-none focus:ring-2 focus:ring-slate-500"
              />
              <button
                type="button"
                onClick={() => setShowSecret((v) => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300"
                aria-label={showSecret ? 'Hide install key' : 'Show install key'}
              >
                {showSecret ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            <p className="mt-1.5 text-[11px] text-slate-500 leading-relaxed">
              One-time key that proves you control the server. From Vercel env <code className="text-slate-400">SUPER_ADMIN_BOOTSTRAP_SECRET</code> or <code className="text-slate-400">.suite-secrets.json</code>.
            </p>
          </div>

          {error && (
            <div className="flex items-start gap-2 p-3 rounded-lg bg-red-500/10 border border-red-500/20">
              <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
              <p className="text-xs text-red-300">{error}</p>
            </div>
          )}

          <button type="submit" disabled={loading}
            className="w-full py-3 rounded-lg bg-slate-100 hover:bg-white text-slate-900 font-semibold text-sm disabled:opacity-50 flex items-center justify-center gap-2">
            {loading && <Loader2 className="w-4 h-4 animate-spin" />}
            Create Platform Operator
          </button>
        </form>
      </div>
    </div>
  );
}
