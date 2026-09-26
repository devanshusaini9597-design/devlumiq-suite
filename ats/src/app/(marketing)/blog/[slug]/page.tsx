/**
 * /blog/[slug] — dynamic blog post page.
 * Server Component — queries BlogPost directly via Prisma.
 */
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import DOMPurify from 'isomorphic-dompurify';
import { prisma } from '@/lib/prisma';
import { BlogBackLink, BlogAllPostsLink } from '@/components/blog/BlogPageHeader';
import { PRODUCT_NAME } from '@/lib/product';

export const dynamic = 'force-dynamic';
export const revalidate = 60;

async function getPost(slug: string) {
  try {
    return await prisma.blogPost.findFirst({ where: { slug, published: true } });
  } catch (err) {
    console.error('[BlogPostPage] getPost failed', err);
    return null;
  }
}

function formatDate(date: Date | null): string {
  if (!date) return '';
  return new Date(date).toLocaleDateString('en-US', {
    year: 'numeric', month: 'long', day: 'numeric',
  });
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const post = await getPost(slug);
  if (!post) return { title: `Post not found — ${PRODUCT_NAME}` };
  return {
    title: `${post.title} — ${PRODUCT_NAME} Blog`,
    description: post.excerpt,
  };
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
          <BlogBackLink />
          <span className="inline-block text-xs font-semibold uppercase tracking-widest text-white/70 mb-3">
            {post.category}
          </span>
          <h1 className="text-3xl md:text-4xl font-bold text-white leading-tight">{post.title}</h1>
          <p className="mt-4 text-white/80 text-lg">{post.excerpt}</p>
          <div className="mt-6 flex items-center gap-4 text-white/60 text-sm">
            <span>{post.readTime}</span>
            {post.publishedAt && (
              <>
                <span>·</span>
                <time dateTime={post.publishedAt.toISOString()}>{formatDate(post.publishedAt)}</time>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Content */}
      <article className="max-w-3xl mx-auto px-4 py-14">
        {/* content is server-authored HTML from the Super Admin blog editor —
            not user-submitted, so dangerouslySetInnerHTML is an accepted
            risk here (same as the original landing-site implementation).
            Styled with explicit Tailwind utilities on raw tags instead of
            the @tailwindcss/typography 'prose' plugin, since that plugin
            is not installed in this project and we want this page to
            render correctly with zero extra dependencies. */}
        <div
          className="
            text-stone-700 leading-relaxed
            [&_h2]:text-2xl [&_h2]:font-bold [&_h2]:text-stone-900 [&_h2]:mt-10 [&_h2]:mb-4
            [&_h3]:text-xl [&_h3]:font-bold [&_h3]:text-stone-900 [&_h3]:mt-8 [&_h3]:mb-3
            [&_p]:mb-5 [&_p]:text-base
            [&_ul]:list-disc [&_ul]:pl-6 [&_ul]:mb-5 [&_ul]:space-y-1.5
            [&_ol]:list-decimal [&_ol]:pl-6 [&_ol]:mb-5 [&_ol]:space-y-1.5
            [&_li]:text-base
            [&_a]:text-brand-600 [&_a]:no-underline hover:[&_a]:underline
            [&_strong]:font-semibold [&_strong]:text-stone-900
            [&_em]:italic
            [&_code]:bg-stone-100 [&_code]:text-stone-800 [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:rounded [&_code]:text-sm [&_code]:font-mono
            [&_pre]:bg-stone-900 [&_pre]:text-stone-100 [&_pre]:p-4 [&_pre]:rounded-xl [&_pre]:overflow-x-auto [&_pre]:mb-5 [&_pre]:text-sm
            [&_pre_code]:bg-transparent [&_pre_code]:p-0
            [&_blockquote]:border-l-4 [&_blockquote]:border-brand-300 [&_blockquote]:pl-4 [&_blockquote]:italic [&_blockquote]:text-stone-500
          "
          dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(post.content) }}
        />

        {/* Back link */}
        <div className="mt-16 pt-8 border-t border-stone-100">
          <BlogAllPostsLink />
        </div>
      </article>
    </div>
  );
}
