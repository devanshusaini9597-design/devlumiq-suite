'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Loader2, Mail, ArrowLeft, CheckCircle2, KeyRound } from 'lucide-react';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');
  const [smtpConfigured, setSmtpConfigured] = useState(true);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await fetch('/api/platform/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim().toLowerCase() }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || 'Request failed.');
        return;
      }
      setSmtpConfigured(data.smtpConfigured !== false);
      setSubmitted(true);
    } catch {
      setError('Network error. Try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#0b1220] px-4">
      <div className="w-full max-w-md rounded-2xl border border-white/10 bg-white/[0.04] p-8 text-white">
        <div className="w-12 h-12 rounded-xl bg-teal-500/15 border border-teal-400/20 flex items-center justify-center mb-5">
          <KeyRound className="w-6 h-6 text-teal-300" />
        </div>
        {submitted ? (
          <>
            <CheckCircle2 className="w-8 h-8 text-emerald-400 mb-3" />
            <h1 className="text-xl font-bold mb-2">Check your email</h1>
            <p className="text-sm text-white/60 leading-relaxed mb-4">
              If an account exists for {email}, a reset link has been sent. It expires in one hour.
            </p>
            {!smtpConfigured && (
              <p className="text-xs text-amber-200/90 leading-relaxed mb-4 rounded-lg border border-amber-400/20 bg-amber-500/10 px-3 py-2">
                Outbound email is not configured on this server yet (SMTP). Ask the platform operator to set SMTP, or use Super Admin / database reset if you are the operator.
              </p>
            )}
            <Link href="/login" className="text-sm font-semibold text-teal-300 hover:text-teal-200">
              Back to sign in
            </Link>
          </>
        ) : (
          <>
            <h1 className="text-xl font-bold mb-2">Forgot password</h1>
            <p className="text-sm text-white/55 mb-6 leading-relaxed">
              Enter the work email for your workspace portal or Super Admin account. We will send a reset link if it exists.
            </p>
            <form onSubmit={submit} className="space-y-4">
              <label className="block text-xs font-semibold text-white/70">
                Work email
                <div className="mt-1.5 relative">
                  <Mail className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-white/30" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full rounded-xl bg-white/5 border border-white/10 pl-10 pr-3 py-2.5 text-sm text-white outline-none focus:border-teal-400/50"
                    placeholder="you@company.com"
                    autoComplete="email"
                  />
                </div>
              </label>
              {error && <p className="text-sm text-rose-300">{error}</p>}
              <button
                type="submit"
                disabled={loading}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-teal-600 hover:bg-teal-500 py-2.5 text-sm font-semibold disabled:opacity-60"
              >
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                Send reset link
              </button>
            </form>
            <Link href="/login" className="mt-5 inline-flex items-center gap-1.5 text-xs text-white/50 hover:text-white">
              <ArrowLeft className="w-3.5 h-3.5" /> Back to sign in
            </Link>
          </>
        )}
      </div>
    </div>
  );
}
