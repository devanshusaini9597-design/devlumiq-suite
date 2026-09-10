'use client';

import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import {
  AlertTriangle,
  ArrowLeft,
  ExternalLink,
  Loader2,
  Shield,
  Layers,
} from 'lucide-react';

type LaunchState =
  | { phase: 'loading' }
  | { phase: 'redirecting'; appName: string; url: string }
  | {
      phase: 'error';
      title: string;
      body: string;
      code: string;
      httpStatus: number;
      retryable: boolean;
    };

function appLabel(app: string) {
  if (app === 'ats') return 'Applicant Tracking (ATS)';
  if (app === 'hrms') return 'Human Resources (HRMS)';
  return 'Application';
}

function mapError(status: number, code?: string, raw?: string): LaunchState {
  if (status === 401) {
    return {
      phase: 'error',
      title: 'Sign in required',
      body: 'Your workspace session expired. Sign in again, then open the application from the portal.',
      code: code || 'UNAUTHORIZED',
      httpStatus: 401,
      retryable: false,
    };
  }
  if (status === 404 || code === 'NOT_FOUND' || code === 'NOT_LINKED') {
    return {
      phase: 'error',
      title: 'Application not found',
      body:
        raw?.trim() ||
        'This application is not available for your workspace, or the configured address could not be found.',
      code: code || 'NOT_FOUND',
      httpStatus: 404,
      retryable: false,
    };
  }
  if (status === 502 || code === 'BAD_GATEWAY') {
    return {
      phase: 'error',
      title: 'Application gateway error',
      body:
        raw?.trim() ||
        'The application server returned an error. Please try again shortly.',
      code: code || 'BAD_GATEWAY',
      httpStatus: 502,
      retryable: true,
    };
  }
  return {
    phase: 'error',
    title: 'Application unavailable',
    body:
      raw?.trim() ||
      'The application is temporarily unreachable from your network. Stay on this page and retry — you will not see a browser connection error.',
    code: code || 'UNAVAILABLE',
    httpStatus: status >= 400 ? status : 503,
    retryable: true,
  };
}

async function browserCanReach(healthUrl: string): Promise<boolean> {
  try {
    const res = await fetch(healthUrl, {
      method: 'GET',
      mode: 'cors',
      cache: 'no-store',
      credentials: 'omit',
      signal: AbortSignal.timeout(8000),
    });
    return res.ok || res.status === 207;
  } catch {
    // CORS blocked or network down — try opaque no-cors as last resort
    try {
      await fetch(healthUrl, {
        method: 'GET',
        mode: 'no-cors',
        cache: 'no-store',
        signal: AbortSignal.timeout(8000),
      });
      // Opaque success means TCP/TLS reached the host
      return true;
    } catch {
      return false;
    }
  }
}

