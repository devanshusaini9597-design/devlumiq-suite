/**
 * Bilingual field helpers for blog posts.
 */
import type { LandingLocale } from '@/lib/i18n';
import { DEMO_BLOG_POSTS } from '@/lib/demo-blog-posts.js';
import { DEMO_BLOG_POSTS_MK } from '@/lib/demo-blog-posts-mk.js';

export type BlogLocaleFields = {
  title: string;
  excerpt: string;
  content: string;
  category: string;
  readTime: string;
};

export type BlogListLocaleFields = Omit<BlogLocaleFields, 'content'>;

type MkEntry = {
  title: string;
  excerpt: string;
  category: string;
  readTime: string;
  content: string;
};

const mkMap = DEMO_BLOG_POSTS_MK as Record<string, MkEntry>;
const demoSlugs = new Set(DEMO_BLOG_POSTS.map((p) => p.slug));

export function isDemoSlug(slug: string): boolean {
  return demoSlugs.has(slug);
}

export type BlogDataSource = 'database' | 'static';

export type DbMkFields = {
  titleMk?: string | null;
  excerptMk?: string | null;
  contentMk?: string | null;
  categoryMk?: string | null;
  readTimeMk?: string | null;
};

function hasDbMk(dbMk?: DbMkFields | null): boolean {
  if (!dbMk) return false;
  return Boolean(
    dbMk.titleMk?.trim() ||
      dbMk.contentMk?.trim() ||
      dbMk.excerptMk?.trim() ||
      dbMk.categoryMk?.trim() ||
      dbMk.readTimeMk?.trim(),
  );
}

export function buildBlogLocales(
  slug: string,
  en: BlogListLocaleFields & { content?: string },
  contentEn?: string,
  dbMk?: DbMkFields | null,
): { en: BlogLocaleFields; mk: BlogLocaleFields } {
  const mkDemo = mkMap[slug];
  const english: BlogLocaleFields = {
    title: en.title,
    excerpt: en.excerpt,
    category: en.category,
    readTime: en.readTime,
    content: (contentEn ?? en.content ?? '').trim(),
  };

  if (hasDbMk(dbMk)) {
    return {
      en: english,
      mk: {
        title: dbMk!.titleMk?.trim() || english.title,
        excerpt: dbMk!.excerptMk?.trim() || english.excerpt,
        content: dbMk!.contentMk?.trim() || english.content,
        category: dbMk!.categoryMk?.trim() || english.category,
        readTime: dbMk!.readTimeMk?.trim() || english.readTime,
      },
    };
  }

  const macedonian: BlogLocaleFields = mkDemo
    ? {
        title: mkDemo.title,
        excerpt: mkDemo.excerpt,
        category: mkDemo.category,
        readTime: mkDemo.readTime,
        content: mkDemo.content.trim(),
      }
    : { ...english };

  return { en: english, mk: macedonian };
}

export function pickBlogLocale<T extends Partial<BlogLocaleFields>>(
  locales: { en: T; mk: T },
  locale: LandingLocale,
): T {
  return locale === 'mk' ? locales.mk : locales.en;
}
