'use client';

/**
 * Thin client wrapper that provides translated strings for the
 * server-rendered marketing blog pages.
 * Keeps Prisma data-fetching in the server component while still
 * surfacing i18n for the handful of static UI labels.
 */
import { useLocale } from '@/components/providers/LocaleProvider';

export function BlogListHeader() {
  const { t } = useLocale();
  return (
    <div className="bg-gradient-to-br from-stone-900 to-stone-800 text-white py-20 px-4">
      <div className="max-w-4xl mx-auto text-center">
        <span className="text-xs font-semibold tracking-widest uppercase text-brand-400">
          {t('blog.title')}
        </span>
        <h1 className="mt-3 text-4xl font-bold">{t('blog.subtitle')}</h1>
        <p className="mt-4 text-stone-300 text-lg">
          HR tech guides, product updates, and best practices for modern hiring teams.
        </p>
      </div>
    </div>
  );
}

export function BlogNoPostsMessage() {
  const { t } = useLocale();
  return (
    <p className="text-center text-stone-500 py-20">{t('blog.noPostsFound')}</p>
  );
}

export function BlogBackLink() {
  const { t } = useLocale();
  return (
    <a
      href="/blog"
      className="inline-flex items-center gap-1.5 text-white/80 hover:text-white text-sm mb-6 transition-colors"
    >
      ← {t('blog.backToBlog').replace('← ', '')}
    </a>
  );
}

export function BlogAllPostsLink() {
  const { t } = useLocale();
  return (
    <a
      href="/blog"
      className="inline-flex items-center gap-2 text-brand-600 font-medium hover:text-brand-700 transition-colors"
    >
      ← {t('blog.backToBlog').replace('← ', '')}
    </a>
  );
}
