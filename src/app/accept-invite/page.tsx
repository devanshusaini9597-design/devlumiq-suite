'use client';

export const dynamic = 'force-dynamic';

import { Suspense, useEffect, useMemo, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import {
  Loader2,
  Shield,
  CheckCircle2,
  AlertCircle,
  Mail,
  Lock,
  User,
  Eye,
  EyeOff,
} from 'lucide-react';

function AcceptInviteForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = (searchParams.get('token') || '').trim();

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [invite, setInvite] = useState<{
    email: string;
    name: string;
    workspaceName: string;
  } | null>(null);
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [touched, setTouched] = useState({ name: false, password: false, confirm: false });

  useEffect(() => {
    if (!token) {
      setFormError('No invitation token found. Open the full link from your invitation.');
      setLoading(false);
      return;
    }
    fetch(`/api/platform/accept-invite?token=${encodeURIComponent(token)}`)
      .then(async (res) => {
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          setFormError(
            data.error ||
              'This invitation is not valid. Ask your workspace owner to send a new invite.',
          );
          return;
        }
        setInvite(data.invite);
        setName(data.invite?.name || '');
      })
      .catch(() => setFormError('Unable to load this invitation right now. Please try again shortly.'))
      .finally(() => setLoading(false));
  }, [token]);

  const fieldErrors = useMemo(() => {
    const next: { name?: string; password?: string; confirm?: string } = {};
    const trimmedName = name.trim();
    if (!trimmedName || trimmedName.length < 2) {
      next.name = 'Enter your full name (at least 2 characters).';
    }
    if (!password) {
      next.password = 'Create a password to continue.';
    } else if (password.length < 8) {
      next.password = 'Password must be at least 8 characters.';
    } else if (!/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) {
      next.password = 'Use letters and at least one number.';
    }
    if (!confirm) {
      next.confirm = 'Confirm your password.';
    } else if (password && confirm !== password) {
      next.confirm = 'Passwords do not match.';
    }
    return next;
  }, [name, password, confirm]);

  const canSubmit = !fieldErrors.name && !fieldErrors.password && !fieldErrors.confirm;

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setTouched({ name: true, password: true, confirm: true });
    setFormError('');
    if (!canSubmit) {
      setFormError('Please fix the highlighted fields before continuing.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch('/api/platform/accept-invite', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, password, name: name.trim() }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setFormError(data.error || 'Could not activate your account.');
        return;
      }
      // Ensure client has no leftover Owner/demo cookies before workspace login.
      await fetch('/api/platform/logout', { method: 'POST' }).catch(() => null);
      const email = encodeURIComponent(data.user?.email || invite?.email || '');
      router.replace(
        `/login?redirect=/portal&activated=1${email ? `&email=${email}` : ''}`,
      );
    } catch {
      setFormError('Network error. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const inputClass = (hasError: boolean) =>
    `w-full pl-10 pr-11 py-2.5 rounded-xl border bg-white text-sm text-stone-900 placeholder:text-stone-400 outline-none transition-colors ${
      hasError
        ? 'border-red-400 focus:border-red-500 focus:ring-2 focus:ring-red-500/15'
        : 'border-stone-300 focus:border-teal-600 focus:ring-2 focus:ring-teal-600/15'
    }`;

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-stone-50">
        <Loader2 className="w-8 h-8 animate-spin text-teal-600" />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-stone-50 p-4">
      <div className="w-full max-w-md rounded-2xl bg-white border border-stone-200 shadow-xl p-6 sm:p-8">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 rounded-xl bg-teal-600 flex items-center justify-center">
            <Shield className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-stone-900">Activate your account</h1>
            <p className="text-xs text-stone-600">Confirm your details and choose a password</p>
          </div>
        </div>

        {!invite ? (
          <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
            <div className="flex gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold">Invitation unavailable</p>
                <p className="mt-1 leading-relaxed">{formError}</p>
                <Link
                  href="/login?redirect=/portal"
                  className="inline-block mt-3 font-semibold underline"
                >
                  Go to workspace sign-in
                </Link>
              </div>
            </div>
          </div>
        ) : (
          <>
            <div className="rounded-xl border border-teal-200 bg-teal-50 p-3.5 mb-5 text-sm text-teal-950">
              <p className="font-semibold flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-teal-700" />
                Join {invite.workspaceName}
              </p>
              <p className="mt-1 text-teal-900/80 text-xs leading-relaxed">
                After activation you will sign in on the workspace login page, then open your
                workspace portal (ATS + HRMS hub).
              </p>
            </div>

            <form onSubmit={onSubmit} className="space-y-3.5" noValidate>
              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1.5">Work email</label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-500" />
                  <input
                    value={invite.email}
                    readOnly
                    className="w-full pl-10 pr-3 py-2.5 rounded-xl border border-stone-300 bg-stone-100 text-sm font-medium text-stone-900"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1.5">Full name</label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-500" />
                  <input
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    onBlur={() => setTouched((t) => ({ ...t, name: true }))}
                    required
                    autoComplete="name"
                    className={inputClass(!!(touched.name && fieldErrors.name))}
                  />
                </div>
                {touched.name && fieldErrors.name && (
                  <p className="mt-1 text-xs font-medium text-red-600">{fieldErrors.name}</p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1.5">Create password</label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-500" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    onBlur={() => setTouched((t) => ({ ...t, password: true }))}
                    required
                    minLength={8}
                    autoComplete="new-password"
                    placeholder="At least 8 characters"
                    className={inputClass(!!(touched.password && fieldErrors.password))}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-stone-500 hover:text-stone-800 hover:bg-stone-100"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                {touched.password && fieldErrors.password ? (
                  <p className="mt-1 text-xs font-medium text-red-600">{fieldErrors.password}</p>
                ) : (
                  <p className="mt-1 text-[11px] text-stone-500">Use at least 8 characters with letters and a number.</p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1.5">Confirm password</label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-500" />
                  <input
                    type={showConfirm ? 'text' : 'password'}
                    value={confirm}
                    onChange={(e) => setConfirm(e.target.value)}
                    onBlur={() => setTouched((t) => ({ ...t, confirm: true }))}
                    required
                    minLength={8}
                    autoComplete="new-password"
                    className={inputClass(!!(touched.confirm && fieldErrors.confirm))}
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirm((v) => !v)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-stone-500 hover:text-stone-800 hover:bg-stone-100"
                    aria-label={showConfirm ? 'Hide password' : 'Show password'}
                  >
                    {showConfirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                {touched.confirm && fieldErrors.confirm && (
                  <p className="mt-1 text-xs font-medium text-red-600">{fieldErrors.confirm}</p>
                )}
              </div>

              {formError && (
                <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-700">
                  {formError}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-sm font-semibold disabled:opacity-60"
              >
                {submitting ? 'Activating…' : 'Activate account'}
              </button>
              <p className="text-center text-[11px] text-stone-500 leading-relaxed">
                Next step: sign in on the workspace login page with this email and your new password.
              </p>
            </form>
          </>
        )}
      </div>
    </div>
  );
}

export default function AcceptInvitePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-stone-50">
          <Loader2 className="w-8 h-8 animate-spin text-teal-600" />
        </div>
      }
    >
      <AcceptInviteForm />
    </Suspense>
  );
}