function OpenAppInner() {
  const router = useRouter();
  const params = useParams();
  const app = String(params.app || '').toLowerCase();
  const [state, setState] = useState<LaunchState>({ phase: 'loading' });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (app !== 'ats' && app !== 'hrms') {
      setState({
        phase: 'error',
        title: 'Unknown application',
        body: 'Only ATS and HRMS can be opened from the workspace portal.',
        code: 'NOT_FOUND',
        httpStatus: 404,
        retryable: false,
      });
      return;
    }

    let cancelled = false;
    (async () => {
      setState({ phase: 'loading' });
      try {
        await fetch('/api/platform/session').catch(() => null);
        const res = await fetch(`/api/platform/apps/launch?app=${encodeURIComponent(app)}`, {
          cache: 'no-store',
        });
        const data = await res.json().catch(() => ({}));
        if (cancelled) return;
        if (!res.ok || !data.url) {
          setState(mapError(res.status, data.code, data.error));
          return;
        }
        let safeUrl = '';
        let healthUrl = typeof data.healthUrl === 'string' ? data.healthUrl : '';
        try {
          const parsed = new URL(String(data.url));
          if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
            throw new Error('invalid');
          }
          safeUrl = parsed.toString();
          if (!healthUrl) {
            healthUrl = new URL('/api/health', parsed.origin).toString();
          }
        } catch {
          setState(
            mapError(
              502,
              'BAD_GATEWAY',
              'The application address is invalid. Ask your platform operator to fix the ATS/HRMS URL settings.',
            ),
          );
          return;
        }

        // Browser-side reachability — avoids Chrome ERR_FAILED when the server
        // can see the app but this network cannot.
        const reachable = await browserCanReach(healthUrl);
        if (cancelled) return;
        if (!reachable) {
          setState(
            mapError(
              503,
              'UNAVAILABLE',
              `${appLabel(app)} could not be reached from this browser. Check your connection, VPN, or firewall, then try again. The portal will keep you on a branded page instead of a browser error.`,
            ),
          );
          return;
        }

        setState({
          phase: 'redirecting',
          appName: appLabel(app),
          url: safeUrl,
        });
        window.location.replace(safeUrl);
      } catch {
        if (!cancelled) {
          setState(
            mapError(503, 'UNAVAILABLE', 'Could not reach the application launcher. Please try again.'),
          );
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [app, attempt]);

  if (state.phase === 'loading' || state.phase === 'redirecting') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#050e1a] px-4 relative overflow-hidden">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,_rgba(13,148,136,0.18),_transparent_55%)]" />
        <div className="relative w-full max-w-md rounded-2xl border border-white/10 bg-white/[0.04] backdrop-blur-sm p-8 text-center shadow-2xl shadow-black/40">
          <div className="mx-auto mb-5 flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-teal-500 to-cyan-700 shadow-lg shadow-teal-900/40">
            <Layers className="h-6 w-6 text-white" />
          </div>
          <Loader2 className="w-7 h-7 text-teal-400 animate-spin mx-auto mb-4" />
          <h1 className="text-lg font-semibold text-white tracking-tight">
            {state.phase === 'redirecting' ? `Opening ${state.appName}…` : 'Checking application…'}
          </h1>
          <p className="mt-2 text-sm text-white/50 leading-relaxed">
            Verifying a secure handoff to your company workspace.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#050e1a] px-4 relative overflow-hidden">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,_rgba(245,158,11,0.12),_transparent_55%)]" />
      <div className="relative w-full max-w-md rounded-2xl border border-white/10 bg-white/[0.04] backdrop-blur-sm p-7 sm:p-8 shadow-2xl shadow-black/40">
        <div className="flex items-start gap-3 mb-5">
          <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center shrink-0">
            <AlertTriangle className="w-5 h-5 text-amber-300" />
          </div>
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-white/40 mb-1">
              Error {state.httpStatus}
            </p>
            <h1 className="text-lg font-semibold text-white tracking-tight">{state.title}</h1>
          </div>
        </div>
        <p className="text-sm text-white/60 leading-relaxed">{state.body}</p>
        <p className="mt-3 text-[11px] text-white/30 font-mono">Code: {state.code}</p>

        <div className="mt-6 flex flex-col sm:flex-row gap-2">
          <Link
            href="/portal"
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl text-sm font-semibold border border-white/15 text-white/90 hover:bg-white/5 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" /> Back to portal
          </Link>
          {state.retryable && (
            <button
              type="button"
              onClick={() => setAttempt((n) => n + 1)}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl text-sm font-semibold bg-teal-600 hover:bg-teal-500 text-white transition-colors"
            >
              <ExternalLink className="w-4 h-4" /> Try again
            </button>
          )}
          {!state.retryable && (
            <button
              type="button"
              onClick={() => router.push('/login?redirect=/portal')}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl text-sm font-semibold bg-teal-600 hover:bg-teal-500 text-white transition-colors"
            >
              <Shield className="w-4 h-4" /> Workspace sign-in
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export default function OpenAppPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-[#050e1a]">
          <Loader2 className="w-7 h-7 text-teal-400 animate-spin" />
        </div>
      }
    >
      <OpenAppInner />
    </Suspense>
  );
}
