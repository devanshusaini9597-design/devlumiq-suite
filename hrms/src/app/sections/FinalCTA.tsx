'use client';

import { Building2, ArrowRight, Play } from 'lucide-react';
import FadeIn from './FadeIn';
import { clientBundleRegisterUrl, clientLandingUrl } from '@/lib/platform-urls';
import { PRODUCT_NAME } from '@/lib/product';

const REGISTER_URL = clientBundleRegisterUrl();
const DEMO_URL = `${clientLandingUrl()}/demo`;

export default function FinalCTA() {
  return (
    <section className="py-24 sm:py-32 bg-[#050e1a] relative overflow-hidden">
      <div className="absolute inset-0 pointer-events-none" style={{ backgroundImage: 'radial-gradient(rgba(255,255,255,0.03) 1px, transparent 1px)', backgroundSize: '40px 40px' }} />
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[600px] h-[400px] rounded-full bg-brand-600/15 blur-[100px] pointer-events-none" />
      <div className="relative max-w-3xl mx-auto px-4 sm:px-6 text-center">
        <FadeIn>
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-brand-500 to-teal-600 flex items-center justify-center mx-auto mb-8 shadow-2xl shadow-brand-900/50">
            <Building2 className="w-8 h-8 text-white" />
          </div>
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-white mb-5 tracking-tight">
            Ready to modernise your HR?
          </h2>
          <p className="text-white/60 text-lg mb-10 max-w-xl mx-auto leading-relaxed">
            Explore the live demo or deploy {PRODUCT_NAME} on your own infrastructure. Full source code included with your license.
          </p>
          <div className="flex flex-wrap justify-center gap-4">
            <a href={REGISTER_URL} className="inline-flex items-center gap-2 px-8 py-4 rounded-xl bg-brand-500 hover:bg-brand-400 text-white font-bold text-base shadow-2xl shadow-brand-900/40 transition-all hover:-translate-y-0.5">
              Start for free <ArrowRight className="w-5 h-5" />
            </a>
            <a href={DEMO_URL} className="inline-flex items-center gap-2 px-8 py-4 rounded-xl border border-white/15 bg-white/5 hover:bg-white/10 text-white font-semibold text-base transition-all">
              <Play className="w-4 h-4 fill-white/50" /> View demo
            </a>
          </div>
        </FadeIn>
      </div>
    </section>
  );
}
