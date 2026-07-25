/**
 * Fetch published blog posts from DB, with static demo fallback when DB is empty or unavailable.
 */
import { prisma } from '@/lib/blog-db';
import { ensureBlogPosts } from '@/lib/ensure-blog-posts';
import { DEMO_BLOG_POSTS } from '@/lib/demo-blog-posts.js';
import {
  buildBlogLocales,
  isDemoSlug,
  type BlogDataSource,
  type BlogLocaleFields,
} from '@/lib/blog-i18n';

export interface PublishedBlogPost {
  id: string;
  slug: string;
  coverGradient: string;
  featured: boolean;
  publishedAt: string | null;
  /** true when loaded from Prisma; false when using in-memory demo fallback */
  fromDatabase: boolean;
  locales: { en: Omit<BlogLocaleFields, 'content'>; mk: Omit<BlogLocaleFields, 'content'> };
}

export interface BlogListMeta {
  dataSource: BlogDataSource;
  connectedToDatabase: boolean;
}

const BLOG_POST_SELECT = {
  id: true,
  slug: true,
  title: true,
  excerpt: true,
  coverGradient: true,
  category: true,
  readTime: true,
  featured: true,
  publishedAt: true,
  titleMk: true,
  excerptMk: true,
  categoryMk: true,
  readTimeMk: true,
} as const;

function dbMkFields(row: {
  titleMk?: string | null;
  excerptMk?: string | null;
  contentMk?: string | null;
  categoryMk?: string | null;
  readTimeMk?: string | null;
}) {
  return {
    titleMk: row.titleMk,
    excerptMk: row.excerptMk,
    contentMk: row.contentMk,
    categoryMk: row.categoryMk,
    readTimeMk: row.readTimeMk,
  };
}

function staticPosts(): { posts: PublishedBlogPost[]; meta: BlogListMeta } {
  const now = Date.now();
  const posts = DEMO_BLOG_POSTS.map((post) => {
    const { en, mk } = buildBlogLocales(post.slug, {
      title: post.title,
      excerpt: post.excerpt,
      category: post.category,
      readTime: post.readTime,
    });
    return {
      id: `static-${post.slug}`,
      slug: post.slug,
      coverGradient: post.coverGradient,
      featured: post.featured,
      publishedAt: new Date(now - post.daysAgo * 24 * 60 * 60 * 1000).toISOString(),
      fromDatabase: false,
      locales: {
        en: { title: en.title, excerpt: en.excerpt, category: en.category, readTime: en.readTime },
        mk: { title: mk.title, excerpt: mk.excerpt, category: mk.category, readTime: mk.readTime },
      },
    };
  });
  return { posts, meta: { dataSource: 'static', connectedToDatabase: false } };
}

export async function getPublishedPostsWithMeta(): Promise<{
  posts: PublishedBlogPost[];
  meta: BlogListMeta;
}> {
  try {
    await ensureBlogPosts();
    const rows = await prisma.blogPost.findMany({
      where: { published: true },
      orderBy: { publishedAt: 'desc' },
      select: BLOG_POST_SELECT,
    });

    if (rows.length === 0) return staticPosts();

    const posts: PublishedBlogPost[] = rows.map((p) => {
      const { en, mk } = buildBlogLocales(
        p.slug,
        {
          title: p.title,
          excerpt: p.excerpt,
          category: p.category,
          readTime: p.readTime,
        },
        undefined,
        dbMkFields(p),
      );
      return {
        id: p.id,
        slug: p.slug,
        coverGradient: p.coverGradient,
        featured: p.featured,
        publishedAt: p.publishedAt?.toISOString() ?? null,
        fromDatabase: true,
        locales: {
          en: { title: en.title, excerpt: en.excerpt, category: en.category, readTime: en.readTime },
          mk: { title: mk.title, excerpt: mk.excerpt, category: mk.category, readTime: mk.readTime },
        },
      };
    });

    return { posts, meta: { dataSource: 'database', connectedToDatabase: true } };
  } catch (err) {
    console.error('[getPublishedPosts] DB unavailable, using static fallback', err);
    return staticPosts();
  }
}

export async function getPublishedPosts(): Promise<PublishedBlogPost[]> {
  const { posts } = await getPublishedPostsWithMeta();
  return posts;
}

export interface BlogPostDetail {
  slug: string;
  coverGradient: string;
  publishedAt: string | null;
  isSample: boolean;
  fromDatabase: boolean;
  dataSource: BlogDataSource;
  locales: { en: BlogLocaleFields; mk: BlogLocaleFields };
}

export async function getRelatedPosts(
  currentSlug: string,
  limit = 3,
): Promise<PublishedBlogPost[]> {
  const posts = await getPublishedPosts();
  return posts.filter((p) => p.slug !== currentSlug).slice(0, limit);
}

export async function getPublishedPostBySlug(slug: string): Promise<BlogPostDetail | null> {
  try {
    await ensureBlogPosts();
    const post = await prisma.blogPost.findFirst({
      where: { slug, published: true },
    });
    if (post) {
      const { en, mk } = buildBlogLocales(
        post.slug,
        {
          title: post.title,
          excerpt: post.excerpt,
          category: post.category,
          readTime: post.readTime,
        },
        post.content,
        dbMkFields(post),
      );
      return {
        slug: post.slug,
        coverGradient: post.coverGradient,
        publishedAt: post.publishedAt?.toISOString() ?? null,
        isSample: isDemoSlug(slug),
        fromDatabase: true,
        dataSource: 'database',
        locales: { en, mk },
      };
    }
  } catch (err) {
    console.error('[getPublishedPostBySlug] DB lookup failed, trying static fallback', err);
  }

  const fallback = DEMO_BLOG_POSTS.find((p) => p.slug === slug);
  if (!fallback) return null;

  const { en, mk } = buildBlogLocales(
    fallback.slug,
    {
      title: fallback.title,
      excerpt: fallback.excerpt,
      category: fallback.category,
      readTime: fallback.readTime,
    },
    fallback.content,
  );

  const now = Date.now();
  return {
    slug: fallback.slug,
    coverGradient: fallback.coverGradient,
    publishedAt: new Date(now - fallback.daysAgo * 24 * 60 * 60 * 1000).toISOString(),
    isSample: true,
    fromDatabase: false,
    dataSource: 'static',
    locales: { en, mk },
  };
}
