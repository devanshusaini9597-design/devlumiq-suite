'use client';

import { type LucideIcon } from 'lucide-react';
import { motion } from 'framer-motion';

interface PageHeaderProps {
  icon: LucideIcon;
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  /** Right-side actions (CTA, etc.) - optional */
  children?: React.ReactNode;
}

/**
 * Suite PageHeader — same chrome as HRMS (white card, brand icon tile).
 * API kept stable for all ATS pages: icon / title / subtitle / children.
 */
export default function PageHeader({ icon: Icon, title, subtitle, children }: PageHeaderProps) {
  return (
    <motion.header
      initial={{ opacity: 0, y: 4 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      className="relative overflow-visible rounded-2xl sm:rounded-3xl bg-white border border-stone-200/80 shadow-sm"
    >
      <div className="pointer-events-none absolute -top-24 -right-24 w-72 h-72 rounded-full blur-3xl opacity-60 bg-gradient-to-br from-brand-500 via-brand-600 to-teal-700" />
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_80%_40%_at_50%_0%,rgba(13,148,136,0.05),transparent)]" />

      <div className="relative p-5 sm:p-7">
        <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-5">
          <div className="flex items-start gap-4 min-w-0">
            <div className="flex-shrink-0 w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-gradient-to-br from-brand-500 via-brand-600 to-teal-700 flex items-center justify-center shadow-lg shadow-brand-500/20 ring-4 ring-brand-500/20">
              <Icon className="w-6 h-6 sm:w-7 sm:h-7 text-white drop-shadow-sm" strokeWidth={2.5} />
            </div>
            <div className="min-w-0">
              <h1
                className="text-2xl sm:text-3xl lg:text-[28px] font-extrabold text-stone-900 tracking-tight leading-tight"
                style={{ letterSpacing: '-0.025em' }}
              >
                {title}
              </h1>
              {subtitle && (
                <p className="text-sm sm:text-[15px] text-stone-500 mt-1.5 max-w-2xl leading-relaxed font-medium">
                  {subtitle}
                </p>
              )}
            </div>
          </div>

          {children && (
            <div className="flex items-center flex-wrap gap-2 w-full sm:w-auto lg:justify-end flex-shrink-0 min-w-0">
              {children}
            </div>
          )}
        </div>
      </div>
    </motion.header>
  );
}
