/**
 * Seeds default blog posts when the CMS has no published content.
 * Safe to call on every request — exits quickly if posts already exist.
 */
import { prisma } from '@/lib/blog-db';
import { DEMO_BLOG_POSTS } from '@/lib/demo-blog-posts.js';
import { DEMO_BLOG_POSTS_MK } from '@/lib/demo-blog-posts-mk.js';

let seedPromise: Promise<void> | null = null;

const mkMap = DEMO_BLOG_POSTS_MK as Record<
  string,
  { title: string; excerpt: string; category: string; readTime: string; content: string }
>;

export async function ensureBlogPosts(): Promise<void> {
  if (seedPromise) return seedPromise;

  seedPromise = (async () => {
    try {
      const count = await prisma.blogPost.count({ where: { published: true } });
      if (count > 0) return;

      const now = Date.now();
      for (const post of DEMO_BLOG_POSTS) {
        const mk = mkMap[post.slug];
        const publishedAt = new Date(now - post.daysAgo * 24 * 60 * 60 * 1000);
        await prisma.blogPost.upsert({
          where: { slug: post.slug },
          create: {
            slug: post.slug,
            title: post.title,
            excerpt: post.excerpt,
            content: post.content.trim(),
            coverGradient: post.coverGradient,
            category: post.category,
            readTime: post.readTime,
            featured: post.featured,
            published: true,
            publishedAt,
            titleMk: mk?.title ?? null,
            excerptMk: mk?.excerpt ?? null,
            contentMk: mk?.content?.trim() ?? null,
            categoryMk: mk?.category ?? null,
            readTimeMk: mk?.readTime ?? null,
          },
          update: {
            titleMk: mk?.title ?? null,
            excerptMk: mk?.excerpt ?? null,
            contentMk: mk?.content?.trim() ?? null,
            categoryMk: mk?.category ?? null,
            readTimeMk: mk?.readTime ?? null,
          },
        });
      }
    } catch (err) {
      console.error('[ensureBlogPosts]', err);
      seedPromise = null;
    }
  })();

  return seedPromise;
}
