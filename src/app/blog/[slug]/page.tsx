/**
 * /blog/[slug] — dynamic blog post page.
 * Fetches full post content from DB. Replaces the hardcoded POST_CONTENT map.
 *
 * DROP-IN REPLACEMENT for existing /src/app/blog/[slug]/page.tsx
 */
import DOMPurify from 'isomorphic-dompurify';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';

export const dynamic = 'force-dynamic';
export const revalidate = 60;

interface Post {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  content: string;
  coverGradient: string;
  category: string;
  readTime: string;
  publishedAt: string | null;
}

async function getPost(slug: string): Promise<Post | null> {
  try {
    const baseUrl = process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000';
    const res = await fetch(`${baseUrl}/api/blog/${slug}`, { next: { revalidate: 60 } });
    if (res.status === 404) return null;
    if (!res.ok) return null;
    return res.json();
  } catch {
    return null;
  }
}

function formatDate(dateStr: string | null): string {
  if (!dateStr) return '';
  return new Date(dateStr).toLocaleDateString('en-US', {
    year: 'numeric', month: 'long', day: 'numeric',
  });
}

export default async function BlogPostPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const post = await getPost(slug);
  if (!post) notFound();

  return (
    <div className="min-h-screen bg-white">
      {/* Hero */}
      <div className={`bg-gradient-to-br ${post.coverGradient} py-20 px-4`}>
        <div className="max-w-3xl mx-auto">
          <Link href="/blog"
            className="inline-flex items-center gap-1.5 text-white/80 hover:text-white text-sm mb-6 transition-colors">
            <ArrowLeft className="w-4 h-4" /> Back to blog
          </Link>
          <span className="inline-block text-xs font-semibold uppercase tracking-widest text-white/70 mb-3">
            {post.category}
          </span>
          <h1 className="text-3xl md:text-4xl font-bold text-white leading-tight">{post.title}</h1>
          <p className="mt-4 text-white/80 text-lg">{post.excerpt}</p>
          <div className="mt-6 flex items-center gap-4 text-white/60 text-sm">
            <span>{post.readTime}</span>
            {post.publishedAt && (
              <><span>·</span><time dateTime={post.publishedAt}>{formatDate(post.publishedAt)}</time></>
            )}
          </div>
        </div>
      </div>

      {/* Content */}
      <article className="max-w-3xl mx-auto px-4 py-14">
        {/* Render content — if content is HTML, render dangerouslySetInnerHTML.
            If you use Markdown, add 'marked' or 'react-markdown' and parse here. */}
        <div
          className="prose prose-slate max-w-none prose-headings:font-bold prose-a:text-teal-600 prose-a:no-underline hover:prose-a:underline"
          dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(post.content) }}
        />

        {/* Back link */}
        <div className="mt-16 pt-8 border-t border-slate-100">
          <Link href="/blog"
            className="inline-flex items-center gap-2 text-teal-600 font-medium hover:text-teal-700 transition-colors">
            <ArrowLeft className="w-4 h-4" /> All posts
          </Link>
        </div>
      </article>
    </div>
  );
}
