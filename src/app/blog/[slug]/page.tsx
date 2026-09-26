/**
 * /blog/[slug] — dynamic blog post page.
 */
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { getPublishedPostBySlug, getRelatedPosts } from '@/lib/blog-posts';
import BlogPostPageClient from '@/components/blog/BlogPostPageClient';
import { PRODUCT_NAME } from '@/lib/product';

export const dynamic = 'force-dynamic';
export const revalidate = 60;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const post = await getPublishedPostBySlug(slug);
  if (!post) return { title: `Post not found — ${PRODUCT_NAME}` };
  return {
    title: `${post.locales.en.title} — ${PRODUCT_NAME} Blog`,
    description: post.locales.en.excerpt,
  };
}

export default async function BlogPostPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [post, related] = await Promise.all([
    getPublishedPostBySlug(slug),
    getRelatedPosts(slug, 3),
  ]);
  if (!post) notFound();
  return <BlogPostPageClient post={post} related={related} />;
}
