/**
 * /blog — dynamic blog listing page.
 */
import type { Metadata } from 'next';
import { getPublishedPostsWithMeta } from '@/lib/blog-posts';
import BlogPageClient from '@/components/blog/BlogPageClient';
import { PRODUCT_NAME } from '@/lib/product';

export const dynamic = 'force-dynamic';
export const revalidate = 60;

export const metadata: Metadata = {
  title: `Blog — ${PRODUCT_NAME}`,
  description: 'HR tech guides, product updates, and best practices for modern teams.',
};

export default async function BlogPage() {
  const { posts, meta } = await getPublishedPostsWithMeta();
  return <BlogPageClient posts={posts} meta={meta} />;
}
