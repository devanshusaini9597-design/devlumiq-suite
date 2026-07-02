/**
 * /blog — dynamic blog listing page.
 * Fetches from DB via /api/blog. Replaces the static const blogPosts array.
 *
 * DROP-IN REPLACEMENT for the existing /src/app/blog/page.tsx
 */
import Link from 'next/link';
import { tLanding, defaultLandingLocale } from '@/lib/landing-translations';
import { notFound } from 'next/navigation';

export const dynamic = 'force-dynamic';
export const revalidate = 60; // ISR: revalidate every 60s

interface Post {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  coverGradient: string;
  category: string;
  readTime: string;
  featured: boolean;
  publishedAt: string | null;
}

async function getPosts(): Promise<Post[]> {
  try {
    const baseUrl = process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000';
    const res = await fetch(`${baseUrl}/api/blog`, { next: { revalidate: 60 } });
    if (!res.ok) return [];
    return res.json();
  } catch {
    return [];
  }
}

function formatDate(dateStr: string | null): string {
  if (!dateStr) return '';
  return new Date(dateStr).toLocaleDateString('en-US', {
    year: 'numeric', month: 'long', day: 'numeric',
  });
}

export default async function BlogPage() {
  const posts = await getPosts();
  const featured = posts.filter(p => p.featured);
  const rest = posts.filter(p => !p.featured);

  return (
    <div className="min-h-screen bg-white">
      {/* Header */}
      <div className="bg-gradient-to-br from-slate-900 to-slate-800 text-white py-20 px-4">
        <div className="max-w-4xl mx-auto text-center">
          <span className="text-xs font-semibold tracking-widest uppercase text-teal-400">Blog</span>
          <h1 className="mt-3 text-4xl font-bold">Insights & Resources</h1>
          <p className="mt-4 text-slate-300 text-lg">
            HR tech guides, product updates, and best practices for modern teams.
          </p>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-4 py-16">
        {posts.length === 0 && (
          <p className="text-center text-slate-500 py-20">No posts published yet.</p>
        )}

        {/* Featured posts */}
        {featured.length > 0 && (
          <section className="mb-14">
            <h2 className="text-xs font-semibold tracking-widest uppercase text-slate-400 mb-6">Featured</h2>
            <div className="grid gap-6 md:grid-cols-2">
              {featured.map(post => (
                <Link key={post.id} href={`/blog/${post.slug}`}
                  className="group block rounded-2xl overflow-hidden border border-slate-100 shadow-sm hover:shadow-md transition-shadow">
                  <div className={`h-32 bg-gradient-to-br ${post.coverGradient}`} />
                  <div className="p-6">
                    <span className="text-xs text-teal-600 font-semibold uppercase tracking-wide">{post.category}</span>
                    <h3 className="mt-2 text-lg font-bold text-slate-900 group-hover:text-teal-700 transition-colors line-clamp-2">
                      {post.title}
                    </h3>
                    <p className="mt-2 text-sm text-slate-500 line-clamp-3">{post.excerpt}</p>
                    <div className="mt-4 flex items-center gap-3 text-xs text-slate-400">
                      <span>{post.readTime}</span>
                      {post.publishedAt && <><span>·</span><span>{formatDate(post.publishedAt)}</span></>}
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
              <h2 className="text-xs font-semibold tracking-widest uppercase text-slate-400 mb-6">All Posts</h2>
            )}
            <div className="divide-y divide-slate-100">
              {rest.map(post => (
                <Link key={post.id} href={`/blog/${post.slug}`}
                  className="group flex gap-5 py-6 hover:bg-slate-50 -mx-4 px-4 rounded-xl transition-colors">
                  <div className={`flex-shrink-0 w-16 h-16 rounded-xl bg-gradient-to-br ${post.coverGradient}`} />
                  <div className="min-w-0">
                    <span className="text-xs text-teal-600 font-semibold uppercase tracking-wide">{post.category}</span>
                    <h3 className="mt-1 font-bold text-slate-900 group-hover:text-teal-700 transition-colors line-clamp-2">
                      {post.title}
                    </h3>
                    <p className="mt-1 text-sm text-slate-500 line-clamp-2">{post.excerpt}</p>
                    <div className="mt-2 flex items-center gap-3 text-xs text-slate-400">
                      <span>{post.readTime}</span>
                      {post.publishedAt && <><span>·</span><span>{formatDate(post.publishedAt)}</span></>}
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
