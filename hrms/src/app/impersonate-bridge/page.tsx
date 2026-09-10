'use client';

import { useEffect, useState } from 'react';
import { Loader2, ShieldAlert } from 'lucide-react';
import { writeHrmsSession } from '@/lib/authSession';
import { getRoleDefaultRoute } from '@/lib/hrms-permissions';
import { HrmsRole } from '@/lib/hrms-db';

/**
 * /impersonate-bridge?token=<opaque-token>
 *
 * Pure client-side hop between the Super Admin "Impersonate" action and
 * the HRMS dashboard. Exists because:
 *
 *  1. The HRMS dashboard layout reads its UI state (name, role, company)
 *     from a `hrms_session` JSON blob in localStorage — NOT from the
 *     httpOnly `hrms_session` cookie that the server actually trusts for
 *     API auth (resolveAuthUser). A server-side redirect can set the
 *     cookie but cannot write localStorage.
 *  2. So /api/auth/impersonate (server) mints the cookie AND returns the
 *     session JSON. This page calls that endpoint, then calls the exact
 *     same writeHrmsSession() helper the normal login page uses, so the
 *     impersonated session is indistinguishable from a real login to the
 *     rest of the app.
 *
 * This page never asks for credentials and is never linked from the
 * normal login flow — it only does anything if a valid, unexpired,
 * single-use token is present in the query string.
 */
export default function ImpersonateBridgePage() {
  const [status, setStatus] = useState<'loading' | 'error'>('loading');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    const token = new URLSearchParams(window.location.search).get('token');
    if (!token) {
      setStatus('error');
      setErrorMsg('Missing impersonation token.');
      return;
    }

    fetch(`/api/auth/impersonate?token=${encodeURIComponent(token)}`, {
      credentials: 'include',
    })
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error ?? 'Impersonation failed');
        }
        writeHrmsSession({
          email: data.email,
          name: data.name,
          role: data.role as HrmsRole,
          userId: data.id,
          companyId: data.companyId,
          companyName: data.companyName,
          isDemo: data.isDemo ?? false,
        });
        window.location.href = getRoleDefaultRoute(data.role as HrmsRole) + '?impersonating=1';
      })
      .catch((err) => {
        setStatus('error');
        setErrorMsg(err.message || 'Impersonation link is invalid or has expired.');
      });
  }, []);

  if (status === 'error') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-stone-50 px-4">
        <div className="max-w-sm text-center space-y-4">
          <div className="w-12 h-12 rounded-xl bg-red-50 flex items-center justify-center mx-auto">
            <ShieldAlert className="w-6 h-6 text-red-500" />
          </div>
          <p className="font-semibold text-stone-800">Impersonation link failed</p>
          <p className="text-sm text-stone-500">{errorMsg}</p>
          <a href="/login" className="inline-block text-sm font-medium text-brand-600 hover:text-brand-700">
            Back to login
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-stone-50">
      <div className="flex flex-col items-center gap-3">
        <Loader2 className="w-8 h-8 animate-spin text-brand-600" />
        <p className="text-sm font-semibold text-stone-500">Signing you in…</p>
      </div>
    </div>
  );
}
