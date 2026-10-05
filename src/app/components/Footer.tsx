"use client";

import { Layers } from "lucide-react";
import { useLandingLocale } from "@/components/providers/LandingLocaleProvider";
import { useLandingCms } from "@/components/providers/LandingCmsProvider";
import { PRODUCT_NAME } from "@/lib/product";
import { SHOW_SOURCE_LANDING } from "@/lib/landing-mode";

export default function Footer() {
  const { t } = useLandingLocale();
  const { content } = useLandingCms();
  const year = new Date().getFullYear().toString();
  const brand = content.brandName || PRODUCT_NAME;

  const links = [
    { label: t('nav.home'), href: "/" },
    { label: t('nav.features'), href: "/features" },
    { label: t('nav.pricing'), href: "/pricing" },
    ...(SHOW_SOURCE_LANDING ? [{ label: t('nav.docs'), href: "/docs" }] : []),
    { label: t('nav.about'), href: "/about" },
    { label: t('nav.contact'), href: "/contact" },
    { label: t('footer.status'), href: "/status" },
    { label: t('nav.login'), href: "/login" },
    { label: t('nav.getStarted'), href: "/register" },
    { label: t('footer.privacy'), href: "/privacy" },
    { label: t('footer.terms'), href: "/terms" },
  ];

  return (
    <footer className="border-t border-white/5 py-10 sm:py-12 overflow-x-clip">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="flex flex-col md:flex-row items-center justify-between gap-6 text-center md:text-left">
          {/* Logo */}
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-brand-500 to-accent-cyan flex items-center justify-center">
              <Layers className="w-4 h-4 text-white" />
            </div>
            <span className="text-lg font-bold text-white tracking-tight">
              {brand}
            </span>
          </div>

          {/* Links */}
          <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-5 text-sm text-white/35">
            {links.map(link => (
              <a key={link.href} href={link.href} className="hover:text-white/60 transition-colors">
                {link.label}
              </a>
            ))}
          </div>

          {/* Copyright */}
          <p className="text-xs text-white/50">
            {t('footer.copyright', { year })}
            {(content.contactEmail || content.contactPhone || content.contactCity) && (
              <span className="block mt-1 text-white/35">
                {[content.contactCity, content.contactEmail, content.contactPhone].filter(Boolean).join(' · ')}
              </span>
            )}
          </p>
        </div>
      </div>
    </footer>
  );
}
