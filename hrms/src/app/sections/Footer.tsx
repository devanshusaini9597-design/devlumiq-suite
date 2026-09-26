'use client';

import Link from 'next/link';
import { Building2 } from 'lucide-react';
import { clientBundleRegisterUrl, clientLandingUrl } from '@/lib/platform-urls';
import { PRODUCT_NAME } from '@/lib/product';

const REGISTER_URL = clientBundleRegisterUrl();
const DEMO_URL = `${clientLandingUrl()}/demo`;

export default function Footer() {
  return (
    <footer className="bg-[#030a13] border-t border-white/5 py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-8 mb-12">
          <div className="lg:col-span-1">
            <div className="flex items-center gap-2 mb-4">
              <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-brand-500 to-teal-700 flex items-center justify-center">
                <Building2 className="w-3.5 h-3.5 text-white" />
              </div>
              <span className="font-extrabold text-white">Dev<span className="text-brand-400">lumiq</span></span>
            </div>
            <p className="text-white/40 text-sm leading-relaxed">Modern HRMS for growing teams. From hire to retire, all in one place.</p>
          </div>

          <div>
            <p className="text-white/70 font-semibold text-sm mb-4">Product</p>
            <ul className="space-y-2.5">
              {[{ l: 'Features', h: '#features' }, { l: 'Modules', h: '#modules' }, { l: 'Pricing', h: '#pricing' }, { l: 'Security', h: '#security' }, { l: 'FAQ', h: '#faq' }].map(({ l, h }) => (
                <li key={l}><a href={h} className="text-white/40 hover:text-white/70 text-sm transition-colors">{l}</a></li>
              ))}
            </ul>
          </div>

          <div>
            <p className="text-white/70 font-semibold text-sm mb-4">Company</p>
            <ul className="space-y-2.5">
              <li><a href="#" className="text-white/40 hover:text-white/70 text-sm transition-colors">About</a></li>
              <li><a href="#" className="text-white/40 hover:text-white/70 text-sm transition-colors">Blog</a></li>
              <li><a href="#" className="text-white/40 hover:text-white/70 text-sm transition-colors">Careers</a></li>
              <li><a href="mailto:hello@devlumiq.com" className="text-white/40 hover:text-white/70 text-sm transition-colors">Contact</a></li>
            </ul>
          </div>

          <div>
            <p className="text-white/70 font-semibold text-sm mb-4">Get started</p>
            <ul className="space-y-2.5">
              <li><Link href={REGISTER_URL} className="text-white/40 hover:text-white/70 text-sm transition-colors">Create account</Link></li>
              <li><Link href="/login" className="text-white/40 hover:text-white/70 text-sm transition-colors">Sign in</Link></li>
              <li><a href={DEMO_URL} className="text-brand-400 hover:text-brand-300 text-sm transition-colors font-medium">Try demo →</a></li>
            </ul>
          </div>
        </div>

        <div className="border-t border-white/5 pt-8 flex flex-col sm:flex-row justify-between items-center gap-3">
          <p className="text-white/25 text-xs">© {new Date().getFullYear()} {PRODUCT_NAME}. Built for modern people teams.</p>
          <div className="flex items-center gap-4">
            {['Privacy', 'Terms', 'Security'].map(l => (
              <span key={l} className="text-white/25 text-xs">{l}</span>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
}
