/**
 * /sso/login  (HRMS)
 *
 * Landing page for SSO redirects from ATS.
 * Reads ?token= and ?email= from URL, calls /api/sso/consume,
 * then redirects to /hrms/dashboard on success or shows error.
 */
'use client';

import { Suspense, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Loader2, ShieldCheck, AlertTriangle } from 'lucide-react';

function SsoLoginContent() {
  const router = useRouter();
  const params = useSearchParams();
  const [status, setStatus] = useState<'loading' | 'error'>('loading');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    const token = params.get('token');
    const email = params.get('email');

    if (!token || !email) {
      setErrorMsg('Invalid SSO link. Please try again from the ATS dashboard.');
      setStatus('error');
      return;
    }

    (async () => {
      try {
        const res = await fetch('/api/sso/consume', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ signedToken: token, email }),
        });

        const data = await res.json();

        if (!res.ok) {
          setErrorMsg(data.error ?? 'SSO login failed. The link may have expired — please try again.');
          setStatus('error');
          return;
        }

        router.replace('/hrms/dashboard');
      } catch {
        setErrorMsg('Network error. Please check your connection and try again.');
        setStatus('error');
      }
    })();
  }, [params, router]);

  if (status === 'loading') {
    return (
      <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center gap-4">
        <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-teal-500 to-emerald-600 flex items-center justify-center">
          <ShieldCheck className="w-8 h-8 text-white" />
        </div>
        <div className="text-center">
          <h1 className="text-xl font-bold text-gray-900">Signing you in…</h1>
          <p className="text-sm text-gray-500 mt-1">Verifying your ATS session</p>
        </div>
        <Loader2 className="w-6 h-6 animate-spin text-teal-600" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center gap-4">
      <div className="w-16 h-16 rounded-2xl bg-red-100 flex items-center justify-center">
        <AlertTriangle className="w-8 h-8 text-red-600" />
      </div>
      <div className="text-center max-w-sm">
        <h1 className="text-xl font-bold text-gray-900">SSO Login Failed</h1>
        <p className="text-sm text-gray-600 mt-2">{errorMsg}</p>
      </div>
      <a
        href="/login"
        className="mt-2 px-4 py-2 bg-teal-600 text-white text-sm font-medium rounded-xl hover:bg-teal-700 transition-colors"
      >
        Sign in manually
      </a>
    </div>
  );
}

function LoadingFallback() {
  return (
    <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center gap-4">
      <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-teal-500 to-emerald-600 flex items-center justify-center">
        <ShieldCheck className="w-8 h-8 text-white" />
      </div>
      <Loader2 className="w-6 h-6 animate-spin text-teal-600" />
    </div>
  );
}

export default function SsoLoginPage() {
  return (
    <Suspense fallback={<LoadingFallback />}>
      <SsoLoginContent />
    </Suspense>
  );
}
