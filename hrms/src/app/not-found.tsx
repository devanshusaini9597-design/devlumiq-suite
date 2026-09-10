'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import { Home, ArrowLeft, LayoutDashboard } from 'lucide-react';
import { useLocale } from '@/components/providers/LocaleProvider';
import { clientPortalUrl } from '@/lib/platform-urls';

export default function NotFound() {
  const { t } = useLocale();
  const portalUrl = clientPortalUrl();

  return (
    <div className="min-h-screen flex items-center justify-center px-4 bg-stone-50">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="text-center max-w-md"
      >
        <h1 className="text-8xl font-extrabold text-brand-600">404</h1>
        <h2 className="text-2xl font-bold text-stone-900 mt-4">{t('notFound.title')}</h2>
        <p className="text-stone-600 mt-2">{t('notFound.desc')}</p>
        <div className="mt-8 flex flex-col sm:flex-row gap-4 justify-center">
          <Link href="/hrms/dashboard">
            <motion.button
              whileTap={{ scale: 0.98 }}
              className="btn-cta-primary flex items-center justify-center gap-2 w-full sm:w-auto px-6 py-3 rounded-xl font-bold"
            >
              <LayoutDashboard className="w-5 h-5" /> Dashboard
            </motion.button>
          </Link>
          <Link href="/">
            <motion.button
              whileTap={{ scale: 0.98 }}
              className="btn-cta-outline flex items-center justify-center gap-2 w-full sm:w-auto px-6 py-3 rounded-xl font-semibold border-2 border-stone-200 text-stone-800 bg-transparent"
            >
              <span className="relative z-10 flex items-center justify-center gap-2">
                <Home className="w-5 h-5" /> {t('notFound.backHome')}
              </span>
            </motion.button>
          </Link>
        </div>
        <div className="mt-4 flex flex-col sm:flex-row gap-3 justify-center">
          <button
            type="button"
            onClick={() => typeof window !== 'undefined' && window.history.back()}
            className="inline-flex items-center justify-center gap-2 text-sm font-medium text-stone-500 hover:text-stone-800"
          >
            <ArrowLeft className="w-4 h-4" /> {t('notFound.goBack')}
          </button>
          {portalUrl ? (
            <a
              href={portalUrl}
              className="inline-flex items-center justify-center gap-2 text-sm font-medium text-brand-600 hover:text-brand-700"
            >
              Workspace portal
            </a>
          ) : null}
        </div>
      </motion.div>
    </div>
  );
}
