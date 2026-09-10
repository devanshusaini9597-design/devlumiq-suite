import Link from 'next/link';
import { Home, ArrowLeft, Layers } from 'lucide-react';

export default function NotFound() {
  return (
    <div className="min-h-screen bg-[#050e1a] flex items-center justify-center px-4 relative overflow-hidden">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,_rgba(13,148,136,0.16),_transparent_55%)]" />
      <div className="relative max-w-md w-full text-center">
        <div className="mx-auto mb-6 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-teal-500 to-cyan-700 shadow-2xl shadow-teal-900/40">
          <Layers className="h-7 w-7 text-white" />
        </div>
        <p className="text-6xl sm:text-7xl font-extrabold tracking-tight text-white/90 mb-3">404</p>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-white mb-3">Page not found</h1>
        <p className="text-white/50 text-sm mb-8 leading-relaxed">
          This page doesn&apos;t exist or may have moved. Return to the suite home or go back to the previous page.
        </p>
        <div className="flex flex-wrap justify-center gap-3">
          <Link
            href="/"
            className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-teal-600 hover:bg-teal-500 text-white font-bold text-sm shadow-lg transition-colors"
          >
            <Home className="w-4 h-4" /> Go home
          </Link>
          <Link
            href="/portal"
            className="inline-flex items-center gap-2 px-5 py-3 rounded-xl border border-white/15 bg-white/5 hover:bg-white/10 text-white font-semibold text-sm transition-colors"
          >
            <ArrowLeft className="w-4 h-4" /> Workspace portal
          </Link>
        </div>
      </div>
    </div>
  );
}
