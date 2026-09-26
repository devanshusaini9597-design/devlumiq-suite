/**
 * /blog — dynamic blog listing page.
 * Server Component — queries BlogPost directly via Prisma (same pattern
 * as /careers). Replaces the static `blogPosts` array previously
 * hardcoded into (marketing)/resources/page.tsx.
 */
import Link from 'next/link';
import type { Metadata } from 'next';
import { prisma } from '@/lib/prisma';
import { BlogListHeader, BlogNoPostsMessage } from '@/components/blog/BlogPageHeader';
import { PRODUCT_NAME } from '@/lib/product';

export const dynamic = 'force-dynamic';
export const revalidate = 60;

export const metadata: Metadata = {
  title: `Blog — ${PRODUCT_NAME}`,
  description: 'Hiring guides, product updates, and best practices for modern recruiting teams.',
};

function formatDate(date: Date | null): string {
  if (!date) return '';
  return new Date(date).toLocaleDateString('en-US', {
    year: 'numeric', month: 'long', day: 'numeric',
  });
}

async function getPosts() {
  try {
    return await prisma.blogPost.findMany({
      where: { published: true },
      orderBy: { publishedAt: 'desc' },
      select: {
        id: true, slug: true, title: true, excerpt: true,
        coverGradient: true, category: true, readTime: true,
        featured: true, publishedAt: true,
      },
    });
  } catch (err) {
    console.error('[BlogPage] getPosts failed', err);
    return [];
  }
}

export default async function BlogPage() {
  const posts = await getPosts();
  const featured = posts.filter((p) => p.featured);
  const rest = posts.filter((p) => !p.featured);

  return (
    <div className="min-h-screen bg-white">
      {/* Header — client component for i18n */}
      <BlogListHeader />

      <div className="max-w-5xl mx-auto px-4 py-16">
        {posts.length === 0 && <BlogNoPostsMessage />}

        {/* Featured posts */}
        {featured.length > 0 && (
          <section className="mb-14">
            <h2 className="text-xs font-semibold tracking-widest uppercase text-stone-400 mb-6">Featured</h2>
            <div className="grid gap-6 md:grid-cols-2">
              {featured.map((post) => (
                <Link
                  key={post.id}
                  href={`/blog/${post.slug}`}
                  className="group block rounded-2xl overflow-hidden border border-stone-100 shadow-sm hover:shadow-md transition-shadow"
                >
                  <div className={`h-32 bg-gradient-to-br ${post.coverGradient}`} />
                  <div className="p-6">
                    <span className="text-xs text-brand-600 font-semibold uppercase tracking-wide">{post.category}</span>
                    <h3 className="mt-2 text-lg font-bold text-stone-900 group-hover:text-brand-700 transition-colors line-clamp-2">
                      {post.title}
                    </h3>
                    <p className="mt-2 text-sm text-stone-500 line-clamp-3">{post.excerpt}</p>
                    <div className="mt-4 flex items-center gap-3 text-xs text-stone-400">
                      <span>{post.readTime}</span>
                      {post.publishedAt && (
                        <>
                          <span>·</span>
                          <span>{formatDate(post.publishedAt)}</span>
                        </>
                      )}
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* All other posts */}
        {rest.length > 0 && (
          <section>
            {featured.length > 0 && (
              <h2 className="text-xs font-semibold tracking-widest uppercase text-stone-400 mb-6">All Posts</h2>
            )}
            <div className="divide-y divide-stone-100">
              {rest.map((post) => (
                <Link
                  key={post.id}
                  href={`/blog/${post.slug}`}
                  className="group flex gap-5 py-6 hover:bg-stone-50 -mx-4 px-4 rounded-xl transition-colors"
                >
                  <div className={`flex-shrink-0 w-16 h-16 rounded-xl bg-gradient-to-br ${post.coverGradient}`} />
                  <div className="min-w-0">
                    <span className="text-xs text-brand-600 font-semibold uppercase tracking-wide">{post.category}</span>
                    <h3 className="mt-1 font-bold text-stone-900 group-hover:text-brand-700 transition-colors line-clamp-2">
                      {post.title}
                    </h3>
                    <p className="mt-1 text-sm text-stone-500 line-clamp-2">{post.excerpt}</p>
                    <div className="mt-2 flex items-center gap-3 text-xs text-stone-400">
                      <span>{post.readTime}</span>
                      {post.publishedAt && (
                        <>
                          <span>·</span>
                          <span>{formatDate(post.publishedAt)}</span>
                        </>
                      )}
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
