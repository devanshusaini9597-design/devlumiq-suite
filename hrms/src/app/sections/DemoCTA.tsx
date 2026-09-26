'use client';

import { Play, ArrowRight } from 'lucide-react';
import FadeIn from './FadeIn';
import { clientBundleRegisterUrl, clientLandingUrl } from '@/lib/platform-urls';
import { PRODUCT_NAME } from '@/lib/product';

const REGISTER_URL = clientBundleRegisterUrl();
const DEMO_URL = `${clientLandingUrl()}/demo`;

export default function DemoCTA() {
  return (
    <section id="demo" className="py-16 bg-gradient-to-br from-brand-600 to-teal-700 relative overflow-hidden">
      <div className="absolute -top-12 -right-12 w-64 h-64 rounded-full bg-white/5 blur-3xl pointer-events-none" />
      <div className="absolute -bottom-8 -left-8 w-48 h-48 rounded-full bg-white/5 blur-3xl pointer-events-none" />
      <div className="relative max-w-4xl mx-auto px-4 sm:px-6 text-center">
        <FadeIn>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 text-white text-xs font-semibold mb-4">
            <Play className="w-3 h-3 fill-white" /> Live demo available
          </span>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-white mb-4">See {PRODUCT_NAME} in action</h2>
          <p className="text-white/80 text-lg mb-8 max-w-2xl mx-auto">Log in as HR Admin, Manager, or Employee and explore every feature with realistic sample data — no credit card, no setup.</p>
          <div className="flex flex-wrap justify-center gap-3">
            <a href={DEMO_URL} className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-white text-brand-700 font-bold text-sm hover:bg-brand-50 transition-colors shadow-xl">
              <Play className="w-4 h-4 fill-brand-600" /> Open live demo
            </a>
            <a href={REGISTER_URL} className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl border border-white/30 bg-white/10 text-white font-semibold text-sm hover:bg-white/20 transition-colors">
              Start free trial <ArrowRight className="w-4 h-4" />
            </a>
          </div>
          <p className="mt-4 text-white/50 text-xs">Demo credentials: <code className="bg-white/10 px-2 py-0.5 rounded font-mono">hradmin@demo.devlumiq.com</code> / <code className="bg-white/10 px-2 py-0.5 rounded font-mono">Demo@1234</code></p>
        </FadeIn>
      </div>
    </section>
  );
}
