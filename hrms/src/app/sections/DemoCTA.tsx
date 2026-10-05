'use client';

import { ArrowRight } from 'lucide-react';
import FadeIn from './FadeIn';
import { clientBundleRegisterUrl, clientLandingUrl } from '@/lib/platform-urls';
import { PRODUCT_NAME } from '@/lib/product';

const REGISTER_URL = clientBundleRegisterUrl();
const LANDING_URL = clientLandingUrl();

export default function DemoCTA() {
  return (
    <section id="demo" className="py-16 bg-gradient-to-br from-brand-600 to-teal-700 relative overflow-hidden">
      <div className="absolute -top-12 -right-12 w-64 h-64 rounded-full bg-white/5 blur-3xl pointer-events-none" />
      <div className="absolute -bottom-8 -left-8 w-48 h-48 rounded-full bg-white/5 blur-3xl pointer-events-none" />
      <div className="relative max-w-4xl mx-auto px-4 sm:px-6 text-center">
        <FadeIn>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 text-white text-xs font-semibold mb-4">
            ATS + HR in one workspace
          </span>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-white mb-4">Create your {PRODUCT_NAME} workspace</h2>
          <p className="text-white/80 text-lg mb-8 max-w-2xl mx-auto">Register on workflow.mk, then open ATS and HRMS for your company. No public demo accounts on this production site.</p>
          <div className="flex flex-wrap justify-center gap-3">
            <a href={REGISTER_URL} className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-white text-brand-700 font-bold text-sm hover:bg-brand-50 transition-colors shadow-xl">
              Start free trial <ArrowRight className="w-4 h-4" />
            </a>
            <a href={`${LANDING_URL}/login`} className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl border border-white/30 bg-white/10 text-white font-semibold text-sm hover:bg-white/20 transition-colors">
              Sign in
            </a>
          </div>
        </FadeIn>
      </div>
    </section>
  );
}
