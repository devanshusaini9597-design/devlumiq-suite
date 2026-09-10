'use client';

import Link from 'next/link';
import { AlertTriangle, Home } from 'lucide-react';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen flex items-center justify-center bg-stone-50 px-4">
        <div className="w-full max-w-md text-center rounded-2xl border border-stone-200 bg-white p-8 shadow-sm">
          <div className="mx-auto mb-4 w-12 h-12 rounded-xl bg-amber-50 border border-amber-100 flex items-center justify-center">
            <AlertTriangle className="w-6 h-6 text-amber-600" />
          </div>
          <p className="text-xs font-bold uppercase tracking-wider text-stone-500 mb-2">Error 500</p>
          <h1 className="text-2xl font-bold text-stone-900">Something went wrong</h1>
          <p className="mt-2 text-sm text-stone-600 leading-relaxed">
            The ATS application hit an unexpected error. You can retry or return to the workspace portal.
          </p>
          {error?.digest && (
            <p className="mt-3 text-[11px] font-mono text-stone-400">Ref: {error.digest}</p>
          )}
          <div className="mt-6 flex flex-col sm:flex-row gap-2 justify-center">
            <button
              type="button"
              onClick={reset}
              className="px-4 py-2.5 rounded-xl text-sm font-semibold bg-teal-700 text-white hover:bg-teal-800"
            >
              Try again
            </button>
            <Link
              href="/login"
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl text-sm font-semibold border border-stone-200 text-stone-800 hover:bg-stone-50"
            >
              <Home className="w-4 h-4" /> Sign in
            </Link>
          </div>
        </div>
      </body>
    </html>
  );
}
