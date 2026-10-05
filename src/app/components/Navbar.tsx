"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Layers, ArrowRight, Menu, X as XIcon } from "lucide-react";
import { usePathname } from "next/navigation";
import { useLandingLocale } from "@/components/providers/LandingLocaleProvider";
import { useLandingCms } from "@/components/providers/LandingCmsProvider";
import { PRODUCT_NAME } from "@/lib/product";
import LandingLocaleSwitcher from "@/components/LandingLocaleSwitcher";
import { SHOW_DEMO_LOGIN, SHOW_SOURCE_LANDING } from "@/lib/landing-mode";

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const pathname = usePathname();
  const { t } = useLandingLocale();
  const { content } = useLandingCms();
  const brand = content.brandName || PRODUCT_NAME;

  useEffect(() => {
    const handler = () => setScrolled(window.scrollY > 50);
    window.addEventListener("scroll", handler);
    return () => window.removeEventListener("scroll", handler);
  }, []);

  const links = [
    { label: t('nav.home'), href: "/" },
    { label: t('nav.features'), href: "/features" },
    { label: t('nav.pricing'), href: "/pricing" },
    { label: t('nav.blog'), href: "/blog" },
    ...(SHOW_SOURCE_LANDING ? [{ label: t('nav.docs'), href: "/docs" }] : []),
    { label: t('nav.about'), href: "/about" },
    { label: t('nav.contact'), href: "/contact" },
  ];

  return (
    <motion.nav
      initial={{ y: -100 }}
      animate={{ y: 0 }}
      transition={{ duration: 0.6, ease: "easeOut" }}
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-500 ${
        scrolled
          ? "bg-surface-0/80 backdrop-blur-xl border-b border-white/5 shadow-lg shadow-black/20"
          : "bg-transparent"
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-14 sm:h-[72px] flex items-center justify-between gap-3 min-w-0">
        {/* Logo */}
        <a href="/" className="flex items-center gap-2 sm:gap-2.5 group min-w-0 shrink">
          <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-gradient-to-br from-brand-500 to-accent-cyan flex items-center justify-center shadow-glow transition-shadow group-hover:shadow-glow-lg shrink-0">
            <Layers className="w-4 h-4 sm:w-5 sm:h-5 text-white" />
          </div>
          <span className="text-base sm:text-xl font-bold text-white tracking-tight truncate">
            {brand}
          </span>
        </a>

        {/* Desktop Links */}
        <div className="hidden lg:flex items-center gap-3 xl:gap-5">
          {links.map((link) => (
            <a
              key={link.href}
              href={link.href}
              onClick={() => setMobileOpen(false)}
              className={`text-sm font-medium transition-colors duration-300 relative group whitespace-nowrap ${
                pathname === link.href
                  ? "text-white"
                  : "text-white/60 hover:text-white"
              }`}
            >
              {link.label}
              <span
                className={`absolute -bottom-1 left-0 h-[2px] bg-gradient-to-r from-brand-400 to-accent-cyan transition-all duration-300 ${
                  pathname === link.href ? "w-full" : "w-0 group-hover:w-full"
                }`}
              />
            </a>
          ))}
        </div>

        {/* CTA + Language Switcher */}
        <div className="hidden lg:flex items-center gap-2 xl:gap-3">
          {/* Language Switcher */}
          <LandingLocaleSwitcher />

          {SHOW_DEMO_LOGIN && (
          <a
            href="/demo"
            className="text-sm font-medium text-brand-400 hover:text-brand-300 px-2 xl:px-3 py-2 transition-colors whitespace-nowrap"
          >
            {t('nav.liveDemo')}
          </a>
          )}
          <a
            href="/login?redirect=/portal"
            className="text-sm font-medium text-white/70 hover:text-white px-2 xl:px-3 py-2 transition-colors whitespace-nowrap"
          >
            {t('nav.login')}
          </a>
          <a
            href="/register"
            className="group relative inline-flex items-center gap-2 px-4 xl:px-5 py-2 rounded-xl text-sm font-semibold text-white overflow-hidden transition-all duration-300 hover:scale-[1.03] active:scale-[0.97]"
          >
            <div className="absolute inset-0 bg-gradient-to-r from-brand-600 to-brand-500" />
            <span className="relative z-10">{t('nav.getStarted')}</span>
            <ArrowRight className="w-3.5 h-3.5 relative z-10 transition-transform group-hover:translate-x-0.5" />
          </a>
        </div>

        {/* Mobile: locale switcher + hamburger */}
        <div className="flex lg:hidden items-center gap-2">
          <LandingLocaleSwitcher />
          <button
            onClick={() => setMobileOpen((v) => !v)}
            className="p-2 rounded-lg text-white/60 hover:text-white hover:bg-white/5 transition-colors"
            aria-label="Toggle menu"
          >
            {mobileOpen ? <XIcon className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Menu */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="lg:hidden border-t border-white/5 bg-[#041716]/95 backdrop-blur-xl overflow-hidden"
          >
            <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 space-y-1">
              {links.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileOpen(false)}
                  className={`block px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                    pathname === link.href
                      ? "text-white bg-white/5"
                      : "text-white/60 hover:text-white hover:bg-white/5"
                  }`}
                >
                  {link.label}
                </a>
              ))}
              <div className="pt-3 border-t border-white/5 space-y-2">
                {SHOW_DEMO_LOGIN && (
                <a
                  href="/demo"
                  className="block px-3 py-2.5 rounded-lg text-sm font-medium text-brand-400 hover:text-brand-300 hover:bg-white/5 transition-colors"
                >
                  {t('nav.liveDemo')}
                </a>
                )}
                <a
                  href="/login?redirect=/portal"
                  className="block px-3 py-2.5 rounded-lg text-sm font-medium text-white/60 hover:text-white hover:bg-white/5 transition-colors"
                >
                  {t('nav.login')}
                </a>
                <a
                  href="/register"
                  className="block px-3 py-2.5 rounded-lg text-sm font-semibold text-white bg-brand-600 hover:bg-brand-500 transition-colors text-center"
                >
                  {t('nav.getStarted')}
                </a>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.nav>
  );
}
