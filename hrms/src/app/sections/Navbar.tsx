'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { Building2, Menu, X } from 'lucide-react';

const NAV_LINKS = [
  { label: 'Features', href: '#features' },
  { label: 'Modules', href: '#modules' },
  { label: 'Pricing', href: '#pricing' },
  { label: 'FAQ', href: '#faq' },
  { label: 'Demo', href: '#demo' },
];

export default function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener('scroll', onScroll);
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <header className={`fixed top-0 inset-x-0 z-50 transition-all duration-300 ${scrolled ? 'bg-white/90 backdrop-blur-xl shadow-sm border-b border-stone-100' : 'bg-transparent'}`}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center h-16 gap-6">
        <Link href="/" className="flex items-center gap-2.5 flex-shrink-0">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-brand-500 to-teal-700 flex items-center justify-center shadow-md">
            <Building2 className="w-4 h-4 text-white" />
          </div>
          <span className={`font-extrabold text-lg leading-none transition-colors ${scrolled ? 'text-stone-900' : 'text-white'}`}>
            Dev<span className="text-brand-400">lumiq</span>
          </span>
        </Link>

        <nav className="hidden md:flex items-center gap-1 flex-1 ml-4">
          {NAV_LINKS.map(l => (
            <a key={l.label} href={l.href} className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors ${scrolled ? 'text-stone-600 hover:text-stone-900 hover:bg-stone-100' : 'text-white/80 hover:text-white hover:bg-white/10'}`}>
              {l.label}
            </a>
          ))}
        </nav>

        <div className="hidden md:flex items-center gap-2 ml-auto">
          <a href={process.env.NEXT_PUBLIC_LANDING_URL ? `${process.env.NEXT_PUBLIC_LANDING_URL}/login` : '/login'} className={`px-4 py-2 rounded-xl text-sm font-semibold transition-colors ${scrolled ? 'text-stone-700 hover:bg-stone-100' : 'text-white/90 hover:bg-white/10'}`}>
            Sign in
          </a>
          <a href={process.env.NEXT_PUBLIC_LANDING_URL ? `${process.env.NEXT_PUBLIC_LANDING_URL}/register` : '/signup'} className="px-4 py-2 rounded-xl text-sm font-bold bg-brand-600 hover:bg-brand-700 text-white shadow-md shadow-brand-900/20 transition-colors">
            Get Started Free
          </a>
        </div>

        <button onClick={() => setMenuOpen(!menuOpen)} className={`ml-auto md:hidden p-2 rounded-lg ${scrolled ? 'text-stone-700' : 'text-white'}`}>
          {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {menuOpen && (
        <div className="md:hidden bg-white border-b border-stone-100 px-4 pb-4 pt-2 space-y-1">
          {NAV_LINKS.map(l => (
            <a key={l.label} href={l.href} onClick={() => setMenuOpen(false)} className="block px-3 py-2.5 rounded-xl text-sm font-medium text-stone-700 hover:bg-stone-100">
              {l.label}
            </a>
          ))}
          <div className="pt-2 flex flex-col gap-2">
            <a href={process.env.NEXT_PUBLIC_LANDING_URL ? `${process.env.NEXT_PUBLIC_LANDING_URL}/login` : '/login'} className="block text-center px-4 py-2.5 rounded-xl border border-stone-200 text-sm font-semibold text-stone-700">Sign in</a>
            <a href={process.env.NEXT_PUBLIC_LANDING_URL ? `${process.env.NEXT_PUBLIC_LANDING_URL}/register` : '/signup'} className="block text-center px-4 py-2.5 rounded-xl bg-brand-600 text-sm font-bold text-white">Get Started Free</a>
          </div>
        </div>
      )}
    </header>
  );
}
